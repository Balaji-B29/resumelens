import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/server/guards";

export async function DELETE() {
  const auth = await requireAuthenticatedUser();
  if (auth instanceof NextResponse) return auth;

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      {
        error: "Account deletion requires SUPABASE_SERVICE_ROLE_KEY on the server.",
      },
      { status: 503 }
    );
  }

  // Delete all private resume files belonging to the user
  const { data: resumes } = await auth.supabase
    .from("resumes")
    .select("file_path")
    .eq("user_id", auth.userId);

  const filePaths = (resumes || [])
    .map((r) => r.file_path)
    .filter((p): p is string => Boolean(p));

  if (filePaths.length > 0) {
    await admin.storage.from("resumes").remove(filePaths);
  }

  // Delete auth user (cascades all user-owned DB rows)
  const { error } = await admin.auth.admin.deleteUser(auth.userId);
  if (error) {
    return NextResponse.json(
      { error: "Failed to delete account. Please contact support." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
