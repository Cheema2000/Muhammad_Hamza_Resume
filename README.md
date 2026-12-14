# Ask Hamza: an AI resume you can talk to https://muhammad-hamza-resume.vercel.app/

**Instead of scanning a PDF, ask my resume a question.** "Does he know Java or C#?", "What did he do at CGI?", "Has he built anything with LLMs?" Each question gets a short answer grounded in my real experience, with the sources it came from.

Under the hood it is a small **retrieval-augmented generation (RAG)** system that I designed and built from scratch: a hybrid search engine, a Claude-powered answer step with guardrails, and a test suite that measures retrieval quality.

<!-- Live demo: add the deployed URL here -->

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Claude API](https://img.shields.io/badge/Claude_API-Anthropic-D97757)
![Voyage AI](https://img.shields.io/badge/Embeddings-Voyage_AI-5A4FCF)
![Retrieval eval](https://img.shields.io/badge/retrieval_eval-19%2F19-brightgreen)

---

## Highlights

- **Answers only from verified facts.** My experience is kept in Markdown files. Claude may answer only from the passages it retrieves, and every answer shows its sources.
- **Hybrid search I wrote myself.** I implemented BM25 keyword search from scratch with no search library, and merged it with vector search using reciprocal rank fusion.
- **Measured, not guessed.** An evaluation script checks 19 typical recruiter questions. It reports Recall@6 = **19/19** for both keyword-only and hybrid search.
- **Ready to run in public.** It has a rate limit for each IP address, caps on input length, protection against prompt injection, streamed responses, and clear refusals for private topics such as salary or visas.
- **Small and dependency-light.** The runtime needs only Next.js, React and the Anthropic SDK. There is no vector database and no LangChain.

---

## How it works

```mermaid
flowchart LR
    Q[Recruiter question] --> R{Hybrid retrieval}
    KB[(knowledge/*.md<br/>split into sections)] --> R
    R -->|BM25 keyword ranking| F[Reciprocal rank fusion]
    R -->|Voyage vector ranking| F
    F --> T[Top 6 passages<br/>+ profile overview]
    T --> C[Claude<br/>answers only from sources]
    C -->|streamed answer + sources| UI[Chat UI]
```

### 1. Knowledge base → chunks
My resume content is kept in `knowledge/*.md`: profile, experience, AI projects, engineering projects, skills, education and FAQ. `lib/chunk.ts` splits every `## ` section into one **chunk**. Each chunk carries its document title, so it still makes sense when it is retrieved on its own. Before every dev run and build, `scripts/build-index.ts` writes the chunks to `lib/generated/index.json`.

### 2. Optional embeddings
`npm run embed` sends every chunk to **Voyage AI** and saves a 1024-dimension vector with it. When a chunk's text has not changed, the build keeps its embedding, so a rebuild does not need to call the API again.

### 3. Hybrid retrieval (`lib/retrieve.ts`)
- **BM25 keyword search** (`lib/bm25.ts`) with a tokenizer and stop words I wrote myself, plus simple stemming of plurals.
  - A **synonym table** connects recruiter vocabulary to the words my resume uses. For example, `ios` also searches for Swift and Xcode, `mcp` for Model Context Protocol, and `java` for MiniExchange.
  - Section titles are counted twice, so a question that names an employer or project finds that section first.
- **Vector search** compares the question's embedding with each chunk's embedding using cosine similarity. It runs only when embeddings and a Voyage key are available. If it fails, the site falls back to keyword search without errors.
- **Reciprocal rank fusion (RRF)** merges the two rankings without having to put their scores on the same scale.
- **Handling questions with several parts.** A question like "Java *or* C#?" is split into parts, and each part's best keyword match is guaranteed a place in the results (details below).
- The **profile overview** is always included, so the assistant can introduce me even when nothing specific matches.

### 4. Grounded answer (`app/api/chat/route.ts`, `lib/prompt.ts`)
The retrieved chunks are placed in the system prompt as numbered `<source>` blocks. The rules say to answer only from those sources, never invent dates or technologies, keep paid work separate from personal projects, and send anything unknown to email. The model also ignores any instructions that appear inside the sources or the visitor's messages. The search query combines the **last two questions**, so follow-ups like "what did he test there?" still find the right section. Claude's answer is streamed to the browser, and the source titles are sent in an `X-Sources` header so the UI can list them.

### 5. Public-site safeguards
- A rate limit for each IP address (20 questions per 10 minutes, configurable)
- Questions limited to 500 characters, and only the last 8 turns are kept
- The default model is the fast, low-cost `claude-haiku-5-5`, which can be changed with an environment variable
- Clear refusals for salary, work authorization and personal topics

---

## Measuring retrieval quality

```
npm run eval
```

`scripts/eval-retrieval.ts` asks 19 realistic recruiter questions. For each one, it checks that **every** chunk a good answer needs is among the top 6 results.

```
PASS  rank=1    Does he have iOS experience?
PASS  rank=2    Tell me about his MCP experience
PASS  rank=3+2  Does he know Java or C#?
...
Recall@6: 19/19
```

More details are in [`scripts/README.md`](scripts/README.md).

---

## What I learned

Building this taught me that **the hard part of RAG is retrieval, not generation.** Some of the lessons:

- **Measure first.** Writing the eval *before* tuning turned "it seems to work" into a number. Every change to synonyms, tokenizing or fusion is checked against all 19 questions, so a fix for one question cannot quietly break another.
- **The environment changes the results.** The eval passed on one machine and failed on another. The difference was whether a Voyage API key was set, which switches hybrid search on. Now I record which mode a result came from, and I test both.
- **Reproduce problems offline before fixing them.** To debug the hybrid case, I saved the vector rankings once and replayed the fusion locally. The replay matched the failure exactly, so I could compare several fixes without paying for more API calls.
- **Embeddings capture what a passage is about, not every keyword in it.** For "Does he know Java or C#?", vector search ranked my Java project 24th of 32, because its text is mostly about order matching. Chunks that just *list* both languages won. Keyword and vector search have complementary strengths, and that is the reason to use both.
- **Find the root cause instead of tuning numbers.** Giving keyword search more weight only fixed the Java question at 3×, and even then just barely. It also hurt another question. The real cause was that one question asked two things, so I split it into parts.
- **Small tokenizer details matter.** "C#" was being turned into two words, so it counted twice and pushed Java results out. "MCP" missed because my resume says "Model Context Protocol". Each fix was one line, and the eval found both problems.
- **Guardrails are part of the product.** A resume assistant that makes up a date or a technology does more harm than having no assistant. Keeping answers grounded, showing sources and refusing private topics are what make the tool trustworthy for recruiters.

---

## Technologies

| Area | Technologies |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, CSS |
| Backend | Next.js Route Handlers (Node.js runtime), streaming `ReadableStream` responses |
| AI / LLM | Anthropic Claude API (`@anthropic-ai/sdk`), prompt design with grounding and injection guardrails |
| Retrieval | BM25 written from scratch, Voyage AI embeddings, cosine similarity, reciprocal rank fusion |
| Tooling | `tsx` scripts for indexing, embedding and evaluation; Claude Code as an AI pair programmer |

---

## Run it locally

```bash
git clone https://github.com/Cheema2000/Muhammad_Hamza_Resume.git
cd Muhammad_Hamza_Resume
npm install
cp .env.example .env.local      # add ANTHROPIC_API_KEY (VOYAGE_API_KEY is optional)
npm run dev                     # builds the index, then starts http://localhost:3000
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | yes | Generates the answers |
| `ANTHROPIC_MODEL` | no | Default `claude-haiku-5-5` |
| `RATE_LIMIT` | no | Questions allowed per IP every 10 minutes (default 20) |
| `VOYAGE_API_KEY` | no | Turns on hybrid search. Run `npm run embed` once. |

To update what the assistant knows, edit the files in `knowledge/`, then run `npm run eval`.

---

## Project structure

```
app/
  page.tsx, chat.tsx        chat UI (streaming answers + sources)
  api/chat/route.ts         rate limit → retrieve → Claude → stream
lib/
  chunk.ts                  Markdown → section chunks
  bm25.ts                   tokenizer, synonyms, BM25 scoring
  retrieve.ts               hybrid retrieval + fusion + multi-part questions
  embeddings.ts             Voyage AI client
  prompt.ts                 grounded system prompt and guardrails
knowledge/                  the facts the assistant may use
scripts/                    build-index, embed, eval-retrieval
```

---

## About me

I'm **Muhammad Hamza**, a software engineer in St. John's, NL, Canada, with an M.A.Sc. in Computer Engineering. I've worked as an iOS engineer consultant at CGI and as a software engineer at Lads Technologies, and I build AI applications with the Claude API and MCP. I'm looking for Applied AI, full-stack and iOS roles.

[LinkedIn](https://linkedin.com/in/muhammad-hamza-bsa) · [GitHub](https://github.com/Cheema2000)
