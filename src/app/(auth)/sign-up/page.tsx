"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useAppData } from "@/hooks/use-app-data";
import { createClient } from "@/lib/supabase/client";
import { getPasswordStrength, cn } from "@/lib/utils";
import { signUpSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

type SignUpValues = z.infer<typeof signUpSchema>;

export default function SignUpPage() {
  const router = useRouter();
  const { demoMode } = useAppData();
  const [showPassword, setShowPassword] = React.useState(false);
  const [authError, setAuthError] = React.useState<string | null>(null);

  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "" },
  });

  const passwordValue = form.watch("password");
  const strength = getPasswordStrength(passwordValue || "");

  const onSubmit = async (values: SignUpValues) => {
    setAuthError(null);
    if (demoMode) {
      setAuthError(
        "Supabase Auth is not configured in this environment. Explore the app directly in Demo Mode using the button above."
      );
      return;
    }

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: { full_name: values.fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });
      if (error) {
        setAuthError(error.message);
        return;
      }
      if (data.session) {
        toast.success("Account created! Let's personalize your workspace.");
        router.push("/onboarding");
      } else {
        router.push(`/verify-email?email=${encodeURIComponent(values.email)}`);
      }
    } catch {
      setAuthError("Unable to create account right now. Please try again.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Start with 3 free resume analyses per month. No credit card required.
        </p>
      </div>

      {demoMode && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300 space-y-2.5">
          <div className="flex items-start gap-2">
            <FlaskConical className="h-4 w-4 shrink-0 mt-0.5" />
            <p>
              <strong>Demo Mode active:</strong> Configure Supabase env variables for real registration, or explore immediately with sample data.
            </p>
          </div>
          <Button asChild size="sm" variant="outline" className="w-full bg-surface">
            <Link href="/dashboard">Explore Demo Dashboard</Link>
          </Button>
        </div>
      )}

      {authError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
        >
          {authError}
        </div>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="fullName">Full name</Label>
          <Input
            id="fullName"
            placeholder="Alex Morgan"
            autoComplete="name"
            {...form.register("fullName")}
          />
          {form.formState.errors.fullName && (
            <p className="text-xs text-destructive">{form.formState.errors.fullName.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...form.register("email")}
          />
          {form.formState.errors.email && (
            <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className="pr-10"
              {...form.register("password")}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {passwordValue && (
            <div className="space-y-1 pt-0.5">
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={cn("h-full transition-all duration-300 rounded-full", strength.color)}
                  style={{ width: `${strength.score}%` }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Strength: <span className="font-medium text-foreground">{strength.label}</span>
              </p>
            </div>
          )}
          {form.formState.errors.password && (
            <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            {...form.register("confirmPassword")}
          />
          {form.formState.errors.confirmPassword && (
            <p className="text-xs text-destructive">
              {form.formState.errors.confirmPassword.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          className="w-full h-10"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Create Free Account
        </Button>
      </form>

      <p className="text-center text-xs text-muted-foreground leading-relaxed">
        By creating an account, you agree to our{" "}
        <Link href="/terms" className="underline hover:text-foreground">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline hover:text-foreground">
          Privacy Policy
        </Link>
        .
      </p>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
