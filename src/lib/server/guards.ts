import { NextResponse } from "next/server";
import { PLANS } from "@/constants";
import { isAIConfigured, isSupabaseConfigured } from "@/lib/config";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentBillingPeriod } from "@/lib/utils";
import type { FeatureKey, PlanId } from "@/types";

// Lightweight in-memory rate limiter for single-instance/serverless burst protection
const rateMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(identifier: string, limit?: number): boolean {
  const maxPerMin =
    limit ?? Number.parseInt(process.env.RATE_LIMIT_PER_MINUTE || "20", 10);
  const now = Date.now();
  const entry = rateMap.get(identifier);
  if (!entry || entry.resetAt <= now) {
    rateMap.set(identifier, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= maxPerMin) return false;
  entry.count += 1;
  return true;
}

export interface AuthGuardSuccess {
  userId: string;
  email: string;
  plan: PlanId;
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>;
}

export async function requireAuthenticatedUser(): Promise<
  AuthGuardSuccess | NextResponse
> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "Backend services are not configured. Explore ResumeLens in Demo Mode or configure Supabase environment variables.",
        code: "BACKEND_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json(
      { error: "Please sign in to perform this action.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  if (!checkRateLimit(user.id)) {
    return NextResponse.json(
      {
        error: "Too many requests. Please wait a minute and try again.",
        code: "RATE_LIMITED",
      },
      { status: 429 }
    );
  }

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("plan, status")
    .eq("user_id", user.id)
    .maybeSingle();

  const plan: PlanId =
    sub && (sub.status === "active" || sub.status === "trialing")
      ? (sub.plan as PlanId)
      : "free";

  return { userId: user.id, email: user.email ?? "", plan, supabase };
}

export type AIAccessSuccess =
  | { mode: "authenticated"; auth: AuthGuardSuccess }
  | { mode: "standalone" };

/**
 * Resolves access for AI endpoints:
 * - When Supabase is configured: requires authenticated user + monthly quota.
 * - When Supabase is NOT configured but an AI key IS set: enables standalone
 *   live AI mode protected by per-IP burst rate limiting.
 */
export async function resolveAIAccess(
  request: Request
): Promise<AIAccessSuccess | NextResponse> {
  if (!isSupabaseConfigured()) {
    if (!isAIConfigured()) {
      return NextResponse.json(
        {
          error: "AI provider credentials are not configured on the server.",
          code: "AI_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const forwarded = request.headers.get("x-forwarded-for") || "";
    const clientIp = forwarded.split(",")[0]?.trim() || "local-client";
    if (!checkRateLimit(`ai:${clientIp}`, 15)) {
      return NextResponse.json(
        {
          error: "Too many AI requests. Please wait a minute and try again.",
          code: "RATE_LIMITED",
        },
        { status: 429 }
      );
    }

    return { mode: "standalone" };
  }

  const auth = await requireAuthenticatedUser();
  if (auth instanceof NextResponse) return auth;
  return { mode: "authenticated", auth };
}

/**
 * Enforces plan feature access and atomically increments monthly usage via the
 * service-role RPC function `increment_usage`. Never trusts frontend plan state.
 */
export async function consumeFeatureQuota(
  userId: string,
  plan: PlanId,
  feature: FeatureKey
): Promise<{ allowed: boolean; errorResponse?: NextResponse }> {
  const planDef = PLANS[plan] ?? PLANS.free;
  const limit = planDef.limits[feature] ?? 0;

  if (limit <= 0) {
    return {
      allowed: false,
      errorResponse: NextResponse.json(
        {
          error: `This feature requires an upgraded plan. Your current ${planDef.name} plan does not include it.`,
          code: "PLAN_UPGRADE_REQUIRED",
        },
        { status: 403 }
      ),
    };
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    // Allow graceful error rather than silent bypass when service key missing
    return {
      allowed: false,
      errorResponse: NextResponse.json(
        {
          error: "Server usage verification requires SUPABASE_SERVICE_ROLE_KEY to be configured.",
          code: "SERVICE_KEY_MISSING",
        },
        { status: 503 }
      ),
    };
  }

  const { periodStart, periodEnd } = getCurrentBillingPeriod();

  const { data: incremented, error } = await admin.rpc("increment_usage", {
    p_user_id: userId,
    p_feature: feature,
    p_period_start: periodStart,
    p_period_end: periodEnd,
    p_limit: limit,
  });

  if (error) {
    return {
      allowed: false,
      errorResponse: NextResponse.json(
        { error: "Unable to verify monthly usage quota right now.", code: "QUOTA_ERROR" },
        { status: 500 }
      ),
    };
  }

  if (!incremented) {
    return {
      allowed: false,
      errorResponse: NextResponse.json(
        {
          error: `You have reached your monthly limit of ${limit} for this feature on the ${planDef.name} plan.`,
          code: "QUOTA_EXCEEDED",
        },
        { status: 402 }
      ),
    };
  }

  return { allowed: true };
}
