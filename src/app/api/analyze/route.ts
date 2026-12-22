import { NextResponse } from "next/server";
import { analyzeResume } from "@/lib/ai";
import { AIProviderError } from "@/lib/ai/provider";
import { PLANS } from "@/constants";
import {
  consumeFeatureQuota,
  resolveAIAccess,
} from "@/lib/server/guards";
import { generateId } from "@/lib/utils";
import { analyzeRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const access = await resolveAIAccess(request);
  if (access instanceof NextResponse) return access;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid analysis request.",
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  const input = parsed.data;

  // Standalone AI mode (GEMINI_API_KEY / OPENAI_API_KEY configured without Supabase)
  if (access.mode === "standalone") {
    try {
      const result = await analyzeResume({
        resumeText: input.resumeText,
        targetRole: input.targetRole,
        companyName: input.companyName,
        jobDescription: input.jobDescription,
        experienceLevel: input.experienceLevel,
        industry: input.industry,
        includeRecruiterView: input.includeRecruiterView,
      });

      return NextResponse.json({
        id: generateId("report"),
        resumeId: input.resumeId || generateId("resume"),
        result,
        createdAt: new Date().toISOString(),
        standalone: true,
      });
    } catch (err) {
      if (err instanceof AIProviderError) {
        return NextResponse.json(
          { error: err.message, code: err.code },
          { status: err.status }
        );
      }
      return NextResponse.json(
        { error: "Failed to analyze resume. Please try again.", code: "ANALYSIS_FAILED" },
        { status: 500 }
      );
    }
  }

  const { auth } = access;
  const planDef = PLANS[auth.plan] ?? PLANS.free;
  const includeRecruiter = input.includeRecruiterView && planDef.allowRecruiterView;

  // Enforce atomic monthly quota BEFORE calling AI provider
  const quota = await consumeFeatureQuota(auth.userId, auth.plan, "analysis");
  if (!quota.allowed && quota.errorResponse) return quota.errorResponse;

  try {
    let resumeId = input.resumeId;

    if (resumeId) {
      // Verify ownership
      const { data: existing } = await auth.supabase
        .from("resumes")
        .select("id")
        .eq("id", resumeId)
        .eq("user_id", auth.userId)
        .maybeSingle();

      if (!existing) {
        return NextResponse.json(
          { error: "Resume not found or access denied.", code: "NOT_FOUND" },
          { status: 404 }
        );
      }
    } else {
      const { data: created, error: createErr } = await auth.supabase
        .from("resumes")
        .insert({
          user_id: auth.userId,
          title: input.title || input.targetRole || "Pasted Resume",
          file_type: "text",
          file_size: Buffer.byteLength(input.resumeText, "utf8"),
          extracted_text: input.resumeText,
          template: "professional",
        })
        .select("id")
        .single();

      if (createErr || !created) {
        return NextResponse.json(
          { error: "Failed to save resume text.", code: "DB_ERROR" },
          { status: 500 }
        );
      }
      resumeId = created.id;
    }

    const result = await analyzeResume({
      resumeText: input.resumeText,
      targetRole: input.targetRole,
      companyName: input.companyName,
      jobDescription: input.jobDescription,
      experienceLevel: input.experienceLevel,
      industry: input.industry,
      includeRecruiterView: includeRecruiter,
    });

    const { data: analysisRow, error: insertError } = await auth.supabase
      .from("analyses")
      .insert({
        user_id: auth.userId,
        resume_id: resumeId,
        target_role: input.targetRole || null,
        company_name: input.companyName || null,
        job_description: input.jobDescription || null,
        overall_score: result.overallScore,
        ats_score: result.scores.ats,
        content_score: result.scores.content,
        formatting_score: result.scores.formatting,
        grammar_score: result.scores.grammar,
        impact_score: result.scores.impact,
        keyword_score: result.scores.keywords,
        job_match_score: result.jobMatch?.overallMatchScore ?? null,
        analysis_result: result,
        status: "completed",
      })
      .select("id, created_at")
      .single();

    if (insertError || !analysisRow) {
      return NextResponse.json(
        { error: "Analysis completed but failed to save report.", code: "DB_ERROR" },
        { status: 500 }
      );
    }

    await auth.supabase.from("notifications").insert({
      user_id: auth.userId,
      title: "Analysis complete",
      message: `Your resume report${input.targetRole ? ` for ${input.targetRole}` : ""} is ready (score: ${result.overallScore ?? "N/A"}/100).`,
    });

    return NextResponse.json({
      id: analysisRow.id,
      resumeId,
      result,
      createdAt: analysisRow.created_at,
    });
  } catch (err) {
    if (err instanceof AIProviderError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to analyze resume. Please try again.", code: "ANALYSIS_FAILED" },
      { status: 500 }
    );
  }
}
