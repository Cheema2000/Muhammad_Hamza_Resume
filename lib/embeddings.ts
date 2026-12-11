// Optional dense embeddings through Voyage AI (Anthropic's recommended
// embeddings provider). Without VOYAGE_API_KEY the site uses BM25 only.

const MODEL = process.env.VOYAGE_MODEL ?? "voyage-3.5-lite";

async function embed(texts: string[], inputType: "query" | "document"): Promise<number[][]> {
  const res = await fetch("https://api.voyageai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.VOYAGE_API_KEY}`,
    },
    body: JSON.stringify({ input: texts, model: MODEL, input_type: inputType }),
  });
  if (!res.ok) throw new Error(`Voyage ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { data: { embedding: number[] }[] };
  return json.data.map((d) => d.embedding);
}

export const embedDocuments = (texts: string[]) => embed(texts, "document");
export const embedQuery = async (q: string) => (await embed([q], "query"))[0];
