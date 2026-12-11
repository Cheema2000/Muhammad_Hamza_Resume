// Turns knowledge/*.md into lib/generated/index.json (runs before dev and build).
// Embeddings created earlier by `npm run embed` are kept if the chunk text is unchanged.
import fs from "node:fs";
import path from "node:path";
import { loadKnowledge, type Chunk } from "../lib/chunk";

const root = path.resolve(__dirname, "..");
const out = path.join(root, "lib/generated/index.json");

const previous: Chunk[] = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : [];
const prevById = new Map(previous.map((c) => [c.id, c]));

const chunks = loadKnowledge(path.join(root, "knowledge")).map((c) => {
  const old = prevById.get(c.id);
  return old?.embedding && old.text === c.text ? { ...c, embedding: old.embedding } : c;
});

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(chunks, null, 1));
const withVectors = chunks.filter((c) => c.embedding).length;
console.log(`Indexed ${chunks.length} chunks (${withVectors} with embeddings) -> lib/generated/index.json`);
