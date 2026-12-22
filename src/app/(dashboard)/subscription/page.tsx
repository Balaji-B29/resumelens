"use client";

import * as React from "react";
import { Check, CreditCard, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PLANS } from "@/constants";
import { useAppData } from "@/hooks/use-app-data";
import { cn, formatDate } from "@/lib/utils";
import type { PlanId } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/primitives";

export default function SubscriptionPage() {
  const {
    demoMode,
    stripeConfigured,
    plan,
    subscription,
    analysesUsedThisMonth,
    analysesLimit,
  } = useAppData();

  const [billing, setBilling] = React.useState<"monthly" | "yearly">("monthly");
  const [loadingPlan, setLoadingPlan] = React.useState<string | null>(null);
  const [portalLoading, setPortalLoading] = React.useState(false);

  const handleCheckout = async (targetPlan: Exclude<PlanId, "free">) => {
    if (demoMode || !stripeConfigured) {
      toast.info(
        "Stripe is not configured in this environment. Add STRIPE_SECRET_KEY and Price IDs to .env.local to process live checkouts."
      );
      return;
    }

    setLoadingPlan(targetPlan);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: targetPlan, interval: billing }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        toast.error(data.error || "Unable to open Stripe Checkout.");
        return;
      }
      window.location.href = data.url;
    } catch {
      toast.error("Network error starting checkout.");
    } finally {
      setLoadingPlan(null);
    }
  };

  const handlePortal = async () => {
    if (demoMode || !stripeConfigured) {
      toast.info("Stripe Customer Portal requires live Stripe configuration.");
      return;
    }
    setPortalLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) {
        toast.error(data.error || "Unable to open billing portal.");
        return;
      }
      window.location.href = data.url;
    } catch {
      toast.error("Network error opening billing portal.");
    } finally {
      setPortalLoading(false);
    }
  };

  const pct =
    analysesLimit > 0 ? Math.min(100, (analysesUsedThisMonth / analysesLimit) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Subscription &amp; Billing
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Track monthly usage and manage your plan through Stripe.
          </p>
        </div>
        <Button variant="outline" onClick={handlePortal} disabled={portalLoading}>
          {portalLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CreditCard className="h-4 w-4" />
          )}
          Manage Billing
          <ExternalLink className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Current plan usage summary */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              Current Plan: {PLANS[plan].name}
              <Badge variant={plan === "free" ? "outline" : "success"}>
                {demoMode ? "Demo Preview" : subscription?.status || "Active"}
              </Badge>
            </CardTitle>
            <CardDescription>
              {subscription?.current_period_end
                ? `Current period ends ${formatDate(subscription.current_period_end)}`
                : "Monthly usage resets on the 1st of each UTC month."}
            </CardDescription>
          </div>
          <div className="text-right text-sm tabular-nums">
            <span className="font-bold text-foreground">{analysesUsedThisMonth}</span>
            <span className="text-muted-foreground"> / {analysesLimit} analyses used</span>
          </div>
        </CardHeader>
        <CardContent>
          <Progress value={pct} />
        </CardContent>
      </Card>

      {/* Billing interval toggle */}
      <div className="flex justify-center">
        <div className="inline-flex items-center rounded-xl border border-border bg-surface p-1">
          <button
            type="button"
            onClick={() => setBilling("monthly")}
            className={cn(
              "rounded-lg px-4 py-1.5 text-sm font-medium transition-colors",
              billing === "monthly"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling("yearly")}
            className={cn(
              "rounded-lg px-4 py-1.5 text-sm font-medium transition-colors",
              billing === "yearly"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Yearly (Save 20%)
          </button>
        </div>
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {(["free", "pro", "premium"] as const).map((id) => {
          const p = PLANS[id];
          const isCurrent = plan === id;
          const price =
            billing === "monthly" ? p.monthlyPrice : p.yearlyMonthlyEquivalent;

          return (
            <Card
              key={id}
              className={cn(
                "flex flex-col justify-between p-6 relative",
                p.recommended && "border-primary ring-1 ring-primary/30 shadow-elevated"
              )}
            >
              {p.recommended && (
                <Badge className="absolute -top-3 left-6 bg-primary text-primary-foreground border-primary">
                  Recommended
                </Badge>
              )}
              <div>
                <h3 className="text-lg font-semibold text-foreground">{p.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tabular-nums">
                    ${price === 0 ? "0" : billing === "monthly" ? price : price.toFixed(2)}
                  </span>
                  <span className="text-sm text-muted-foreground">/mo</span>
                </div>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-muted-foreground">
                      <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7">
                {isCurrent ? (
                  <Button variant="secondary" className="w-full" disabled>
                    Current Plan
                  </Button>
                ) : id === "free" ? (
                  <Button variant="outline" className="w-full" onClick={handlePortal}>
                    Downgrade via Portal
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    variant={p.recommended ? "default" : "outline"}
                    disabled={loadingPlan === id}
                    onClick={() => handleCheckout(id)}
                  >
                    {loadingPlan === id && <Loader2 className="h-4 w-4 animate-spin" />}
                    Switch to {p.name}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
        Subscription status and monthly quotas are verified exclusively server-side via Stripe webhooks.
      </p>
    </div>
  );
}
