# AI projects

## AI Job Application Agent (personal project)
Stack: React, TypeScript, Node.js, Python, Claude API, MCP, WebSockets.
- A full-stack application that runs a multi-agent Claude pipeline (three agents) to tailor job applications from a candidate profile.
- Streams agent progress to a React/TypeScript user interface over a Node.js WebSocket API.
- Gives the agents profile-based context and tools through the Model Context Protocol (MCP).
- Built with Claude Code as his AI pair-programming tool. He has also planned an AWS deployment and is exploring turning it into a product.

## AI Data Analytics Agent (personal project)
Stack: Python, pandas, LLM tool use.
- An agent that answers natural-language questions over tabular data by calling Python data-processing tools.
- He evaluated the agent's answers for accuracy against expected results.

## Ask Hamza — this RAG resume site (personal project)
Stack: Next.js, TypeScript, Claude API, retrieval-augmented generation.
- The site you are using: his experience is split into a knowledge base, each question retrieves the most relevant chunks with BM25 keyword search (optionally fused with vector embeddings), and Claude answers only from those chunks and shows its sources.
- Guardrails: the assistant refuses to invent facts and points recruiters to email for anything not in the knowledge base.

## Licence Plate Detection and Recognition (course project)
Stack: Python, TensorFlow.
- A computer-vision model that detects licence plates in images and reads their characters.
