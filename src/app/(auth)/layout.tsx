import Link from "next/link";
import { CheckCircle2, ShieldCheck, Sparkles, Target } from "lucide-react";
import { ResumeLensLogo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2 bg-background">
      {/* Left branding panel */}
      <div className="relative hidden lg:flex flex-col justify-between border-r border-border bg-surface p-10 xl:p-14 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-grid-subtle opacity-45 [mask-image:radial-gradient(ellipse_at_bottom_left,black,transparent_70%)]"
        />
        <div className="relative z-10">
          <Link href="/" aria-label="ResumeLens Home">
            <ResumeLensLogo size="lg" />
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            Evidence-first resume feedback
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground leading-tight">
            Clarity, structure, and honest improvements for every role.
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Your resume documents remain private inside your own account. We never fabricate experience, credentials, or metrics.
          </p>

          <ul className="space-y-3 pt-2 text-sm text-foreground">
            {[
              { icon: ShieldCheck, text: "Private document storage protected with Row Level Security" },
              { icon: Target, text: "Transparent 6-category weighted scoring rubric" },
              { icon: CheckCircle2, text: "ATS-friendly templates with clean selectable PDF export" },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <li key={b.text} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-muted-foreground">{b.text}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative z-10 text-xs text-muted-foreground">
          ResumeLens &bull; Your resume, intelligently improved.
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col min-h-screen">
        <div className="flex items-center justify-between px-6 py-4 lg:justify-end">
          <Link href="/" className="lg:hidden">
            <ResumeLensLogo size="sm" />
          </Link>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
