import Anthropic from "@anthropic-ai/sdk";
import { retrieve } from "@/lib/retrieve";
import { systemPrompt } from "@/lib/prompt";

export const runtime = "nodejs";

type Msg = { role: "user" | "assistant"; content: string };

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-haiku-5-5";
const MAX_QUESTION = 500;
const MAX_TURNS = 8;

// Simple per-IP rate limit so a public page cannot run up the API bill.
// (In-memory: resets when the server restarts; enough for a personal site.)
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = Number(process.env.RATE_LIMIT ?? 20);
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (rateLimited(ip)) {
    return Response.json(
      { error: "Too many questions in a short time. Please try again in a few minutes." },
      { status: 429 },
    );
  }

  let messages: Msg[];
  try {
    const body = await req.json();
    messages = (body.messages as Msg[])
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-MAX_TURNS)
      .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === "user" ? MAX_QUESTION : 2000) }));
    while (messages.length && messages[0].role !== "user") messages.shift();
    if (!messages.length || messages[messages.length - 1].role !== "user") throw new Error();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "The site owner has not set ANTHROPIC_API_KEY yet." }, { status: 500 });
  }

  // Use the last two user turns as the search query so follow-ups like
  // "what did he test there?" still find the right section.
  const userTurns = messages.filter((m) => m.role === "user").map((m) => m.content);
  const query = userTurns.slice(-2).join(" \n");
  const context = await retrieve(query, 4);

  const client = new Anthropic();
  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: 600,
    system: systemPrompt(context),
    messages,
  });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
      } catch (err) {
        console.error(err);
        controller.enqueue(encoder.encode("\n\nSorry, something went wrong. Please try again."));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });

  const sources = context.filter((c) => c.score > 0).map((c) => ({ id: c.id, title: c.section, doc: c.doc }));
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Sources": encodeURIComponent(JSON.stringify(sources)),
    },
  });
}
