import { NextResponse } from "next/server";
import {
  isAiConfigured,
  ProviderError,
  streamChatCompletion,
  type ChatMessage,
  type ProviderErrorCode,
} from "@/lib/ai";
import { isLang } from "@/lib/i18n";
import { getTrack } from "@/lib/tracks";

export const runtime = "nodejs";

const MAX_HISTORY_MESSAGES = 30;

type Body = {
  messages?: ChatMessage[];
  lang?: string;
  mode?: string;
  track?: string;
};

export async function POST(request: Request) {
  let body: Body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const allMessages = (body.messages ?? []).filter(
    (m) =>
      m &&
      (m.role === "user" || m.role === "assistant") &&
      typeof m.content === "string" &&
      m.content.trim().length > 0
  );

  if (allMessages.length === 0) {
    return NextResponse.json({ error: "No messages" }, { status: 400 });
  }

  // Keep the most recent turns so long chats stay inside the context limit.
  const messages = allMessages.slice(-MAX_HISTORY_MESSAGES);

  const lang = isLang(body.lang) ? body.lang : "bn";
  const track = getTrack(body.track);
  const mode = body.mode === "viva" && track ? "viva" : "general";

  if (!isAiConfigured()) {
    return NextResponse.json(
      { error: "AI provider is not configured" },
      { status: 503 }
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: {
        t: "delta" | "error" | "done";
        v?: string;
        c?: ProviderErrorCode;
      }) => {
        controller.enqueue(encoder.encode(JSON.stringify(payload) + "\n"));
      };
      try {
        for await (const chunk of streamChatCompletion(messages, lang, mode, track)) {
          send({ t: "delta", v: chunk });
        }
        send({ t: "done" });
      } catch (error) {
        const code: ProviderErrorCode =
          error instanceof ProviderError ? error.code : "unknown";
        const message =
          error instanceof Error ? error.message : "Unknown provider error";
        send({ t: "error", v: message, c: code });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
