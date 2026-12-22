import { describe, expect, it } from "vitest";
import {
  analyzeResumeLocally,
  evaluateAnswerLocally,
  generateCoverLetterLocally,
  generateInterviewQuestionsLocally,
  matchJobLocally,
  rewriteTextLocally,
} from "@/lib/scoring/local-analyzer";

const SAMPLE_RESUME = `Priya Sharma
priya.sharma@example.com | +1 555-987-6543 | linkedin.com/in/priyasharma

Professional Summary
Full-stack developer with 4 years of experience building web applications with Python, React, PostgreSQL, and Docker.

Work Experience
Software Engineer - Orbit Labs | 2022 - Present
- Built REST APIs using Python and FastAPI serving 50,000+ monthly users.
- Worked on React frontend dashboards and reduced page load bottlenecks.
- Deployed containerized services with Docker and GitHub Actions CI/CD.

Education
B.S. in Computer Science - State University | 2018 - 2022

Technical Skills
Python, FastAPI, React, TypeScript, PostgreSQL, Docker, Git, CI/CD, AWS`;

const SAMPLE_JD = `Full-Stack Software Engineer
Requirements:
- 3+ years of experience with Python, React, and TypeScript.
- Experience with PostgreSQL, Docker, and Kubernetes.
- Familiarity with AWS and CI/CD pipelines.
- Strong collaboration skills.`;

describe("local-analyzer engine", () => {
  it("analyzes real resume text and computes weighted scores from actual signals", () => {
    const result = analyzeResumeLocally({
      resumeText: SAMPLE_RESUME,
      targetRole: "Full-Stack Software Engineer",
      jobDescription: SAMPLE_JD,
    });

    expect(result.overallScore).toBeGreaterThanOrEqual(60);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(result.providerMeta?.provider).toBe("local-engine");
    expect(result.keywords.matched.map((k) => k.term)).toContain("Python");
    expect(result.keywords.matched.map((k) => k.term)).toContain("React");
    expect(result.keywords.missing.map((k) => k.term)).toContain("Kubernetes");
    // Should detect the passive "Worked on" bullet verbatim
    expect(result.beforeAfter.some((b) => b.original.includes("Worked on React"))).toBe(true);
    expect(result.jobMatch).not.toBeNull();
    expect(result.jobMatch?.comparison.length).toBeGreaterThan(0);
  });

  it("flags missing contact info and brief resumes honestly", () => {
    const short = analyzeResumeLocally({
      resumeText: "Just a short summary without email, phone, or standard sections. I am a hard worker.",
    });
    expect(short.scores.ats).toBeLessThan(60);
    expect(short.issues.some((i) => i.title.includes("Missing contact"))).toBe(true);
    expect(short.issues.some((i) => i.title.toLowerCase().includes("buzzword"))).toBe(true);
  });

  it("matches jobs with requirement evidence rows", () => {
    const match = matchJobLocally({
      resumeText: SAMPLE_RESUME,
      jobTitle: "Backend Engineer",
      jobDescription: SAMPLE_JD,
    });
    expect(match.overallMatchScore).toBeGreaterThan(50);
    expect(match.missingRequirements.some((r) => r.includes("Kubernetes"))).toBe(true);
  });

  it("rewrites passive bullets without inventing metrics", () => {
    const rw = rewriteTextLocally({
      text: "Worked on migrating the dashboard",
      action: "action_verbs",
    });
    expect(rw.rewritten.toLowerCase()).not.toContain("worked on");
    expect(rw.rewritten).not.toMatch(/\d+%/);
  });

  it("generates cover letter, interview questions, and answer feedback from resume", () => {
    const cl = generateCoverLetterLocally({
      resumeText: SAMPLE_RESUME,
      companyName: "NovaTech",
      jobTitle: "Full-Stack Engineer",
      tone: "professional",
    });
    expect(cl.content).toContain("NovaTech");
    expect(cl.content).toContain("Priya Sharma");

    const qs = generateInterviewQuestionsLocally({
      resumeText: SAMPLE_RESUME,
      jobTitle: "Full-Stack Engineer",
    });
    expect(qs.length).toBeGreaterThanOrEqual(4);

    const fb = evaluateAnswerLocally({
      answer: "When I worked at Orbit Labs during our API project, I built caching and tested endpoints, which reduced latency and completed our milestone on schedule.",
    });
    expect(fb.clarityScore).toBeGreaterThan(60);
    expect(fb.relevanceScore).toBeGreaterThan(60);
  });
});
