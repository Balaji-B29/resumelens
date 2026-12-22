import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import {
  getStripeClient,
  mapStripeStatus,
  resolvePlanFromPriceId,
} from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const stripe = getStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const admin = createAdminSupabaseClient();

  if (!stripe || !webhookSecret || !admin) {
    return NextResponse.json(
      { error: "Stripe webhook endpoint is not fully configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header." }, { status: 400 });
  }

  const rawBody = await request.text();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  // Idempotency check
  const { data: existingEvent } = await admin
    .from("stripe_events")
    .select("event_id")
    .eq("event_id", event.id)
    .maybeSingle();

  if (existingEvent) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.client_reference_id;
        const customerId =
          typeof session.customer === "string"
            ? session.customer
            : session.customer?.id ?? null;
        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id ?? null;

        if (userId && subscriptionId) {
          const sub = await stripe.subscriptions.retrieve(subscriptionId);
          const priceId = sub.items.data[0]?.price?.id;
          const plan = resolvePlanFromPriceId(priceId);
          const firstItem = sub.items.data[0];

          await admin.from("subscriptions").upsert(
            {
              user_id: userId,
              stripe_customer_id: customerId,
              stripe_subscription_id: subscriptionId,
              plan,
              status: mapStripeStatus(sub.status),
              current_period_start: firstItem?.current_period_start
                ? new Date(firstItem.current_period_start * 1000).toISOString()
                : null,
              current_period_end: firstItem?.current_period_end
                ? new Date(firstItem.current_period_end * 1000).toISOString()
                : null,
            },
            { onConflict: "user_id" }
          );
        }
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId =
          typeof sub.customer === "string" ? sub.customer : sub.customer?.id ?? null;
        const priceId = sub.items.data[0]?.price?.id;
        const isDeleted = event.type === "customer.subscription.deleted";
        const firstItem = sub.items.data[0];

        if (customerId) {
          await admin
            .from("subscriptions")
            .update({
              stripe_subscription_id: isDeleted ? null : sub.id,
              plan: isDeleted ? "free" : resolvePlanFromPriceId(priceId),
              status: isDeleted ? "canceled" : mapStripeStatus(sub.status),
              current_period_start: firstItem?.current_period_start
                ? new Date(firstItem.current_period_start * 1000).toISOString()
                : null,
              current_period_end: firstItem?.current_period_end
                ? new Date(firstItem.current_period_end * 1000).toISOString()
                : null,
            })
            .eq("stripe_customer_id", customerId);
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId =
          typeof invoice.customer === "string"
            ? invoice.customer
            : invoice.customer?.id ?? null;
        if (customerId) {
          await admin
            .from("subscriptions")
            .update({ status: "past_due" })
            .eq("stripe_customer_id", customerId);
        }
        break;
      }
      default:
        break;
    }

    await admin.from("stripe_events").insert({
      event_id: event.id,
      event_type: event.type,
    });

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
