import { calculateWeightedScore } from "@/lib/scoring";
import type {
  AnalysisRecord,
  CoverLetterRecord,
  InterviewSessionRecord,
  JobMatchRecord,
  NotificationRecord,
  Profile,
  ResumeRecord,
  StructuredResume,
} from "@/types";

export const SAMPLE_STRUCTURED_RESUME: StructuredResume = {
  contact: {
    fullName: "Alex Morgan",
    headline: "Senior Frontend Engineer",
    email: "alex.morgan@example.com",
    phone: "(555) 234-5678",
    location: "Austin, TX (Remote)",
    website: "alexmorgan.dev",
    linkedin: "linkedin.com/in/alex-morgan-sample",
    github: "github.com/alexmorgan-sample",
  },
  summary:
    "Frontend engineer with 6 years of experience designing and shipping accessible, high-throughput TypeScript and React web applications for B2B SaaS products. Partnered closely with product, design, and backend teams to build design systems, streamline checkout flows, and improve page load reliability.",
  experience: [
    {
      id: "exp_1",
      role: "Senior Frontend Engineer",
      company: "Northstar Cloud",
      location: "Austin, TX",
      startDate: "2022",
      endDate: "Present",
      current: true,
      bullets: [
        "Led the migration of the customer billing portal from legacy SPA bundles to Next.js App Router with TypeScript strict mode.",
        "Architected a shared accessible React component library adopted across four product squads.",
        "Implemented automated Playwright visual regression checks and Vitest unit coverage for critical checkout paths.",
        "Collaborated with backend engineers to introduce optimistic updates and structured error recovery for API mutations.",
      ],
    },
    {
      id: "exp_2",
      role: "Frontend Developer",
      company: "Harbor Analytics",
      location: "Denver, CO",
      startDate: "2019",
      endDate: "2022",
      current: false,
      bullets: [
        "Built interactive analytics dashboards using React, Recharts, and REST APIs for operations teams.",
        "Worked on frontend performance profiling, reducing redundant re-renders in large data tables.",
        "Documented UI patterns and onboarding guides used by new frontend hires.",
      ],
    },
  ],
  education: [
    {
      id: "edu_1",
      degree: "B.S. in Computer Science",
      institution: "University of Colorado Boulder",
      location: "Boulder, CO",
      startDate: "2015",
      endDate: "2019",
      details: "Relevant coursework: Human-Computer Interaction, Data Structures, Web Systems.",
    },
  ],
  skills: [
    "TypeScript",
    "React",
    "Next.js",
    "Tailwind CSS",
    "HTML/CSS",
    "Accessibility (WCAG)",
    "Recharts",
    "Vitest",
    "Playwright",
    "REST APIs",
    "Git",
    "Figma",
  ],
  projects: [
    {
      id: "proj_1",
      name: "PaletteCheck",
      role: "Creator",
      link: "github.com/alexmorgan-sample/palettecheck",
      technologies: "TypeScript, React, Tailwind CSS",
      bullets: [
        "Open-source contrast auditing helper allowing designers to check WCAG AA/AAA ratios directly in the browser.",
      ],
    },
  ],
  certifications: [
    {
      id: "cert_1",
      name: "Web Accessibility Specialist (WAS) — Candidate",
      issuer: "IAAP",
      date: "2024",
    },
  ],
  languages: ["English (Native)", "Spanish (Conversational)"],
  customSections: [],
  sectionOrder: [
    "summary",
    "experience",
    "projects",
    "skills",
    "education",
    "certifications",
    "languages",
    "custom",
  ],
  style: {
    font: "inter",
    fontSize: 10,
    accentColor: "#4F46E5",
    sectionSpacing: "normal",
    pageMargin: "normal",
  },
};

export const SAMPLE_RESUME_TEXT = `Alex Morgan
Senior Frontend Engineer
alex.morgan@example.com | (555) 234-5678 | Austin, TX (Remote) | alexmorgan.dev | linkedin.com/in/alex-morgan-sample

PROFESSIONAL SUMMARY
Frontend engineer with 6 years of experience designing and shipping accessible, high-throughput TypeScript and React web applications for B2B SaaS products. Partnered closely with product, design, and backend teams to build design systems, streamline checkout flows, and improve page load reliability.

WORK EXPERIENCE
Senior Frontend Engineer — Northstar Cloud | Austin, TX | 2022 - Present
- Led the migration of the customer billing portal from legacy SPA bundles to Next.js App Router with TypeScript strict mode.
- Architected a shared accessible React component library adopted across four product squads.
- Implemented automated Playwright visual regression checks and Vitest unit coverage for critical checkout paths.
- Collaborated with backend engineers to introduce optimistic updates and structured error recovery for API mutations.

Frontend Developer — Harbor Analytics | Denver, CO | 2019 - 2022
- Built interactive analytics dashboards using React, Recharts, and REST APIs for operations teams.
- Worked on frontend performance profiling, reducing redundant re-renders in large data tables.
- Documented UI patterns and onboarding guides used by new frontend hires.

PROJECTS
PaletteCheck — Creator | TypeScript, React, Tailwind CSS
- Open-source contrast auditing helper allowing designers to check WCAG AA/AAA ratios directly in the browser.

TECHNICAL SKILLS
TypeScript, React, Next.js, Tailwind CSS, HTML/CSS, Accessibility (WCAG), Recharts, Vitest, Playwright, REST APIs, Git, Figma

EDUCATION
B.S. in Computer Science — University of Colorado Boulder | 2015 - 2019
Relevant coursework: Human-Computer Interaction, Data Structures, Web Systems.`;

export const SAMPLE_JOB_DESCRIPTION = `Senior Product Frontend Engineer — Linearis Systems (Sample Role)

We are seeking a Senior Product Frontend Engineer to help craft fast, accessible, and resilient customer workflows.

Responsibilities:
- Own end-to-end frontend features in React, Next.js, and TypeScript.
- Maintain and evolve a cohesive design system with WCAG AA accessibility standards.
- Collaborate with product managers and designers on rapid prototyping and customer feedback loops.
- Optimize Core Web Vitals, bundle sizes, and client-side state management.
- Write maintainable automated tests with Vitest, React Testing Library, and Playwright.

Qualifications:
- 5+ years building production web applications with React and TypeScript.
- Experience with Next.js App Router and Tailwind CSS.
- Strong command of REST or GraphQL APIs and error handling patterns.
- Familiarity with CI/CD pipelines and observability tooling (e.g., Sentry, OpenTelemetry).`;

export const SAMPLE_PROFILE: Profile = {
  id: "demo-user-001",
  full_name: "Alex Morgan",
  email: "alex.morgan@example.com",
  avatar_url: null,
  target_role: "Senior Frontend Engineer",
  experience_level: "senior",
  industry: "B2B SaaS",
  onboarding_completed: true,
  preferences: {
    theme: "system",
    email_analysis_complete: true,
    email_product_updates: false,
    email_subscription_reminders: true,
    retention_days: 365,
  },
  created_at: "2026-10-15T10:00:00.000Z",
  updated_at: "2026-12-20T09:00:00.000Z",
};

export const SAMPLE_RESUMES: ResumeRecord[] = [
  {
    id: "demo-resume-1",
    user_id: "demo-user-001",
    title: "Alex Morgan — Senior Frontend (Sample)",
    file_path: null,
    file_type: "pdf",
    file_size: 184320,
    extracted_text: SAMPLE_RESUME_TEXT,
    structured_content: SAMPLE_STRUCTURED_RESUME,
    template: "professional",
    created_at: "2026-11-02T14:20:00.000Z",
    updated_at: "2026-12-18T11:30:00.000Z",
    latest_score: 84,
    version_number: 3,
  },
  {
    id: "demo-resume-2",
    user_id: "demo-user-001",
    title: "Alex Morgan — Design Systems Lead (Sample)",
    file_path: null,
    file_type: "docx",
    file_size: 98400,
    extracted_text: SAMPLE_RESUME_TEXT,
    structured_content: {
      ...SAMPLE_STRUCTURED_RESUME,
      contact: {
        ...SAMPLE_STRUCTURED_RESUME.contact,
        headline: "Staff Frontend & Design Systems Engineer",
      },
    },
    template: "modern",
    created_at: "2026-11-22T09:15:00.000Z",
    updated_at: "2026-12-10T16:45:00.000Z",
    latest_score: 79,
    version_number: 2,
  },
];

const scoresLatest = {
  ats: 88,
  content: 82,
  formatting: 90,
  grammar: 92,
  impact: 70,
  keywords: 80,
};
const weightedLatest = calculateWeightedScore(scoresLatest);

export const SAMPLE_ANALYSES: AnalysisRecord[] = [
  {
    id: "demo-analysis-latest",
    user_id: "demo-user-001",
    resume_id: "demo-resume-1",
    resume_version_id: null,
    resume_title: "Alex Morgan — Senior Frontend (Sample)",
    target_role: "Senior Product Frontend Engineer",
    company_name: "Linearis Systems",
    job_description: SAMPLE_JOB_DESCRIPTION,
    overall_score: weightedLatest.overallScore,
    ats_score: scoresLatest.ats,
    content_score: scoresLatest.content,
    formatting_score: scoresLatest.formatting,
    grammar_score: scoresLatest.grammar,
    impact_score: scoresLatest.impact,
    keyword_score: scoresLatest.keywords,
    job_match_score: 78,
    status: "completed",
    created_at: "2026-12-18T11:35:00.000Z",
    analysis_result: {
      summary:
        "Clear, well-structured frontend engineering resume with strong alignment to React, TypeScript, Next.js App Router, and accessibility standards. The main opportunity to elevate the document is clarifying the concrete outcomes and scope of each project (without exaggerating) and addressing missing observability and CI/CD keywords from the target job description.",
      scores: scoresLatest,
      weightsUsed: weightedLatest.weightsUsed,
      overallScore: weightedLatest.overallScore,
      scoreExplanations: {
        ats: "Standard headings, clean single-column hierarchy, and clear role dates make parsing straightforward in common ATS tools. This is an estimate, not a guarantee.",
        content: "Work history describes relevant responsibilities well, though several bullets focus on tasks rather than scope or observed outcomes.",
        formatting: "Consistent spacing, readable bullet structure, and clear reverse-chronological ordering.",
        grammar: "Consistent past tense for previous roles and crisp, professional language throughout.",
        impact: "Few bullets explain team scale, user reach, or observable technical improvements. Adding truthful context you already know would strengthen this area.",
        keywords: "Strong match on core frontend stack; CI/CD, GraphQL, Core Web Vitals, and observability tools are not evidenced.",
      },
      strengths: [
        "Clear progression from Frontend Developer at Harbor Analytics to Senior Frontend Engineer at Northstar Cloud.",
        "Direct evidence of Next.js App Router migration, TypeScript strict mode, and shared accessible component architecture.",
        "Testing stack (Vitest and Playwright) is explicitly supported inside the experience bullets rather than only listed in skills.",
        "Includes a concise, relevant open-source accessibility project (PaletteCheck) aligned with WCAG goals.",
      ],
      weaknesses: [
        "Experience bullets emphasize duties completed rather than verifiable scope or operational outcome.",
        "Summary mentions 'high-throughput' and 'streamline checkout flows' without specifying what kind of throughput or flow improvements.",
        "Missing evidence for CI/CD workflows, Core Web Vitals monitoring, and error observability tools listed in the sample role.",
      ],
      issues: [
        {
          id: "iss_1",
          title: "Strengthen outcome clarity in Harbor Analytics bullet",
          severity: "high",
          section: "Work Experience",
          description:
            "The phrase 'Worked on frontend performance profiling' is passive and vague. Name the specific action taken without inventing metrics.",
          originalText:
            "Worked on frontend performance profiling, reducing redundant re-renders in large data tables.",
          suggestedText:
            "Profiled frontend performance to reduce redundant re-renders in large data tables.",
          reason:
            "Opens with a direct action verb while claiming only what the original statement says.",
          resolved: false,
        },
        {
          id: "iss_2",
          title: "Missing target role terminology: Core Web Vitals & CI/CD",
          severity: "medium",
          section: "Technical Skills",
          description:
            "The sample job description mentions Core Web Vitals optimization, CI/CD pipelines, and observability tools. Only add these if you have genuine hands-on experience with them.",
          originalText:
            "TypeScript, React, Next.js, Tailwind CSS, HTML/CSS, Accessibility (WCAG), Recharts, Vitest, Playwright, REST APIs, Git, Figma",
          suggestedText:
            "Keep current accurate skills; consider documenting any genuine CI/CD, Core Web Vitals, or monitoring workflows directly within your Northstar Cloud bullets.",
          reason:
            "Avoids keyword stuffing while helping reviewers spot relevant experience faster.",
          resolved: false,
        },
        {
          id: "iss_3",
          title: "Clarify certification status",
          severity: "minor",
          section: "Certifications",
          description:
            "Listing 'Candidate' is honest, though adding the expected completion date makes the timeline clearer.",
          originalText: "Web Accessibility Specialist (WAS) — Candidate",
          suggestedText: "Web Accessibility Specialist (WAS) — In Progress (2024)",
          reason: "Prevents confusion with an already-issued credential while preserving transparency.",
          resolved: false,
        },
        {
          id: "iss_4",
          title: "Ground vague qualifier in summary",
          severity: "critical",
          section: "Professional Summary",
          description:
            "'High-throughput' can read as generic buzzword phrasing if no supporting context appears in your work experience.",
          originalText:
            "designing and shipping accessible, high-throughput TypeScript and React web applications for B2B SaaS products.",
          suggestedText:
            "designing and shipping accessible TypeScript and React web applications for B2B SaaS products.",
          reason:
            "Removes an unsupported qualifier without adding claims not in the original line.",
          resolved: false,
        },
      ],
      keywords: {
        matched: [
          { term: "React", category: "frameworks", evidence: "Used across both roles" },
          { term: "Next.js", category: "frameworks", evidence: "App Router migration" },
          { term: "TypeScript", category: "technical", evidence: "Strict mode migration" },
          { term: "Tailwind CSS", category: "tools", evidence: "Listed in skills & project" },
          { term: "WCAG Accessibility", category: "industry", evidence: "Component library & PaletteCheck" },
          { term: "Vitest", category: "tools", evidence: "Checkout unit coverage" },
          { term: "Playwright", category: "tools", evidence: "Visual regression checks" },
          { term: "REST APIs", category: "technical", evidence: "Analytics dashboards" },
        ],
        partial: [
          { term: "Performance Optimization", category: "industry", evidence: "Profiling mentioned; Core Web Vitals absent" },
          { term: "State Management", category: "technical", evidence: "Optimistic updates mentioned" },
          { term: "Design Systems", category: "industry", evidence: "Shared component library across 4 squads" },
        ],
        missing: [
          { term: "Core Web Vitals", category: "industry" },
          { term: "GraphQL", category: "technical" },
          { term: "CI/CD Pipelines", category: "tools" },
          { term: "Sentry / OpenTelemetry", category: "tools" },
          { term: "React Testing Library", category: "frameworks" },
        ],
      },
      sectionAnalysis: [
        {
          name: "Contact Information",
          status: "strong",
          score: 94,
          strengths: ["Includes email, phone, location, personal site, and LinkedIn."],
          problems: [],
          suggestions: ["Consider adding a direct GitHub link to showcase PaletteCheck."],
        },
        {
          name: "Professional Summary",
          status: "good",
          score: 78,
          strengths: ["Concise 2-sentence format clearly stating experience level and stack."],
          problems: ["Includes 'high-throughput' without supporting evidence below."],
          suggestions: ["Reference billing and analytics workflows specifically."],
        },
        {
          name: "Work Experience",
          status: "good",
          score: 81,
          strengths: ["Clear role dates, consistent action verbs, and concrete technical scope."],
          problems: ["Bullets rarely describe outcome or team impact."],
          suggestions: ["Add verifiable context on scale, adoption, or reliability where accurate."],
        },
        {
          name: "Technical Skills",
          status: "strong",
          score: 86,
          strengths: ["Clean grouping aligned with experience bullets."],
          problems: ["Unorganized flat list makes rapid scanning slightly slower."],
          suggestions: ["Group into Languages/Frameworks, Testing, and Design/Tooling."],
        },
        {
          name: "Projects",
          status: "strong",
          score: 85,
          strengths: ["PaletteCheck directly reinforces accessibility expertise."],
          problems: [],
          suggestions: ["Link directly to the live tool or repository if publicly accessible."],
        },
        {
          name: "Education",
          status: "strong",
          score: 90,
          strengths: ["Complete degree, institution, dates, and relevant coursework."],
          problems: [],
          suggestions: [],
        },
      ],
      jobMatch: {
        overallMatchScore: 78,
        skillsMatch: 82,
        experienceAlignment: 85,
        educationAlignment: 90,
        keywordCoverage: 64,
        matchingQualifications: [
          "6 years of frontend engineering experience with React and TypeScript (exceeds 5+ years requirement).",
          "Hands-on Next.js App Router and Tailwind CSS usage.",
          "Demonstrated WCAG accessibility focus through a shared component library and PaletteCheck.",
          "Automated testing experience using Vitest and Playwright.",
        ],
        missingRequirements: [
          "Observability tooling (Sentry, OpenTelemetry) is not mentioned.",
          "CI/CD pipeline configuration or maintenance is not evidenced.",
          "Core Web Vitals measurement is not explicitly referenced.",
          "React Testing Library and GraphQL are absent.",
        ],
        transferableSkills: [
          "Frontend performance profiling translates directly to Core Web Vitals optimization.",
          "Cross-squad design system documentation demonstrates strong product collaboration.",
        ],
        recommendations: [
          "Highlight any genuine Core Web Vitals or bundle-size profiling work done during the Next.js migration.",
          "If you have used CI/CD workflows (e.g., GitHub Actions) to run Playwright and Vitest, state that explicitly.",
          "Do not add GraphQL or Sentry unless you have practical experience using them.",
        ],
        comparison: [
          {
            requirement: "5+ years with React & TypeScript",
            resumeEvidence: "6 years across Northstar Cloud (2022–Present) and Harbor Analytics (2019–2022).",
            status: "matched",
            recommendation: "Clearly evidenced.",
          },
          {
            requirement: "Next.js App Router & Tailwind CSS",
            resumeEvidence: "Led billing portal migration to Next.js App Router; Tailwind CSS in skills & project.",
            status: "matched",
            recommendation: "Clearly evidenced.",
          },
          {
            requirement: "WCAG AA Design System ownership",
            resumeEvidence: "Architected shared accessible React component library adopted across four squads.",
            status: "matched",
            recommendation: "Mention WCAG AA specifically if that was the standard followed.",
          },
          {
            requirement: "Core Web Vitals & bundle optimization",
            resumeEvidence: "Worked on frontend performance profiling for large data tables.",
            status: "partial",
            recommendation: "Clarify which specific browser metrics or bundle behaviors were evaluated.",
          },
          {
            requirement: "CI/CD & observability (Sentry/OpenTelemetry)",
            resumeEvidence: "No mention in resume.",
            status: "not_evidenced",
            recommendation: "Only add if you actually configured or worked with these tools.",
          },
        ],
      },
      recommendations: [
        "Replace generic summary wording ('high-throughput') with specific B2B billing and analytics context.",
        "Rewrite passive verbs like 'Worked on' into concrete action statements without inventing numbers.",
        "Group Technical Skills into clear sub-categories to improve rapid scannability.",
        "If truthful, note how automated Vitest and Playwright checks run in your CI/CD workflow.",
      ],
      beforeAfter: [
        {
          id: "ba_1",
          section: "Professional Summary",
          label: "Specificity & Credibility",
          original:
            "Frontend engineer with 6 years of experience designing and shipping accessible, high-throughput TypeScript and React web applications for B2B SaaS products.",
          improved:
            "Frontend engineer with 6 years of experience designing and shipping accessible TypeScript and React web applications for B2B SaaS products.",
          reason:
            "Removes the unsubstantiated 'high-throughput' qualifier without introducing new claims.",
          status: "pending",
        },
        {
          id: "ba_2",
          section: "Work Experience — Harbor Analytics",
          label: "Stronger Action Verb",
          original:
            "Worked on frontend performance profiling, reducing redundant re-renders in large data tables.",
          improved:
            "Profiled frontend performance to reduce redundant re-renders in large data tables.",
          reason:
            "Replaces weak 'Worked on' phrasing with a direct action verb while keeping every claim strictly faithful to the original line.",
          status: "pending",
        },
      ],
      recruiterReview: {
        firstImpressionSummary:
          "AI Simulation: The top third immediately establishes seniority, core stack (React, TypeScript, Next.js), and accessibility focus. Dense ungrouped skills and limited outcome framing slightly slow down rapid scanning of business impact.",
        noticeableStrengths: [
          "Job titles and company progression sit cleanly on the left with consistent dates on the right.",
          "Accessibility focus is consistently reinforced across summary, work history, and side project.",
          "Automated testing tools (Vitest, Playwright) are visible inside real project bullets.",
        ],
        hardToFindInfo: [
          "Exact scope of the four product squads (team size or user base) is unspecified.",
          "No explicit reference to CI/CD or production monitoring habits.",
          "Technical skills are a single inline list rather than scannable groups.",
        ],
        areasOfConcern: [
          "Harbor Analytics bullet opens weakly with 'Worked on'.",
          "Summary includes 'high-throughput' without supporting evidence below.",
        ],
        prominentSkills: [
          "TypeScript",
          "React",
          "Next.js App Router",
          "Accessibility (WCAG)",
          "Playwright",
          "Vitest",
        ],
        careerProgressionClarity:
          "Clear upward trajectory from Frontend Developer (3 yrs) to Senior Frontend Engineer (current).",
        readabilityAssessment:
          "Well-paced white space and crisp bullet length (1–2 lines each). Grouping skills would further reduce scan friction.",
        visualHierarchyRecommendations: [
          "Separate Technical Skills into Core, Testing, and Tooling lines.",
          "Keep role titles bold and right-align dates consistently.",
        ],
        suggestedImprovements: [
          "Clarify concrete scope (teams supported, workflows modernized) where factually accurate.",
          "Move WCAG AA specifics closer to the component library bullet.",
        ],
        highlights: [
          {
            quote: "Architected a shared accessible React component library adopted across four product squads.",
            section: "Work Experience",
            type: "strength",
            note: "Immediately signals cross-team technical scope.",
          },
          {
            quote: "high-throughput TypeScript and React web applications",
            section: "Professional Summary",
            type: "concern",
            note: "Reads generic without supporting context in bullets.",
          },
          {
            quote: "Worked on frontend performance profiling",
            section: "Work Experience",
            type: "concern",
            note: "Passive opener lowers perceived ownership.",
          },
          {
            quote: "CI/CD & Observability",
            section: "Technical Skills",
            type: "hard_to_find",
            note: "Expected for many senior roles but absent here.",
          },
        ],
      },
      providerMeta: {
        provider: "demo",
        model: "fictional-sample-dataset",
        analyzedAt: "2026-12-18T11:35:00.000Z",
      },
    },
  },
  {
    id: "demo-analysis-prev-1",
    user_id: "demo-user-001",
    resume_id: "demo-resume-1",
    resume_version_id: null,
    resume_title: "Alex Morgan — Senior Frontend (Sample)",
    target_role: "Senior Frontend Engineer",
    company_name: "Meridian Labs",
    job_description: null,
    overall_score: 77,
    ats_score: 82,
    content_score: 75,
    formatting_score: 84,
    grammar_score: 88,
    impact_score: 64,
    keyword_score: 72,
    job_match_score: 70,
    status: "completed",
    created_at: "2026-12-03T09:10:00.000Z",
    analysis_result: {
      summary:
        "Earlier draft showing solid foundational frontend experience with opportunities to tighten summary wording, improve formatting hierarchy, and better align keywords.",
      scores: { ats: 82, content: 75, formatting: 84, grammar: 88, impact: 64, keywords: 72 },
      weightsUsed: weightedLatest.weightsUsed,
      overallScore: 77,
      scoreExplanations: {},
      strengths: ["Consistent chronological structure", "Clear core React & TypeScript history"],
      weaknesses: ["Summary needed sharper role framing", "Missing automated testing details"],
      issues: [
        {
          id: "old_iss_1",
          title: "Testing tools missing from experience bullets",
          severity: "high",
          section: "Work Experience",
          description: "Vitest and Playwright appeared only in Skills, not in role descriptions.",
          originalText: "",
          suggestedText: "Describe where you applied Vitest and Playwright in production.",
          reason: "Contextualized skills carry more weight during review.",
          resolved: true,
        },
      ],
      keywords: {
        matched: [{ term: "React", category: "frameworks" }, { term: "TypeScript", category: "technical" }],
        partial: [{ term: "Accessibility", category: "industry" }],
        missing: [{ term: "Playwright", category: "tools" }, { term: "Design Systems", category: "industry" }],
      },
      sectionAnalysis: [],
      jobMatch: null,
      recommendations: ["Integrate testing stack inside work experience bullets."],
      beforeAfter: [],
      recruiterReview: null,
    },
  },
  {
    id: "demo-analysis-prev-2",
    user_id: "demo-user-001",
    resume_id: "demo-resume-2",
    resume_version_id: null,
    resume_title: "Alex Morgan — Design Systems Lead (Sample)",
    target_role: "Design Systems Engineer",
    company_name: "Canopy UI",
    job_description: null,
    overall_score: 71,
    ats_score: 76,
    content_score: 70,
    formatting_score: 78,
    grammar_score: 85,
    impact_score: 58,
    keyword_score: 62,
    job_match_score: 65,
    status: "completed",
    created_at: "2026-11-18T16:40:00.000Z",
    analysis_result: {
      summary:
        "Initial baseline draft before refining accessibility achievements and component library adoption scope.",
      scores: { ats: 76, content: 70, formatting: 78, grammar: 85, impact: 58, keywords: 62 },
      weightsUsed: weightedLatest.weightsUsed,
      overallScore: 71,
      scoreExplanations: {},
      strengths: ["Clear contact information and education section"],
      weaknesses: ["Impact descriptions are sparse", "Missing relevant design system terminology"],
      issues: [],
      keywords: { matched: [{ term: "React", category: "frameworks" }], partial: [], missing: [] },
      sectionAnalysis: [],
      jobMatch: null,
      recommendations: ["Add clear evidence of design system collaboration."],
      beforeAfter: [],
      recruiterReview: null,
    },
  },
];

export const SAMPLE_JOB_MATCHES: JobMatchRecord[] = [
  {
    id: "demo-match-1",
    user_id: "demo-user-001",
    resume_id: "demo-resume-1",
    resume_title: "Alex Morgan — Senior Frontend (Sample)",
    job_title: "Senior Product Frontend Engineer",
    company_name: "Linearis Systems",
    job_description: SAMPLE_JOB_DESCRIPTION,
    match_score: 78,
    matching_skills: ["React", "TypeScript", "Next.js App Router", "Tailwind CSS", "WCAG", "Vitest", "Playwright"],
    missing_skills: ["Core Web Vitals", "GraphQL", "CI/CD Pipelines", "Sentry / OpenTelemetry"],
    recommendations: SAMPLE_ANALYSES[0].analysis_result.jobMatch!,
    created_at: "2026-12-18T11:36:00.000Z",
  },
];

export const SAMPLE_COVER_LETTERS: CoverLetterRecord[] = [
  {
    id: "demo-cl-1",
    user_id: "demo-user-001",
    resume_id: "demo-resume-1",
    company_name: "Linearis Systems",
    job_title: "Senior Product Frontend Engineer",
    tone: "professional",
    content: `Dear Hiring Team,

I am writing to express my interest in the Senior Product Frontend Engineer role at Linearis Systems. Over the past six years, I have focused on building accessible, dependable TypeScript and React interfaces for B2B SaaS products, and your emphasis on cohesive design systems and resilient customer workflows closely matches the work I enjoy most.

In my current role as a Senior Frontend Engineer at Northstar Cloud, I led the migration of our customer billing portal from a legacy SPA to Next.js App Router with TypeScript strict mode. Alongside that transition, I architected a shared accessible React component library adopted across four product squads and introduced automated Playwright visual regression and Vitest unit coverage for critical checkout paths. Earlier at Harbor Analytics, I built interactive dashboards with React and Recharts and profiled rendering performance across large data tables.

Outside of day-to-day product engineering, I maintain PaletteCheck, a lightweight open-source browser tool for auditing WCAG AA/AAA color contrast ratios. I would welcome the opportunity to bring this blend of systems thinking, testing discipline, and accessibility care to Linearis Systems.

Thank you for your time and consideration.

Best regards,
Alex Morgan`,
    created_at: "2026-12-19T14:00:00.000Z",
    updated_at: "2026-12-19T14:00:00.000Z",
  },
];

export const SAMPLE_INTERVIEW_SESSIONS: InterviewSessionRecord[] = [
  {
    id: "demo-int-1",
    user_id: "demo-user-001",
    resume_id: "demo-resume-1",
    job_title: "Senior Product Frontend Engineer",
    difficulty: "medium",
    questions: [
      {
        id: "q1",
        category: "resume_based",
        question:
          "You led migrating Northstar Cloud's billing portal to Next.js App Router. How did you sequence the migration to keep the live portal safe?",
        whyAsked: "Assesses risk management, incremental delivery, and real ownership of a complex migration.",
        answerStructure: "Context → Incremental strategy → Testing safeguards (Vitest/Playwright) → Lessons learned",
        resumeEvidence: "Led billing portal migration to Next.js App Router; added Playwright and Vitest coverage.",
        tips: [
          "Explain how you kept parity with the legacy SPA during rollout.",
          "Describe one unexpected edge case with Server vs. Client Components.",
        ],
        exampleAnswer:
          "Start by explaining the billing portal scope, how you established Playwright regression baselines before moving routes, and how strict TypeScript helped catch API contract mismatches early.",
      },
      {
        id: "q2",
        category: "technical",
        question:
          "How do you design an accessible shared React component library so product squads adopt it consistently?",
        whyAsked: "Tests practical design-system governance and WCAG fundamentals.",
        answerStructure: "API ergonomics → Keyboard/ARIA defaults → Documentation → Cross-team adoption",
        resumeEvidence: "Architected a shared accessible React component library adopted across four product squads.",
        tips: [
          "Discuss keyboard focus management and contrast tokens.",
          "Explain how you gathered feedback from other squads without blocking releases.",
        ],
        exampleAnswer:
          "Outline building accessible primitives with sensible defaults, documenting usage clearly in Storybook/docs, and pairing with squads to address gaps directly.",
      },
      {
        id: "q3",
        category: "behavioral",
        question:
          "Tell me about a time you partnered with backend engineers to improve reliability around slow or failing API calls.",
        whyAsked: "Evaluates cross-functional communication and resilience patterns.",
        answerStructure: "STAR: Situation → Task → Action (optimistic updates + recovery) → Result",
        resumeEvidence: "Collaborated with backend engineers on optimistic updates and structured error recovery.",
        tips: [
          "Be explicit about how rollback states were communicated to users.",
          "Credit collaboration clearly while owning your frontend contribution.",
        ],
        exampleAnswer:
          "Walk through the specific mutation flow, how you aligned on error payload shapes with backend peers, and how you surfaced clear recovery actions to users.",
      },
      {
        id: "q4",
        category: "situational",
        question:
          "If a critical table view feels sluggish on customer machines, what steps would you take to diagnose and fix it?",
        whyAsked: "Tests systematic frontend debugging and performance reasoning.",
        answerStructure: "Measure first → Profile React renders → Identify root cause → Validate fix",
        resumeEvidence: "Worked on frontend performance profiling, reducing redundant re-renders in large data tables.",
        tips: [
          "Mention React DevTools Profiler and browser performance flamegraphs.",
          "Discuss memoization, virtualization, or data-fetching changes depending on evidence.",
        ],
        exampleAnswer:
          "Begin with profiling before optimizing, isolate unnecessary re-renders or layout thrashing, implement a targeted fix, and verify under realistic data sizes.",
      },
    ],
    answers: {},
    feedback: {},
    created_at: "2026-12-19T16:30:00.000Z",
  },
];

export const SAMPLE_NOTIFICATIONS: NotificationRecord[] = [
  {
    id: "demo-notif-1",
    user_id: "demo-user-001",
    title: "Sample analysis loaded",
    message: "You are exploring ResumeLens in Demo Mode with fictional sample data for Alex Morgan.",
    is_read: false,
    created_at: "2026-12-20T08:00:00.000Z",
  },
  {
    id: "demo-notif-2",
    user_id: "demo-user-001",
    title: "Configure live services anytime",
    message: "Add Supabase, Gemini/OpenAI, and Stripe keys in .env.local to connect your live backend.",
    is_read: true,
    created_at: "2026-12-18T11:36:00.000Z",
  },
];
