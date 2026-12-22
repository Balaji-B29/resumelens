import Stripe from "stripe";
import type { PlanId } from "@/types";

let stripeInstance: Stripe | null = null;

export function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!stripeInstance) {
    stripeInstance = new Stripe(key, {
      typescript: true,
    });
  }
  return stripeInstance;
}

export function getPriceIdForPlan(
  plan: Exclude<PlanId, "free">,
  interval: "monthly" | "yearly"
): string | null {
  if (plan === "pro") {
    return interval === "yearly"
      ? process.env.STRIPE_PRO_YEARLY_PRICE_ID || null
      : process.env.STRIPE_PRO_MONTHLY_PRICE_ID || null;
  }
  return interval === "yearly"
    ? process.env.STRIPE_PREMIUM_YEARLY_PRICE_ID || null
    : process.env.STRIPE_PREMIUM_MONTHLY_PRICE_ID || null;
}

export function resolvePlanFromPriceId(priceId: string | null | undefined): PlanId {
  if (!priceId) return "free";
  if (
    priceId === process.env.STRIPE_PREMIUM_MONTHLY_PRICE_ID ||
    priceId === process.env.STRIPE_PREMIUM_YEARLY_PRICE_ID
  ) {
    return "premium";
  }
  if (
    priceId === process.env.STRIPE_PRO_MONTHLY_PRICE_ID ||
    priceId === process.env.STRIPE_PRO_YEARLY_PRICE_ID
  ) {
    return "pro";
  }
  return "free";
}

export function mapStripeStatus(
  status: string
): "active" | "trialing" | "past_due" | "canceled" | "incomplete" | "unpaid" {
  switch (status) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
      return "past_due";
    case "canceled":
    case "incomplete_expired":
      return "canceled";
    case "incomplete":
      return "incomplete";
    case "unpaid":
      return "unpaid";
    default:
      return "canceled";
  }
}
