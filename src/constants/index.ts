import type {
  CategoryScores,
  ExperienceLevel,
  FeatureKey,
  PlanId,
  ResumeTemplateId,
} from "@/types";

export const APP_NAME = "ResumeLens";
export const APP_TAGLINE = "Your resume, intelligently improved.";
export const APP_DESCRIPTION =
  "AI-powered career assistant that helps job seekers analyze resumes, improve ATS compatibility, match job descriptions, rewrite resume content, generate cover letters, and prepare for interviews.";

export const MAX_RESUME_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const MAX_RESUME_TEXT_LENGTH = 45000;
export const MAX_JOB_DESCRIPTION_LENGTH = 20000;
export const MIN_RESUME_TEXT_LENGTH = 80;

export const ALLOWED_RESUME_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const SCORING_WEIGHTS: Record<keyof CategoryScores, number> = {
  ats: 0.2,
  content: 0.25,
  formatting: 0.15,
  grammar: 0.15,
  impact: 0.15,
  keywords: 0.1,
};

export const CATEGORY_LABELS: Record<keyof CategoryScores, string> = {
  ats: "ATS Compatibility",
  content: "Content Quality",
  formatting: "Formatting & Structure",
  grammar: "Grammar & Clarity",
  impact: "Professional Impact",
  keywords: "Skills & Keywords",
};

export const EXPERIENCE_LEVELS: { value: ExperienceLevel; label: string }[] = [
  { value: "student", label: "Student" },
  { value: "entry", label: "Fresh Graduate / Entry Level" },
  { value: "mid", label: "Mid-Level (2–5 years)" },
  { value: "senior", label: "Senior (5–10 years)" },
  { value: "lead", label: "Lead / Staff / Principal" },
  { value: "executive", label: "Director / Executive" },
  { value: "career_changer", label: "Career Changer" },
  { value: "freelancer", label: "Freelancer / Consultant" },
];

export const RESUME_TEMPLATES: {
  id: ResumeTemplateId;
  name: string;
  description: string;
  atsNote: string;
  premium: boolean;
}[] = [
  {
    id: "professional",
    name: "Professional",
    description: "Classic single-column layout built for clarity and wide compatibility.",
    atsNote: "ATS-friendly single column",
    premium: false,
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Restrained typography and generous whitespace with crisp section rules.",
    atsNote: "ATS-friendly single column",
    premium: false,
  },
  {
    id: "modern",
    name: "Modern",
    description: "Refined accent headers and structured meta alignment for product & tech roles.",
    atsNote: "ATS-friendly layout",
    premium: true,
  },
  {
    id: "executive",
    name: "Executive",
    description: "Authoritative serif-inspired hierarchy suited for leadership applications.",
    atsNote: "ATS-friendly single column",
    premium: true,
  },
];

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  monthlyPrice: number;
  yearlyPrice: number; // total per year
  yearlyMonthlyEquivalent: number;
  recommended?: boolean;
  limits: Record<FeatureKey, number>;
  features: string[];
  allowedTemplates: ResumeTemplateId[];
  allowInterviewPrep: boolean;
  allowRecruiterView: boolean;
  allowCoverLetter: boolean;
  allowRewrite: boolean;
  allowComparison: boolean;
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    tagline: "Essential resume checks to get started.",
    monthlyPrice: 0,
    yearlyPrice: 0,
    yearlyMonthlyEquivalent: 0,
    limits: {
      analysis: 3,
      job_match: 3,
      rewrite: 5,
      cover_letter: 0,
      interview: 0,
      recruiter_review: 0,
    },
    features: [
      "3 resume analyses per month",
      "Basic resume scoring rubric",
      "Basic job description matching",
      "Limited AI rewrite suggestions",
      "Basic PDF export (Professional & Minimal)",
    ],
    allowedTemplates: ["professional", "minimal"],
    allowInterviewPrep: false,
    allowRecruiterView: false,
    allowCoverLetter: false,
    allowRewrite: true,
    allowComparison: false,
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "Full toolkit for active job searches.",
    monthlyPrice: 9,
    yearlyPrice: 86,
    yearlyMonthlyEquivalent: 7.17,
    recommended: true,
    limits: {
      analysis: 50,
      job_match: 50,
      rewrite: 150,
      cover_letter: 30,
      interview: 0,
      recruiter_review: 10,
    },
    features: [
      "50 resume analyses per month",
      "Advanced section & keyword breakdown",
      "Full job description matching",
      "AI resume writer & contextual rewrites",
      "Cover letter generator (30/month)",
      "All 4 resume templates",
      "Full analysis history",
    ],
    allowedTemplates: ["professional", "minimal", "modern", "executive"],
    allowInterviewPrep: false,
    allowRecruiterView: true,
    allowCoverLetter: true,
    allowRewrite: true,
    allowComparison: true,
  },
  premium: {
    id: "premium",
    name: "Premium",
    tagline: "Complete preparation from draft to offer.",
    monthlyPrice: 19,
    yearlyPrice: 182,
    yearlyMonthlyEquivalent: 15.17,
    limits: {
      analysis: 150,
      job_match: 150,
      rewrite: 500,
      cover_letter: 100,
      interview: 60,
      recruiter_review: 50,
    },
    features: [
      "150 resume analyses per month",
      "Everything in Pro",
      "AI Interview Preparation & Practice Mode",
      "Extended Recruiter View simulations",
      "Side-by-side report comparison tools",
      "Extended AI writing limits",
    ],
    allowedTemplates: ["professional", "minimal", "modern", "executive"],
    allowInterviewPrep: true,
    allowRecruiterView: true,
    allowCoverLetter: true,
    allowRewrite: true,
    allowComparison: true,
  },
};

export const ANALYSIS_STEPS = [
  "Reading your resume",
  "Extracting skills and experience",
  "Checking ATS compatibility",
  "Evaluating content quality",
  "Comparing job requirements",
  "Generating personalized recommendations",
  "Preparing your report",
] as const;

export const DEFAULT_SECTION_ORDER = [
  "summary",
  "experience",
  "projects",
  "skills",
  "education",
  "certifications",
  "languages",
  "custom",
] as const;

export const ACCENT_COLORS = [
  { name: "Indigo", value: "#4F46E5" },
  { name: "Slate", value: "#0F172A" },
  { name: "Emerald", value: "#059669" },
  { name: "Blue", value: "#2563EB" },
  { name: "Violet", value: "#7C3AED" },
  { name: "Burgundy", value: "#9F1239" },
] as const;
