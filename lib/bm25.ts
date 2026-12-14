// A small, dependency-free BM25 keyword retriever.

const STOP = new Set(
  "a an and are as at be by can do does did for from has have he him his how i in is it its me my of on or our should so that the their them then there these this to was we what when where which who why will with would you your about any tell".split(
    " ",
  ),
);

// Recruiters use many words for the same thing; map them onto the words the
// knowledge base actually uses so keyword search does not miss them.
const SYNONYMS: Record<string, string[]> = {
  ios: ["swift", "xcode", "mobile"],
  iphone: ["ios", "swift"],
  android: ["kotlin", "mobile"],
  mobile: ["ios", "android", "swift", "kotlin"],
  ai: ["claude", "agent", "llm", "machine", "learning"],
  ml: ["machine", "learning", "tensorflow"],
  llm: ["claude", "agent", "ai"],
  genai: ["claude", "llm", "agent", "ai"],
  mcp: ["model", "context", "protocol"],
  rag: ["retrieval", "augmented", "generation"],
  agentic: ["agent", "workflows"],
  frontend: ["react", "next", "typescript"],
  backend: ["api", "fastapi", "node", "asp", "net"],
  api: ["rest", "apis", "fastapi"],
  cloud: ["azure", "aws", "docker"],
  devops: ["azure", "docker", "git"],
  degree: ["education", "m", "sc", "master"],
  masters: ["m", "sc", "master", "education"],
  university: ["education", "memorial"],
  school: ["education", "university"],
  certified: ["certifications"],
  certificate: ["certifications"],
  years: ["experience", "total"],
  job: ["experience", "employment"],
  worked: ["experience", "employment"],
  employer: ["experience", "employment"],
  contact: ["email", "linkedin"],
  email: ["contact"],
  hire: ["why", "role"],
  available: ["availability", "status"],
  start: ["availability"],
  salary: ["cannot", "answer"],
  visa: ["authorization", "cannot"],
  relocate: ["relocation", "cannot"],
  testing: ["qa", "pytest", "junit"],
  tests: ["qa", "pytest", "junit"],
  database: ["sql", "postgresql", "sqlite"],
  databases: ["sql", "postgresql", "sqlite"],
  python: ["pandas", "fastapi"],
  java: ["miniexchange", "junit"],
  csharp: ["harborsafe", "unity", "asp"],
  dotnet: ["net", "csharp", "asp"],
};

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/c#/g, " csharp ")
    .replace(/\.net/g, " net dotnet")
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !STOP.has(t))
    .map((t) => (t.length > 4 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t));
}

export function expandQuery(tokens: string[]): string[] {
  const out = [...tokens];
  for (const t of tokens) for (const s of SYNONYMS[t] ?? []) out.push(...tokenize(s));
  return out;
}

export class BM25 {
  private docs: string[][];
  private df = new Map<string, number>();
  private avgLen: number;

  constructor(texts: string[], private k1 = 1.5, private b = 0.75) {
    this.docs = texts.map(tokenize);
    for (const d of this.docs) for (const t of new Set(d)) this.df.set(t, (this.df.get(t) ?? 0) + 1);
    this.avgLen = this.docs.reduce((s, d) => s + d.length, 0) / Math.max(this.docs.length, 1);
  }

  score(query: string): number[] {
    const q = expandQuery(tokenize(query));
    const N = this.docs.length;
    return this.docs.map((d) => {
      const tf = new Map<string, number>();
      for (const t of d) tf.set(t, (tf.get(t) ?? 0) + 1);
      let s = 0;
      for (const t of q) {
        const f = tf.get(t);
        if (!f) continue;
        const n = this.df.get(t) ?? 0;
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        s += idf * ((f * (this.k1 + 1)) / (f + this.k1 * (1 - this.b + (this.b * d.length) / this.avgLen)));
      }
      return s;
    });
  }
}
