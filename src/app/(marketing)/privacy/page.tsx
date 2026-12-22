import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How ResumeLens handles resume documents, privacy, and data deletion.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">
        Privacy
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-foreground mb-4">
        Privacy Policy
      </h1>
      <p className="text-sm text-muted-foreground mb-10">
        Last updated: December 2026
      </p>

      <div className="space-y-8 text-sm text-body leading-relaxed">
        <section>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            1. Information We Collect
          </h2>
          <p>
            ResumeLens processes only the account details, uploaded resumes (PDF/DOCX or pasted text), job descriptions, cover letters, and interview practice answers that you explicitly submit to use the service.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            2. Document Storage & Access Control
          </h2>
          <p>
            Resume documents are stored in a private storage bucket accessible only to your authenticated account. Database access is isolated per user using PostgreSQL Row Level Security policies.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            3. AI Processing
          </h2>
          <p>
            When you trigger an analysis, job match, rewrite, cover letter, or interview session, extracted text is transmitted server-side to the configured AI provider (Google Gemini or OpenAI). Common sensitive identifiers (such as SSN-like strings and long card numbers) are redacted before transmission. Uploaded resumes are not used by ResumeLens for unrelated purposes.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            4. Data Export & Deletion
          </h2>
          <p>
            You may export your personal data as JSON, delete individual resumes and reports, or permanently delete your account and stored documents directly from Settings → Privacy.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            5. Contact
          </h2>
          <p>
            For privacy questions or deletion assistance, reach out via our{" "}
            <Link href="/contact" className="font-medium text-primary hover:underline">
              Contact page
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
