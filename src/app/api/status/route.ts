import { NextResponse } from "next/server";
import { isAIConfigured, isStripeConfigured, isSupabaseConfigured } from "@/lib/config";

export async function GET() {
  return NextResponse.json({
    supabaseConfigured: isSupabaseConfigured(),
    aiConfigured: isAIConfigured(),
    stripeConfigured: isStripeConfigured(),
    demoMode: !isSupabaseConfigured(),
  });
}
