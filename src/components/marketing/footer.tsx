import Link from "next/link";
import { ResumeLensLogo } from "@/components/shared/logo";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <ResumeLensLogo size="sm" className="mb-3" />
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
              Your resume, intelligently improved. Thoughtful AI guidance grounded strictly in your real experience.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">
              Product
            </h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link href="/dashboard" className="hover:text-foreground transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/analyze" className="hover:text-foreground transition-colors">
                  Analyze Resume
                </Link>
              </li>
              <li>
                <Link href="/reports/demo-analysis-latest" className="hover:text-foreground transition-colors">
                  Sample Report
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-foreground transition-colors">
                  Pricing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">
              Features
            </h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link href="/job-matcher" className="hover:text-foreground transition-colors">
                  Job Description Matcher
                </Link>
              </li>
              <li>
                <Link href="/writer" className="hover:text-foreground transition-colors">
                  AI Resume Writer
                </Link>
              </li>
              <li>
                <Link href="/cover-letters" className="hover:text-foreground transition-colors">
                  Cover Letter Generator
                </Link>
              </li>
              <li>
                <Link href="/interview" className="hover:text-foreground transition-colors">
                  Interview Prep
                </Link>
              </li>
              <li>
                <Link href="/recruiter-view" className="hover:text-foreground transition-colors">
                  Recruiter View
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">
              Legal & Support
            </h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link href="/privacy" className="hover:text-foreground transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-foreground transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-foreground transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-foreground transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/20 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} ResumeLens. All rights reserved. ATS scores and match percentages are estimates, not hiring guarantees.
          </p>
        </div>
      </div>
    </footer>
  );
}
