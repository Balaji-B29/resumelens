import { getAIProviderConfig } from "@/lib/config";
import { safeJsonParse } from "@/lib/utils";

export class AIProviderError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 502, code = "AI_ERROR") {
    super(message);
    this.name = "AIProviderError";
    this.status = status;
    this.code = code;
  }
}

interface GenerateJsonOptions {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  retries?: number;
}

export interface AIJsonResponse {
  data: unknown;
  provider: "gemini" | "openai";
  model: string;
}

/**
 * Calls the configured server-side AI provider (Gemini or OpenAI) and returns
 * parsed JSON. Includes timeout control, exponential backoff retries on
 * transient errors, and strict server-side key isolation.
 */
export async function callAIJson(options: GenerateJsonOptions): Promise<AIJsonResponse> {
  const config = getAIProviderConfig();
  if (!config) {
    throw new AIProviderError(
      "AI provider credentials are not configured on the server.",
      503,
      "AI_NOT_CONFIGURED"
    );
  }

  const {
    systemPrompt,
    userPrompt,
    temperature = 0.2,
    maxTokens = 6000,
    timeoutMs = 55000,
    retries = 2,
  } = options;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      let rawText = "";

      if (config.provider === "gemini") {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          config.model
        )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
            contents: [
              {
                role: "user",
                parts: [{ text: userPrompt }],
              },
            ],
            generationConfig: {
              temperature,
              maxOutputTokens: maxTokens,
              responseMimeType: "application/json",
            },
          }),
        });

        if (res.status === 429) {
          throw new AIProviderError(
            "AI rate limit reached. Please wait a moment and try again.",
            429,
            "RATE_LIMITED"
          );
        }

        if (!res.ok) {
          let detail = "";
          try {
            const errJson = await res.json();
            detail = errJson?.error?.message ? ` ${errJson.error.message}` : "";
          } catch {
            // ignore non-JSON body
          }
          throw new AIProviderError(
            `AI service returned status ${res.status}.${detail}`,
            res.status >= 500 ? 502 : res.status,
            "PROVIDER_ERROR"
          );
        }

        const json = await res.json();
        rawText =
          json?.candidates?.[0]?.content?.parts
            ?.map((p: { text?: string }) => p.text ?? "")
            .join("") ?? "";
      } else {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${config.apiKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: config.model,
            temperature,
            max_tokens: maxTokens,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
        });

        if (res.status === 429) {
          throw new AIProviderError(
            "AI rate limit reached. Please wait a moment and try again.",
            429,
            "RATE_LIMITED"
          );
        }

        if (!res.ok) {
          let detail = "";
          try {
            const errJson = await res.json();
            detail = errJson?.error?.message ? ` ${errJson.error.message}` : "";
          } catch {
            // ignore non-JSON body
          }
          throw new AIProviderError(
            `AI service returned status ${res.status}.${detail}`,
            res.status >= 500 ? 502 : res.status,
            "PROVIDER_ERROR"
          );
        }

        const json = await res.json();
        rawText = json?.choices?.[0]?.message?.content ?? "";
      }

      clearTimeout(timer);

      const parsed = safeJsonParse<unknown>(rawText);
      if (!parsed || typeof parsed !== "object") {
        throw new AIProviderError(
          "AI returned an invalid JSON payload.",
          502,
          "INVALID_JSON"
        );
      }

      return {
        data: parsed,
        provider: config.provider,
        model: config.model,
      };
    } catch (err) {
      clearTimeout(timer);
      const error =
        err instanceof Error ? err : new Error("Unknown AI request failure.");
      lastError = error;

      const isAbort = error.name === "AbortError";
      if (isAbort) {
        lastError = new AIProviderError(
          "The AI request timed out. Please try again with a shorter document or wait a moment.",
          504,
          "TIMEOUT"
        );
      }

      const isRetryable =
        isAbort ||
        (error instanceof AIProviderError &&
          (error.status === 429 || error.status >= 500));

      if (!isRetryable || attempt === retries) {
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }

  if (lastError instanceof AIProviderError) {
    throw lastError;
  }

  throw new AIProviderError(
    lastError?.message || "Failed to contact the AI provider.",
    502,
    "AI_FAILED"
  );
}

/**
 * Minimizes accidental exposure of overly sensitive patterns before sending text
 * to an external AI provider (keeps name/role context while stripping SSN-like
 * strings and long payment card patterns).
 */
export function minimizeSensitivePatterns(text: string): string {
  return text
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[REDACTED-ID]")
    .replace(/\b(?:\d[ -]*?){13,16}\b/g, "[REDACTED-NUMBER]");
}
