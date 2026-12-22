import { NextResponse } from "next/server";
import { evaluateInterviewAnswer } from "@/lib/ai";
import { AIProviderError } from "@/lib/ai/provider";
import { consumeFeatureQuota, resolveAIAccess } from "@/lib/server/guards";
import { interviewEvaluateSchema } from "@/lib/validation";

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

  const parsed = interviewEvaluateSchema.safeParse(body);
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
      "interview"
    );
    if (!quota.allowed && quota.errorResponse) return quota.errorResponse;
  }

  try {
    const feedback = await evaluateInterviewAnswer(parsed.data);

    if (access.mode === "authenticated" && parsed.data.sessionId) {
      const { auth } = access;
      const { data: session } = await auth.supabase
        .from("interview_sessions")
        .select("id, answers, feedback")
        .eq("id", parsed.data.sessionId)
        .eq("user_id", auth.userId)
        .maybeSingle();

      if (session) {
        await auth.supabase
          .from("interview_sessions")
          .update({
            answers: {
              ...(session.answers || {}),
              [parsed.data.questionId]: parsed.data.answer,
            },
            feedback: {
              ...(session.feedback || {}),
              [parsed.data.questionId]: feedback,
            },
          })
          .eq("id", session.id);
      }
    }

    return NextResponse.json({ feedback });
  } catch (err) {
    if (err instanceof AIProviderError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to evaluate interview answer." },
      { status: 500 }
    );
  }
}
