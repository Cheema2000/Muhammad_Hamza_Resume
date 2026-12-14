import { BM25, tokenize } from "./bm25";
import type { Chunk } from "./chunk";
import { embedQuery } from "./embeddings";
import index from "./generated/index.json";

const chunks = index as Chunk[];
// Section titles are repeated so a question naming an employer or project
// ("What did he do at CGI?") favours that section over passing mentions.
const bm25 = new BM25(chunks.map((c) => `${c.section} ${c.section} ${c.text}`));

// The overview is always given to the model, so it can introduce Muhammad
// and point to his email even when retrieval finds nothing specific.
const PINNED_ID = "profile--overview";

// A question like "Does he know Java or C#?" asks two things. Fusion favours
// chunks that mention both in passing (FAQ, skill lists) over the chunk about
// each one, so for a multi-part question each part's best keyword match is
// guaranteed a place in the results.
function questionParts(query: string): string[] {
  const parts = query.split(/\s*(?:\bor\b|\band\b|,|\/)\s*/i).filter((p) => tokenize(p).length);
  return parts.length > 1 ? parts : [];
}

function bestKeywordMatch(part: string): number | undefined {
  const s = bm25.score(part);
  let best = -1;
  s.forEach((v, i) => {
    if (v > 0 && (best < 0 || v > s[best])) best = i;
  });
  return best >= 0 ? best : undefined;
}

export type Retrieved = Chunk & { score: number };

function rankOrder(scores: number[]): number[] {
  return scores.map((s, i) => [s, i] as const).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
}

function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

/**
 * Hybrid retrieval. BM25 always runs. If the index has embeddings and a
 * VOYAGE_API_KEY is set, dense vector search runs too, and the two rankings
 * are merged with reciprocal rank fusion (RRF).
 */
export async function retrieve(query: string, k = 4): Promise<Retrieved[]> {
  const kw = bm25.score(query);
  const rankings: number[][] = [rankOrder(kw).filter((i) => kw[i] > 0)];

  const hasVectors = chunks.every((c) => c.embedding?.length);
  if (hasVectors && process.env.VOYAGE_API_KEY) {
    try {
      const qv = await embedQuery(query);
      rankings.push(rankOrder(chunks.map((c) => cosine(qv, c.embedding!))));
    } catch (err) {
      console.warn("Vector search failed, using keyword search only:", err);
    }
  }

  const RRF_K = 60;
  const fused = new Map<number, number>();
  for (const ranking of rankings)
    ranking.forEach((docIdx, rank) => fused.set(docIdx, (fused.get(docIdx) ?? 0) + 1 / (RRF_K + rank + 1)));

  const strip = ({ embedding: _e, ...c }: Chunk): Chunk => c;
  const top = [...fused.entries()].sort((a, b) => b[1] - a[1]).slice(0, k);

  const required = [...new Set(questionParts(query).map(bestKeywordMatch))].filter((i) => i !== undefined);
  for (const i of required) {
    if (top.some(([j]) => j === i)) continue;
    // Replace the weakest result that is not itself required.
    const weakest = top.findLastIndex(([j]) => !required.includes(j));
    const entry: [number, number] = [i, fused.get(i) ?? 1e-6];
    if (weakest >= 0 && top.length >= k) top[weakest] = entry;
    else top.push(entry);
  }
  const result: Retrieved[] = top.map(([i, score]) => ({ ...strip(chunks[i]), score }));

  const pinned = chunks.find((c) => c.id === PINNED_ID);
  if (pinned && !result.some((r) => r.id === PINNED_ID)) result.push({ ...strip(pinned), score: 0 });
  return result;
}
