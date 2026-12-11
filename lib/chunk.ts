import fs from "node:fs";
import path from "node:path";

export type Chunk = {
  id: string;
  doc: string; // document title, e.g. "Professional experience"
  section: string; // section heading, e.g. "CGI — Software Engineer, Consultant"
  text: string; // full text used for retrieval and as context
  embedding?: number[];
};

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/**
 * Split a markdown file into one chunk per "## " section.
 * Each chunk carries its document title so it still makes sense on its own
 * when it is retrieved without its neighbours.
 */
export function chunkMarkdown(markdown: string): Chunk[] {
  const lines = markdown.split(/\r?\n/);
  const doc = (lines.find((l) => l.startsWith("# ")) ?? "# Untitled").slice(2).trim();
  const chunks: Chunk[] = [];
  let section: string | null = null;
  let body: string[] = [];

  const flush = () => {
    if (!section) return;
    const content = body.join("\n").trim();
    if (content) {
      chunks.push({
        id: `${slug(doc)}--${slug(section)}`,
        doc,
        section,
        text: `${doc} > ${section}\n${content}`,
      });
    }
  };

  for (const line of lines) {
    if (line.startsWith("## ")) {
      flush();
      section = line.slice(3).trim();
      body = [];
    } else if (!line.startsWith("# ")) {
      body.push(line);
    }
  }
  flush();
  return chunks;
}

export function loadKnowledge(dir: string): Chunk[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .flatMap((f) => chunkMarkdown(fs.readFileSync(path.join(dir, f), "utf8")));
}
