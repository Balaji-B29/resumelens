import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of service template for ResumeLens.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">
        Legal Template
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-foreground mb-4">
        Terms of Service
      </h1>
      <p className="text-sm text-muted-foreground mb-10">
        Effective Date: Template — review and customize with legal counsel before public launch.
      </p>

      <div className="space-y-8 text-sm text-body leading-relaxed">
        <section>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            1. Advisory Nature of Scores
          </h2>
          <p>
            ResumeLens provides AI-assisted feedback, ATS compatibility estimates, job match indicators, and simulated Recruiter View notes solely for informational purposes. Scores are estimates and do not guarantee interviews, hiring outcomes, or compatibility with any specific employer&apos;s recruitment software.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            2. User Content & Accuracy
          </h2>
          <p>
            You retain ownership of your resumes and generated drafts. Before submitting any document to an employer, you are responsible for reviewing AI-generated suggestions for factual accuracy and truthfulness.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            3. Subscriptions & Usage Limits
          </h2>
          <p>
            Paid plans are billed via Stripe on a monthly or yearly cycle and can be managed or canceled through the Stripe Customer Portal. Monthly feature limits apply to help keep service quality reliable.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            4. Acceptable Use
          </h2>
          <p>
            Do not upload unlawful content, malicious files, or another person&apos;s private information without permission.
          </p>
        </section>
      </div>
    </div>
  );
}
