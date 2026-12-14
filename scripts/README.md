# Scripts

These scripts build the knowledge index that the chat uses and check how well retrieval works.

| Command | Script | What it does |
| --- | --- | --- |
| runs automatically before `npm run dev` and `npm run build` | `build-index.ts` | Splits `knowledge/*.md` into chunks and writes them to `lib/generated/index.json`. It keeps a chunk's existing embedding if the chunk's text has not changed. |
| `npm run embed` | `embed.ts` | Adds a Voyage AI embedding to every chunk, so retrieval can use hybrid search. Needs `VOYAGE_API_KEY`. Commit `lib/generated/index.json` afterwards. |
| `npm run eval` | `eval-retrieval.ts` | Asks the retriever typical recruiter questions and checks that the expected chunks come back. |

## How retrieval works

`lib/retrieve.ts` answers each question with the top **k** chunks. The chat route asks for 6.

1. **Keyword search (BM25)** always runs (`lib/bm25.ts`).
   - Section titles are counted twice, so a question that names an employer or a project favours that section.
   - A synonym table connects the words recruiters use to the words in the knowledge base. For example, `ios` also searches for swift and xcode, and `java` also searches for miniexchange.
2. **Vector search** runs as well when every chunk has an embedding and `VOYAGE_API_KEY` is set.
3. The two rankings are merged with **reciprocal rank fusion** (RRF, k = 60).
4. **Questions with several parts.** A question like "Java or C#", "Kotlin and Android" or "C#/.NET" is split on *or*, *and*, commas and slashes. Each part's best keyword match is guaranteed a place in the results. It replaces the weakest merged result, so the count stays at k. Questions with only one topic are not affected.
5. The `profile--overview` chunk is always added, so the model can introduce Muhammad even when nothing specific matches.

## Evaluating retrieval

```
npm run eval
```

- Each case lists the chunk or chunks a good answer needs. A case passes only if **all** of them are in the top 6 (`K` in `eval-retrieval.ts`).
- Output looks like `PASS  rank=3+2  Does he know Java or C#?`. There is one rank for each expected chunk, and `-` means that chunk was not found.
- The script exits with code 1 if any case fails.
- **Results depend on your environment.** If `VOYAGE_API_KEY` is set, the eval runs hybrid search. Without it, the eval runs keyword search only. If the key is set but invalid, vector search fails, a warning is logged, and the eval falls back to keyword search. Run the eval both ways after changing the knowledge base, the synonyms or the fusion.

Current result: **Recall@6 = 19/19**, both with keyword search only and with hybrid search.

## Recent changes

### Retrieval
- **k raised from 4 to 6** in the chat route (`app/api/chat/route.ts`) and in the eval.
- **MCP synonym added** (`mcp → model, context, protocol`). The knowledge base usually writes "Model Context Protocol (MCP)". Before this, "Tell me about his MCP experience" matched chunks that only contained the word "experience".
- **C# is now one token.** "C#" used to become two words, `csharp` and `c`, so C# counted twice and pushed Java chunks out. It is now just `csharp`. The `.NET` synonym list uses `csharp` instead of `c`, and a `csharp → harborsafe, unity, asp` synonym was added.
- **Questions with several parts are handled** (step 4 above). For "Does he know Java or C#?", vector search ranked MiniExchange 24th of 32 and HarborSafe 13th, because the project embeddings are mostly about what the projects do, not their languages. Giving keyword search more weight fixed it only at 3×, and even then just barely, and it made the iOS question worse. So this guarantee was used instead.

### Eval
- A case can now expect several chunks, and all of them must be retrieved. The output shows one rank for each chunk.
- The top-k size is a single constant (`K = 6`), and the output reports `Recall@6`.
- New case: "Does he know Java or C#?", which expects both MiniExchange and HarborSafe.
