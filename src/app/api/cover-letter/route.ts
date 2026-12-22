import { NextResponse } from "next/server";
import { generateCoverLetter } from "@/lib/ai";
import { AIProviderError } from "@/lib/ai/provider";
import { consumeFeatureQuota, resolveAIAccess } from "@/lib/server/guards";
import { generateId } from "@/lib/utils";
import { coverLetterRequestSchema } from "@/lib/validation";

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

  const parsed = coverLetterRequestSchema.safeParse(body);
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
      "cover_letter"
    );
    if (!quota.allowed && quota.errorResponse) return quota.errorResponse;
  }

  try {
    const result = await generateCoverLetter(parsed.data);

    if (access.mode === "authenticated") {
      const { data: saved } = await access.auth.supabase
        .from("cover_letters")
        .insert({
          user_id: access.auth.userId,
          resume_id: parsed.data.resumeId || null,
          company_name: parsed.data.companyName,
          job_title: parsed.data.jobTitle,
          tone: parsed.data.tone,
          content: result.content,
        })
        .select("id, created_at, updated_at")
        .single();

      return NextResponse.json({
        id: saved?.id ?? null,
        content: result.content,
        notes: result.notes,
        createdAt: saved?.created_at ?? new Date().toISOString(),
      });
    }

    return NextResponse.json({
      id: generateId("cl"),
      content: result.content,
      notes: result.notes,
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
      { error: "Unable to generate cover letter." },
      { status: 500 }
    );
  }
}
