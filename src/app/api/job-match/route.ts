import { NextResponse } from "next/server";
import { matchJobDescription } from "@/lib/ai";
import { AIProviderError } from "@/lib/ai/provider";
import { consumeFeatureQuota, resolveAIAccess } from "@/lib/server/guards";
import { jobMatchRequestSchema } from "@/lib/validation";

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

  const parsed = jobMatchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  if (access.mode === "authenticated") {
    const quota = await consumeFeatureQuota(
      access.auth.userId,
      access.auth.plan,
      "job_match"
    );
    if (!quota.allowed && quota.errorResponse) return quota.errorResponse;
  }

  try {
    const result = await matchJobDescription({
      resumeText: parsed.data.resumeText,
      jobTitle: parsed.data.jobTitle,
      companyName: parsed.data.companyName,
      jobDescription: parsed.data.jobDescription,
    });

    if (access.mode === "authenticated" && parsed.data.resumeId) {
      const { auth } = access;
      const { data: own } = await auth.supabase
        .from("resumes")
        .select("id")
        .eq("id", parsed.data.resumeId)
        .eq("user_id", auth.userId)
        .maybeSingle();

      if (own) {
        await auth.supabase.from("job_matches").insert({
          user_id: auth.userId,
          resume_id: own.id,
          job_title: parsed.data.jobTitle,
          company_name: parsed.data.companyName || null,
          job_description: parsed.data.jobDescription,
          match_score: result.overallMatchScore,
          matching_skills: result.matchingQualifications,
          missing_skills: result.missingRequirements,
          recommendations: result,
        });
      }
    }

    return NextResponse.json({ result });
  } catch (err) {
    if (err instanceof AIProviderError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to complete job match right now.", code: "MATCH_FAILED" },
      { status: 500 }
    );
  }
}
