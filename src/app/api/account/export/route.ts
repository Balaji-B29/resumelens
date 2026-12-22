import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/server/guards";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (auth instanceof NextResponse) return auth;

  const [
    profile,
    resumes,
    analyses,
    jobMatches,
    coverLetters,
    interviews,
    subscription,
    usage,
  ] = await Promise.all([
    auth.supabase.from("profiles").select("*").eq("id", auth.userId).maybeSingle(),
    auth.supabase.from("resumes").select("*").eq("user_id", auth.userId),
    auth.supabase.from("analyses").select("*").eq("user_id", auth.userId),
    auth.supabase.from("job_matches").select("*").eq("user_id", auth.userId),
    auth.supabase.from("cover_letters").select("*").eq("user_id", auth.userId),
    auth.supabase.from("interview_sessions").select("*").eq("user_id", auth.userId),
    auth.supabase.from("subscriptions").select("*").eq("user_id", auth.userId).maybeSingle(),
    auth.supabase.from("usage_records").select("*").eq("user_id", auth.userId),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    profile: profile.data,
    resumes: resumes.data,
    analyses: analyses.data,
    jobMatches: jobMatches.data,
    coverLetters: coverLetters.data,
    interviewSessions: interviews.data,
    subscription: subscription.data,
    usageRecords: usage.data,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="resumelens-personal-data.json"',
    },
  });
}
