"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

function VerifyEmailInner() {
  const params = useSearchParams();
  const email = params.get("email");

  return (
    <div className="space-y-5 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary">
        <MailCheck className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        Verify your email
      </h1>
      <p className="text-sm text-muted-foreground leading-relaxed">
        We&apos;ve sent a verification link{email ? ` to ${email}` : ""}. Click the link in your inbox to activate your ResumeLens account and finish onboarding.
      </p>
      <div className="pt-2 flex flex-col gap-2">
        <Button asChild>
          <Link href="/sign-in">Return to Sign In</Link>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <React.Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted" />}>
      <VerifyEmailInner />
    </React.Suspense>
  );
}
