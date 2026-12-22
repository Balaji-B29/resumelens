import { describe, expect, it } from "vitest";
import { minimizeSensitivePatterns } from "@/lib/ai/provider";
import { PLANS } from "@/constants";
import { mapStripeStatus } from "@/lib/stripe";
import {
  getPasswordStrength,
  getScoreMeta,
  safeJsonParse,
  sanitizeFilename,
} from "@/lib/utils";

describe("utilities & security helpers", () => {
  it("parses JSON wrapped in markdown code fences safely", () => {
    const parsed = safeJsonParse<{ ok: boolean }>(
      'Here is your output:\n```json\n{"ok": true}\n```'
    );
    expect(parsed).toEqual({ ok: true });
    expect(safeJsonParse("not json at all")).toBeNull();
  });

  it("redacts SSN-like and payment-card-like patterns before AI calls", () => {
    const input = "Applicant SSN 123-45-6789 card 4111-2222-3333-4444 role Engineer";
    const cleaned = minimizeSensitivePatterns(input);
    expect(cleaned).not.toContain("123-45-6789");
    expect(cleaned).not.toContain("4111-2222-3333-4444");
    expect(cleaned).toContain("Engineer");
  });

  it("sanitizes filenames cleanly", () => {
    expect(sanitizeFilename("My Resume (Final)!!/2026.pdf")).toBe(
      "My-Resume-Final-2026.pdf"
    );
  });

  it("evaluates score buckets accurately", () => {
    expect(getScoreMeta(95).label).toBe("Excellent");
    expect(getScoreMeta(80).label).toBe("Strong");
    expect(getScoreMeta(65).label).toBe("Fair");
    expect(getScoreMeta(40).label).toBe("Needs Improvement");
    expect(getScoreMeta(null).label).toBe("Pending");
  });

  it("evaluates password strength properly", () => {
    expect(getPasswordStrength("abc").label).toBe("Weak");
    expect(getPasswordStrength("Str0ng!Pass123").score).toBe(100);
  });

  it("maps Stripe subscription statuses consistently", () => {
    expect(mapStripeStatus("active")).toBe("active");
    expect(mapStripeStatus("trialing")).toBe("trialing");
    expect(mapStripeStatus("past_due")).toBe("past_due");
    expect(mapStripeStatus("incomplete_expired")).toBe("canceled");
  });

  it("enforces expected monthly plan limits", () => {
    expect(PLANS.free.limits.analysis).toBe(3);
    expect(PLANS.pro.limits.analysis).toBe(50);
    expect(PLANS.premium.limits.analysis).toBe(150);
    expect(PLANS.free.allowInterviewPrep).toBe(false);
    expect(PLANS.premium.allowInterviewPrep).toBe(true);
  });
});
