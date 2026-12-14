import type { Lang } from "./i18n";
import { buildSystemPrompt, type ChatMode } from "./prompt";
import type { Track } from "./tracks";

export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

type Provider = {
  name: "baseten" | "ideavo" | "groq";
  apiKey: string;
  baseUrl: string;
  model: string;
};

const BASETEN_BASE_URL = "https://inference.baseten.co/v1";
const BASETEN_DEFAULT_MODEL = "deepseek-ai/DeepSeek-V4.1-Flash-1017";
const IDEAVO_BASE_URL = "https://pulse.ideavo.ai/v1";
const IDEAVO_DEFAULT_MODEL = "deepseek/deepseek-v4.1-flash-1017";
const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const GROQ_DEFAULT_MODEL = "llama-3.3-70b-versatile";

/**
 * Provider fallback chain, in order. A provider is only included when its
 * API key env var is present; providers without a key are skipped.
 *   1. Baseten      (BASETEN_API_KEY)  - DeepSeek V4.1 Flash
 *   2. Ideavo Pulse (IDEAVO_API_KEY)   - DeepSeek V4.1 Flash
 *   3. Groq         (GROQ_API_KEY)     - OpenAI-compatible chat API
 * Voice note: DEEPGRAM_API_KEY is reserved for optional cloud speech-to-text.
 * The default voice path is the phone/browser Web Speech API (bn-BD), so
 * Deepgram is not part of the chat chain.
 * All chat providers speak the OpenAI Chat Completions protocol.
 */
export function getProviders(): Provider[] {
  const providers: Provider[] = [];
  const add = (
    name: Provider["name"],
    key: string | undefined,
    url: string | undefined,
    defaultUrl: string,
    model: string | undefined,
    defaultModel: string
  ) => {
    const apiKey = key?.trim();
    if (!apiKey) return;
    providers.push({
      name,
      apiKey,
      baseUrl: (url?.trim() || defaultUrl).replace(/\/$/, ""),
      model: model?.trim() || defaultModel,
    });
  };
  add("baseten", process.env.BASETEN_API_KEY, process.env.BASETEN_API_URL,
    BASETEN_BASE_URL, process.env.BASETEN_MODEL_ID, BASETEN_DEFAULT_MODEL);
  add("ideavo", process.env.IDEAVO_API_KEY, process.env.IDEAVO_API_URL,
    IDEAVO_BASE_URL, process.env.IDEAVO_MODEL_ID, IDEAVO_DEFAULT_MODEL);
  add("groq", process.env.GROQ_API_KEY, process.env.GROQ_API_URL,
    GROQ_BASE_URL, process.env.GROQ_MODEL_ID, GROQ_DEFAULT_MODEL);
  return providers;
}

export function getProvider(): Provider | null {
  return getProviders()[0] ?? null;
}

export type ProviderErrorCode =
  | "notConfigured"
  | "auth"
  | "overloaded"
  | "model"
  | "truncated"
  | "unknown";

export class ProviderError extends Error {
  code: ProviderErrorCode;

  constructor(code: ProviderErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export function isAiConfigured(): boolean {
  return getProvider() !== null;
}

/**
 * Streams a chat completion from an OpenAI-compatible Chat Completions API.
 * Yields plain text chunks. Throws if the provider fails or the stream ends
 * before the `[DONE]` marker, since a 200 status alone does not mean the
 * answer is complete.
 */
export async function* streamChatCompletion(
  messages: ChatMessage[],
  lang: Lang,
  mode: ChatMode = "general",
  track?: Track | null
): AsyncGenerator<string> {
  const providers = getProviders();
  if (providers.length === 0) {
    throw new ProviderError("notConfigured", "AI provider is not configured");
  }
  let lastError: unknown = null;
  for (const provider of providers) {
    let yielded = false;
    try {
      for await (const chunk of streamFromProvider(provider, messages, lang, mode, track)) {
        yielded = true;
        yield chunk;
      }
      return;
    } catch (error) {
      // Mid-stream failure cannot be retried on another provider without
      // duplicating text, so only fall through before the first chunk.
      if (yielded) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new ProviderError("unknown", "All AI providers failed");
}

async function* streamFromProvider(
  provider: Provider,
  messages: ChatMessage[],
  lang: Lang,
  mode: ChatMode,
  track?: Track | null
): AsyncGenerator<string> {

  const payload = {
    model: provider.model,
    stream: true,
    max_tokens: 2000,
    messages: [
      { role: "system", content: buildSystemPrompt(lang, mode, track) },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ],
  };

  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${provider.apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => "");
    const status = response.status;
    const code: ProviderErrorCode =
      status === 401 || status === 403
        ? "auth"
        : status === 429 || status === 529
          ? "overloaded"
          : status === 404
            ? "model"
            : "unknown";
    throw new ProviderError(
      code,
      `Provider error ${status}: ${detail.slice(0, 400) || "unknown"}`
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let completed = false;
  let finishReason: string | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (!data) continue;
      if (data === "[DONE]") {
        completed = true;
        continue;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(data);
      } catch {
        continue;
      }

      const chunk = parsed as {
        error?: unknown;
        choices?: { delta?: { content?: unknown }; finish_reason?: string }[];
      };

      if (chunk.error) {
        throw new ProviderError(
          "unknown",
          `Provider stream error: ${JSON.stringify(chunk.error).slice(0, 400)}`
        );
      }

      const choice = chunk.choices?.[0];
      if (choice?.finish_reason) finishReason = choice.finish_reason;

      const delta = choice?.delta?.content;
      if (typeof delta === "string" && delta) yield delta;
    }
  }

  if (!completed) {
    throw new ProviderError("truncated", "Stream ended before completion");
  }
  if (finishReason === "length") {
    throw new ProviderError(
      "truncated",
      "Answer was cut off by the output token limit"
    );
  }
}
