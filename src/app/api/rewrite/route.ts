import { NextResponse } from "next/server";
import { rewriteResumeContent } from "@/lib/ai";
import { AIProviderError } from "@/lib/ai/provider";
import { consumeFeatureQuota, resolveAIAccess } from "@/lib/server/guards";
import { rewriteRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 45;

export async function POST(request: Request) {
  const access = await resolveAIAccess(request);
  if (access instanceof NextResponse) return access;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = rewriteRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input." },
      { status: 400 }
    );
  }

  if (access.mode === "authenticated") {
    const quota = await consumeFeatureQuota(
      access.auth.userId,
      access.auth.plan,
      "rewrite"
    );
    if (!quota.allowed && quota.errorResponse) return quota.errorResponse;
  }

  try {
    const result = await rewriteResumeContent(parsed.data);
    return NextResponse.json({ result });
  } catch (err) {
    if (err instanceof AIProviderError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Rewrite request failed. Please try again." },
      { status: 500 }
    );
  }
}
