export type PlanId = "free" | "pro" | "premium";

export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "canceled"
  | "incomplete"
  | "unpaid";

export type ExperienceLevel =
  | "student"
  | "entry"
  | "mid"
  | "senior"
  | "lead"
  | "executive"
  | "career_changer"
  | "freelancer";

export type IssueSeverity = "critical" | "high" | "medium" | "minor";

export type ResumeTemplateId =
  | "professional"
  | "minimal"
  | "modern"
  | "executive";

export type CoverLetterTone =
  | "professional"
  | "friendly"
  | "confident"
  | "enthusiastic"
  | "formal";

export type CoverLetterLength = "short" | "standard" | "detailed";

export type InterviewDifficulty = "easy" | "medium" | "hard";

export type FeatureKey =
  | "analysis"
  | "job_match"
  | "rewrite"
  | "cover_letter"
  | "interview"
  | "recruiter_review";

export interface UserPreferences {
  theme: "light" | "dark" | "system";
  email_analysis_complete: boolean;
  email_product_updates: boolean;
  email_subscription_reminders: boolean;
  retention_days: number;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  target_role: string | null;
  experience_level: ExperienceLevel | null;
  industry: string | null;
  onboarding_completed: boolean;
  preferences: UserPreferences;
  created_at: string;
  updated_at: string;
}

export interface ResumeContact {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github: string;
}

export interface ResumeExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface ResumeEducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  details: string;
}

export interface ResumeProjectItem {
  id: string;
  name: string;
  role: string;
  link: string;
  technologies: string;
  bullets: string[];
}

export interface ResumeCertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
}

export interface ResumeCustomSection {
  id: string;
  title: string;
  items: string[];
}

export interface ResumeStyleConfig {
  font: "helvetica" | "inter" | "georgia" | "times";
  fontSize: number; // pt base 9-12
  accentColor: string;
  sectionSpacing: "compact" | "normal" | "relaxed";
  pageMargin: "narrow" | "normal" | "wide";
}

export interface StructuredResume {
  contact: ResumeContact;
  summary: string;
  experience: ResumeExperienceItem[];
  education: ResumeEducationItem[];
  skills: string[];
  projects: ResumeProjectItem[];
  certifications: ResumeCertificationItem[];
  languages: string[];
  customSections: ResumeCustomSection[];
  sectionOrder: string[];
  style: ResumeStyleConfig;
}

export interface ResumeRecord {
  id: string;
  user_id: string;
  title: string;
  file_path: string | null;
  file_type: "pdf" | "docx" | "text";
  file_size: number;
  extracted_text: string;
  structured_content: StructuredResume | null;
  template: ResumeTemplateId;
  created_at: string;
  updated_at: string;
  latest_score?: number | null;
  version_number?: number;
}

export interface ResumeVersionRecord {
  id: string;
  user_id: string;
  resume_id: string;
  version_number: number;
  content: StructuredResume;
  created_at: string;
}

export interface CategoryScores {
  ats: number | null;
  content: number | null;
  formatting: number | null;
  grammar: number | null;
  impact: number | null;
  keywords: number | null;
}

export interface AnalysisIssue {
  id: string;
  title: string;
  severity: IssueSeverity;
  section: string;
  description: string;
  originalText: string;
  suggestedText: string;
  reason: string;
  resolved?: boolean;
}

export interface KeywordItem {
  term: string;
  category:
    | "technical"
    | "soft"
    | "tools"
    | "frameworks"
    | "industry"
    | "certifications";
  evidence?: string;
}

export interface SectionAnalysisItem {
  name: string;
  status: "strong" | "good" | "needs_work" | "missing";
  score: number | null;
  strengths: string[];
  problems: string[];
  suggestions: string[];
}

export interface JobMatchComparisonRow {
  requirement: string;
  resumeEvidence: string;
  status: "matched" | "partial" | "not_evidenced" | "not_applicable";
  recommendation: string;
}

export interface JobMatchResult {
  overallMatchScore: number | null;
  skillsMatch: number | null;
  experienceAlignment: number | null;
  educationAlignment: number | null;
  keywordCoverage: number | null;
  matchingQualifications: string[];
  missingRequirements: string[];
  transferableSkills: string[];
  recommendations: string[];
  comparison: JobMatchComparisonRow[];
}

export interface RecruiterHighlight {
  quote: string;
  section: string;
  type: "strength" | "concern" | "hard_to_find";
  note: string;
}

export interface RecruiterReviewResult {
  firstImpressionSummary: string;
  noticeableStrengths: string[];
  hardToFindInfo: string[];
  areasOfConcern: string[];
  prominentSkills: string[];
  careerProgressionClarity: string;
  readabilityAssessment: string;
  visualHierarchyRecommendations: string[];
  suggestedImprovements: string[];
  highlights: RecruiterHighlight[];
}

export interface BeforeAfterSuggestion {
  id: string;
  section: string;
  label: string;
  original: string;
  improved: string;
  reason: string;
  status?: "pending" | "accepted" | "rejected";
}

export interface AnalysisResultPayload {
  summary: string;
  scores: CategoryScores;
  scoreExplanations: Partial<Record<keyof CategoryScores, string>>;
  overallScore: number | null;
  weightsUsed: Partial<Record<keyof CategoryScores, number>>;
  strengths: string[];
  weaknesses: string[];
  issues: AnalysisIssue[];
  keywords: {
    matched: KeywordItem[];
    partial: KeywordItem[];
    missing: KeywordItem[];
  };
  sectionAnalysis: SectionAnalysisItem[];
  jobMatch: JobMatchResult | null;
  recommendations: string[];
  beforeAfter: BeforeAfterSuggestion[];
  recruiterReview: RecruiterReviewResult | null;
  providerMeta?: {
    provider: string;
    model: string;
    analyzedAt: string;
  };
}

export interface AnalysisRecord {
  id: string;
  user_id: string;
  resume_id: string;
  resume_version_id: string | null;
  resume_title?: string;
  target_role: string | null;
  company_name: string | null;
  job_description: string | null;
  overall_score: number | null;
  ats_score: number | null;
  content_score: number | null;
  formatting_score: number | null;
  grammar_score: number | null;
  impact_score: number | null;
  keyword_score: number | null;
  job_match_score: number | null;
  analysis_result: AnalysisResultPayload;
  status: "pending" | "processing" | "completed" | "failed";
  created_at: string;
}

export interface JobMatchRecord {
  id: string;
  user_id: string;
  resume_id: string;
  resume_title?: string;
  job_title: string;
  company_name: string | null;
  job_description: string;
  match_score: number | null;
  matching_skills: string[];
  missing_skills: string[];
  recommendations: JobMatchResult;
  created_at: string;
}

export interface CoverLetterRecord {
  id: string;
  user_id: string;
  resume_id: string | null;
  company_name: string;
  job_title: string;
  tone: CoverLetterTone;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface InterviewQuestion {
  id: string;
  category:
    | "technical"
    | "behavioral"
    | "situational"
    | "resume_based"
    | "hr"
    | "leadership"
    | "role_specific";
  question: string;
  whyAsked: string;
  answerStructure: string;
  resumeEvidence: string;
  tips: string[];
  exampleAnswer: string;
}

export interface InterviewFeedback {
  clarityScore: number;
  relevanceScore: number;
  structureFeedback: string;
  strengths: string[];
  improvements: string[];
  suggestedRevision: string;
}

export interface InterviewSessionRecord {
  id: string;
  user_id: string;
  resume_id: string | null;
  job_title: string;
  difficulty: InterviewDifficulty;
  questions: InterviewQuestion[];
  answers: Record<string, string>;
  feedback: Record<string, InterviewFeedback>;
  created_at: string;
}

export interface SubscriptionRecord {
  id: string;
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  plan: PlanId;
  status: SubscriptionStatus;
  current_period_start: string | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface UsageRecord {
  id: string;
  user_id: string;
  feature: FeatureKey;
  usage_count: number;
  period_start: string;
  period_end: string;
  updated_at: string;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}
