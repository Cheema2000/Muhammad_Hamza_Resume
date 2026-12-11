// Optional: add Voyage AI embeddings to every chunk for hybrid search.
// Usage: VOYAGE_API_KEY=... npm run embed   (then commit lib/generated/index.json)
import fs from "node:fs";
import path from "node:path";
import { loadKnowledge } from "../lib/chunk";
import { embedDocuments } from "../lib/embeddings";

async function main() {
  if (!process.env.VOYAGE_API_KEY) throw new Error("Set VOYAGE_API_KEY first.");
  const root = path.resolve(__dirname, "..");
  const chunks = loadKnowledge(path.join(root, "knowledge"));
  const vectors = await embedDocuments(chunks.map((c) => c.text));
  const out = chunks.map((c, i) => ({ ...c, embedding: vectors[i] }));
  fs.mkdirSync(path.join(root, "lib/generated"), { recursive: true });
  fs.writeFileSync(path.join(root, "lib/generated/index.json"), JSON.stringify(out));
  console.log(`Embedded ${out.length} chunks.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
