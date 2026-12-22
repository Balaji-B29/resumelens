export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isSupabaseServiceConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function isAIConfigured(): boolean {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  if (provider === "openai") {
    return Boolean(process.env.OPENAI_API_KEY);
  }
  return Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);
}

export function getAIProviderConfig(): {
  provider: "gemini" | "openai";
  model: string;
  apiKey: string;
} | null {
  const requested = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  if (requested === "openai" && process.env.OPENAI_API_KEY) {
    return {
      provider: "openai",
      model: process.env.AI_MODEL || "gpt-4o-mini",
      apiKey: process.env.OPENAI_API_KEY,
    };
  }
  if (requested === "gemini" && process.env.GEMINI_API_KEY) {
    return {
      provider: "gemini",
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      apiKey: process.env.GEMINI_API_KEY,
    };
  }
  if (process.env.GEMINI_API_KEY) {
    return {
      provider: "gemini",
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      apiKey: process.env.GEMINI_API_KEY,
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: "openai",
      model: process.env.AI_MODEL || "gpt-4o-mini",
      apiKey: process.env.OPENAI_API_KEY,
    };
  }
  return null;
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function isDemoModeServer(): boolean {
  return !isSupabaseConfigured();
}
