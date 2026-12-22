import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/server/guards";
import { getPriceIdForPlan, getStripeClient } from "@/lib/stripe";

const checkoutSchema = z.object({
  plan: z.enum(["pro", "premium"]),
  interval: z.enum(["monthly", "yearly"]).default("monthly"),
});

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (auth instanceof NextResponse) return auth;

  const stripe = getStripeClient();
  if (!stripe) {
    return NextResponse.json(
      {
        error: "Stripe billing is not configured on this deployment.",
        code: "STRIPE_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan selection." }, { status: 400 });
  }

  const priceId = getPriceIdForPlan(parsed.data.plan, parsed.data.interval);
  if (!priceId) {
    return NextResponse.json(
      {
        error: `Stripe price ID for ${parsed.data.plan} (${parsed.data.interval}) is not configured.`,
        code: "PRICE_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const admin = createAdminSupabaseClient();
  const { data: sub } = await auth.supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", auth.userId)
    .maybeSingle();

  let customerId = sub?.stripe_customer_id || null;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: auth.email,
      metadata: { supabase_user_id: auth.userId },
    });
    customerId = customer.id;
    if (admin) {
      await admin
        .from("subscriptions")
        .update({ stripe_customer_id: customerId })
        .eq("user_id", auth.userId);
    }
  }

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    request.headers.get("origin") ||
    "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl}/subscription?checkout=success`,
    cancel_url: `${appUrl}/subscription?checkout=canceled`,
    allow_promotion_codes: true,
    client_reference_id: auth.userId,
    subscription_data: {
      metadata: {
        supabase_user_id: auth.userId,
        plan: parsed.data.plan,
      },
    },
  });

  return NextResponse.json({ url: session.url });
}
