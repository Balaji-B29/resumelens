import { NextResponse } from "next/server";
import { generateInterviewQuestions } from "@/lib/ai";
import { AIProviderError } from "@/lib/ai/provider";
import { consumeFeatureQuota, resolveAIAccess } from "@/lib/server/guards";
import { generateId } from "@/lib/utils";
import { interviewGenerateSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const access = await resolveAIAccess(request);
  if (access instanceof NextResponse) return access;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = interviewGenerateSchema.safeParse(body);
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
    const questions = await generateInterviewQuestions(parsed.data);

    if (access.mode === "authenticated") {
      const { data: session } = await access.auth.supabase
        .from("interview_sessions")
        .insert({
          user_id: access.auth.userId,
          resume_id: parsed.data.resumeId || null,
          job_title: parsed.data.jobTitle,
          difficulty: parsed.data.difficulty,
          questions,
          answers: {},
          feedback: {},
        })
        .select("id, created_at")
        .single();

      return NextResponse.json({
        sessionId: session?.id ?? null,
        questions,
        createdAt: session?.created_at ?? new Date().toISOString(),
      });
    }

    return NextResponse.json({
      sessionId: generateId("int"),
      questions,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    if (err instanceof AIProviderError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to generate interview questions." },
      { status: 500 }
    );
  }
}
