import { z } from "zod";
import {
  ALLOWED_RESUME_MIME_TYPES,
  MAX_JOB_DESCRIPTION_LENGTH,
  MAX_RESUME_FILE_SIZE,
  MAX_RESUME_TEXT_LENGTH,
  MIN_RESUME_TEXT_LENGTH,
} from "@/constants";

// =============================================================================
// Auth & Profile Schemas
// =============================================================================
export const signInSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const signUpSchema = z
  .object({
    fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
    email: z.string().trim().email("Please enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/[a-z]/, "Include at least one lowercase letter.")
      .regex(/\d/, "Include at least one number."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/\d/, "Include at least one number."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const onboardingSchema = z.object({
  fullName: z.string().trim().min(1, "Name is required.").max(120),
  experienceLevel: z.enum([
    "student",
    "entry",
    "mid",
    "senior",
    "lead",
    "executive",
    "career_changer",
    "freelancer",
  ]),
  targetRole: z.string().trim().max(120).optional().default(""),
  industry: z.string().trim().max(120).optional().default(""),
  careerGoal: z.string().trim().max(240).optional().default(""),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(1).max(120),
  target_role: z.string().trim().max(120).nullable().optional(),
  experience_level: z
    .enum([
      "student",
      "entry",
      "mid",
      "senior",
      "lead",
      "executive",
      "career_changer",
      "freelancer",
    ])
    .nullable()
    .optional(),
  industry: z.string().trim().max(120).nullable().optional(),
  onboarding_completed: z.boolean().optional(),
  preferences: z
    .object({
      theme: z.enum(["light", "dark", "system"]),
      email_analysis_complete: z.boolean(),
      email_product_updates: z.boolean(),
      email_subscription_reminders: z.boolean(),
      retention_days: z.number().int().min(30).max(1095),
    })
    .optional(),
});

// =============================================================================
// File & Analysis Request Validation
// =============================================================================
export interface FileValidationResult {
  valid: boolean;
  error?: string;
  fileType?: "pdf" | "docx";
}

export function validateResumeFile(file: {
  name: string;
  size: number;
  type: string;
}): FileValidationResult {
  if (!file || file.size === 0) {
    return { valid: false, error: "The selected file appears to be empty." };
  }
  if (file.size > MAX_RESUME_FILE_SIZE) {
    return {
      valid: false,
      error: "File exceeds the 5 MB limit. Please compress or export a smaller file.",
    };
  }
  const lower = file.name.toLowerCase();
  const extPdf = lower.endsWith(".pdf");
  const extDocx = lower.endsWith(".docx");
  const mimeAllowed = (ALLOWED_RESUME_MIME_TYPES as readonly string[]).includes(file.type);

  if (extPdf && (!file.type || file.type === "application/pdf" || mimeAllowed)) {
    return { valid: true, fileType: "pdf" };
  }
  if (
    extDocx &&
    (!file.type ||
      file.type ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      mimeAllowed)
  ) {
    return { valid: true, fileType: "docx" };
  }
  if (lower.endsWith(".doc")) {
    return {
      valid: false,
      error: "Legacy .doc files are not supported. Please save as .docx or .pdf.",
    };
  }
  return {
    valid: false,
    error: "Unsupported file format. Please upload a PDF or DOCX document.",
  };
}

/**
 * Verifies actual file magic bytes server-side to guard against spoofed extensions.
 */
export function verifyFileMagicBytes(
  buffer: Uint8Array,
  expectedType: "pdf" | "docx"
): boolean {
  if (buffer.length < 4) return false;
  if (expectedType === "pdf") {
    // %PDF
    return (
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46
    );
  }
  // DOCX is a ZIP archive starting with PK\x03\x04
  return (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  );
}

export const analyzeRequestSchema = z.object({
  resumeId: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  resumeText: z
    .string()
    .trim()
    .min(
      MIN_RESUME_TEXT_LENGTH,
      `Resume text must be at least ${MIN_RESUME_TEXT_LENGTH} characters.`
    )
    .max(MAX_RESUME_TEXT_LENGTH, "Resume text is too long to process."),
  targetRole: z.string().trim().max(160).optional().default(""),
  companyName: z.string().trim().max(160).optional().default(""),
  jobDescription: z
    .string()
    .trim()
    .max(
      MAX_JOB_DESCRIPTION_LENGTH,
      `Job description must be under ${MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()} characters.`
    )
    .optional()
    .default(""),
  experienceLevel: z.string().trim().max(60).optional().default(""),
  industry: z.string().trim().max(120).optional().default(""),
  includeRecruiterView: z.boolean().optional().default(true),
  privacyAccepted: z.boolean().refine((v) => v === true, {
    message: "Please confirm you understand how resume text is processed.",
  }),
});

export const jobMatchRequestSchema = z.object({
  resumeId: z.string().uuid().optional(),
  resumeText: z
    .string()
    .trim()
    .min(MIN_RESUME_TEXT_LENGTH, "Resume content is too short.")
    .max(MAX_RESUME_TEXT_LENGTH),
  jobTitle: z.string().trim().min(2, "Job title is required.").max(200),
  companyName: z.string().trim().max(160).optional().default(""),
  jobDescription: z
    .string()
    .trim()
    .min(40, "Please paste a more complete job description (at least 40 characters).")
    .max(MAX_JOB_DESCRIPTION_LENGTH),
});

export const rewriteRequestSchema = z.object({
  text: z.string().trim().min(8, "Please select or enter at least 8 characters.").max(6000),
  action: z.enum([
    "improve",
    "grammar",
    "concise",
    "professional",
    "action_verbs",
    "readability",
    "tailor",
    "achievement",
  ]),
  section: z.string().trim().max(80).optional().default("experience"),
  jobDescription: z.string().trim().max(MAX_JOB_DESCRIPTION_LENGTH).optional().default(""),
});

export const coverLetterRequestSchema = z.object({
  resumeId: z.string().uuid().optional(),
  resumeText: z.string().trim().min(MIN_RESUME_TEXT_LENGTH).max(MAX_RESUME_TEXT_LENGTH),
  companyName: z.string().trim().min(1, "Company name is required.").max(160),
  jobTitle: z.string().trim().min(2, "Job title is required.").max(200),
  jobDescription: z.string().trim().max(MAX_JOB_DESCRIPTION_LENGTH).optional().default(""),
  hiringManager: z.string().trim().max(120).optional().default(""),
  additionalInfo: z.string().trim().max(2500).optional().default(""),
  tone: z.enum(["professional", "friendly", "confident", "enthusiastic", "formal"]),
  length: z.enum(["short", "standard", "detailed"]),
});

export const interviewGenerateSchema = z.object({
  resumeId: z.string().uuid().optional(),
  resumeText: z.string().trim().min(MIN_RESUME_TEXT_LENGTH).max(MAX_RESUME_TEXT_LENGTH),
  jobTitle: z.string().trim().min(2, "Target role is required.").max(200),
  jobDescription: z.string().trim().max(MAX_JOB_DESCRIPTION_LENGTH).optional().default(""),
  experienceLevel: z.string().trim().max(60).optional().default("mid"),
  difficulty: z.enum(["easy", "medium", "hard"]),
  count: z.number().int().min(3).max(14).optional().default(7),
});

export const interviewEvaluateSchema = z.object({
  sessionId: z.string().uuid().optional(),
  questionId: z.string().min(1).max(80),
  question: z.string().trim().min(5).max(1000),
  answer: z.string().trim().min(10, "Please write a fuller answer (at least 10 characters).").max(5000),
  resumeText: z.string().trim().max(12000).optional().default(""),
  jobTitle: z.string().trim().max(200).optional().default(""),
});

export const recruiterReviewRequestSchema = z.object({
  resumeId: z.string().uuid().optional(),
  resumeText: z.string().trim().min(MIN_RESUME_TEXT_LENGTH).max(MAX_RESUME_TEXT_LENGTH),
  targetRole: z.string().trim().max(160).optional().default(""),
});

// =============================================================================
// Structured AI Output Schemas
// =============================================================================
const nullableScoreSchema = z
  .number()
  .min(0)
  .max(100)
  .nullable()
  .or(z.null())
  .transform((v) => (typeof v === "number" ? Math.round(Math.max(0, Math.min(100, v))) : null));

const keywordItemSchema = z.object({
  term: z.string(),
  category: z
    .enum(["technical", "soft", "tools", "frameworks", "industry", "certifications"])
    .catch("technical"),
  evidence: z.string().optional().default(""),
});

export const jobMatchOutputSchema = z.object({
  overallMatchScore: nullableScoreSchema,
  skillsMatch: nullableScoreSchema,
  experienceAlignment: nullableScoreSchema,
  educationAlignment: nullableScoreSchema,
  keywordCoverage: nullableScoreSchema,
  matchingQualifications: z.array(z.string()).default([]),
  missingRequirements: z.array(z.string()).default([]),
  transferableSkills: z.array(z.string()).default([]),
  recommendations: z.array(z.string()).default([]),
  comparison: z
    .array(
      z.object({
        requirement: z.string(),
        resumeEvidence: z.string().default(""),
        status: z
          .enum(["matched", "partial", "not_evidenced", "not_applicable"])
          .catch("not_evidenced"),
        recommendation: z.string().default(""),
      })
    )
    .default([]),
});

export const recruiterReviewOutputSchema = z.object({
  firstImpressionSummary: z.string().default(""),
  noticeableStrengths: z.array(z.string()).default([]),
  hardToFindInfo: z.array(z.string()).default([]),
  areasOfConcern: z.array(z.string()).default([]),
  prominentSkills: z.array(z.string()).default([]),
  careerProgressionClarity: z.string().default(""),
  readabilityAssessment: z.string().default(""),
  visualHierarchyRecommendations: z.array(z.string()).default([]),
  suggestedImprovements: z.array(z.string()).default([]),
  highlights: z
    .array(
      z.object({
        quote: z.string(),
        section: z.string().default("General"),
        type: z.enum(["strength", "concern", "hard_to_find"]).catch("strength"),
        note: z.string().default(""),
      })
    )
    .default([]),
});

export const aiAnalysisOutputSchema = z.object({
  summary: z.string().min(1),
  scores: z.object({
    ats: nullableScoreSchema,
    content: nullableScoreSchema,
    formatting: nullableScoreSchema,
    grammar: nullableScoreSchema,
    impact: nullableScoreSchema,
    keywords: nullableScoreSchema,
  }),
  scoreExplanations: z
    .object({
      ats: z.string().optional(),
      content: z.string().optional(),
      formatting: z.string().optional(),
      grammar: z.string().optional(),
      impact: z.string().optional(),
      keywords: z.string().optional(),
    })
    .default({}),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  issues: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string(),
        severity: z.enum(["critical", "high", "medium", "minor"]).catch("medium"),
        section: z.string().default("General"),
        description: z.string().default(""),
        originalText: z.string().default(""),
        suggestedText: z.string().default(""),
        reason: z.string().default(""),
      })
    )
    .default([]),
  keywords: z
    .object({
      matched: z.array(keywordItemSchema).default([]),
      partial: z.array(keywordItemSchema).default([]),
      missing: z.array(keywordItemSchema).default([]),
    })
    .default({ matched: [], partial: [], missing: [] }),
  sectionAnalysis: z
    .array(
      z.object({
        name: z.string(),
        status: z.enum(["strong", "good", "needs_work", "missing"]).catch("good"),
        score: nullableScoreSchema,
        strengths: z.array(z.string()).default([]),
        problems: z.array(z.string()).default([]),
        suggestions: z.array(z.string()).default([]),
      })
    )
    .default([]),
  jobMatch: jobMatchOutputSchema.nullable().default(null),
  recommendations: z.array(z.string()).default([]),
  beforeAfter: z
    .array(
      z.object({
        id: z.string().optional(),
        section: z.string().default("Work Experience"),
        label: z.string().default("Improved phrasing"),
        original: z.string(),
        improved: z.string(),
        reason: z.string().default(""),
      })
    )
    .default([]),
  recruiterReview: recruiterReviewOutputSchema.nullable().default(null),
});

export const rewriteOutputSchema = z.object({
  rewritten: z.string().min(1),
  explanation: z.string().default(""),
  alternatives: z.array(z.string()).default([]),
});

export const coverLetterOutputSchema = z.object({
  content: z.string().min(50),
  notes: z.array(z.string()).default([]),
});

export const interviewQuestionsOutputSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.string().optional(),
        category: z
          .enum([
            "technical",
            "behavioral",
            "situational",
            "resume_based",
            "hr",
            "leadership",
            "role_specific",
          ])
          .catch("behavioral"),
        question: z.string(),
        whyAsked: z.string().default(""),
        answerStructure: z.string().default(""),
        resumeEvidence: z.string().default(""),
        tips: z.array(z.string()).default([]),
        exampleAnswer: z.string().default(""),
      })
    )
    .min(1),
});

export const interviewFeedbackOutputSchema = z.object({
  clarityScore: z.number().min(0).max(100).transform((v) => Math.round(v)),
  relevanceScore: z.number().min(0).max(100).transform((v) => Math.round(v)),
  structureFeedback: z.string().default(""),
  strengths: z.array(z.string()).default([]),
  improvements: z.array(z.string()).default([]),
  suggestedRevision: z.string().default(""),
});
