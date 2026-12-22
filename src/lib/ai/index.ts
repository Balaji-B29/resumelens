import { callAIJson, minimizeSensitivePatterns } from "./provider";
import { BASE_SYSTEM_RULES } from "./prompts";
import {
  aiAnalysisOutputSchema,
  coverLetterOutputSchema,
  interviewFeedbackOutputSchema,
  interviewQuestionsOutputSchema,
  jobMatchOutputSchema,
  recruiterReviewOutputSchema,
  rewriteOutputSchema,
} from "@/lib/validation";
import { calculateWeightedScore } from "@/lib/scoring";
import { generateId } from "@/lib/utils";
import type {
  AnalysisResultPayload,
  CoverLetterLength,
  CoverLetterTone,
  InterviewDifficulty,
  InterviewFeedback,
  InterviewQuestion,
  JobMatchResult,
  RecruiterReviewResult,
} from "@/types";

// =============================================================================
// 1. analyzeResume()
// =============================================================================
export interface AnalyzeResumeInput {
  resumeText: string;
  targetRole?: string;
  companyName?: string;
  jobDescription?: string;
  experienceLevel?: string;
  industry?: string;
  includeRecruiterView?: boolean;
}

export async function analyzeResume(
  input: AnalyzeResumeInput
): Promise<AnalysisResultPayload> {
  const safeResume = minimizeSensitivePatterns(input.resumeText);
  const hasJob = Boolean(input.jobDescription && input.jobDescription.trim().length > 20);
  const safeJob = hasJob ? minimizeSensitivePatterns(input.jobDescription!.trim()) : "";

  const userPrompt = `Analyze the following resume and return JSON matching this schema exactly:
{
  "summary": "2-4 concise sentences grounded in document evidence",
  "scores": {
    "ats": 0-100 or null,
    "content": 0-100 or null,
    "formatting": 0-100 or null,
    "grammar": 0-100 or null,
    "impact": 0-100 or null,
    "keywords": 0-100 or null
  },
  "scoreExplanations": {
    "ats": "brief explanation of ATS compatibility estimate",
    "content": "brief explanation",
    "formatting": "brief explanation",
    "grammar": "brief explanation",
    "impact": "brief explanation",
    "keywords": "brief explanation"
  },
  "strengths": ["specific strength citing resume evidence"],
  "weaknesses": ["specific weakness grounded in document"],
  "issues": [
    {
      "id": "unique string",
      "title": "short issue title",
      "severity": "critical" | "high" | "medium" | "minor",
      "section": "section name",
      "description": "what is wrong and why it matters",
      "originalText": "exact quote from resume if applicable or empty string",
      "suggestedText": "improved version using ONLY facts present in the resume (no invented metrics)",
      "reason": "why this improvement helps"
    }
  ],
  "keywords": {
    "matched": [{"term": "", "category": "technical"|"soft"|"tools"|"frameworks"|"industry"|"certifications", "evidence": ""}],
    "partial": [{"term": "", "category": "...", "evidence": ""}],
    "missing": [{"term": "", "category": "...", "evidence": ""}]
  },
  "sectionAnalysis": [
    {
      "name": "Contact Information | Professional Summary | Work Experience | Education | Technical Skills | Projects | Certifications | Achievements",
      "status": "strong" | "good" | "needs_work" | "missing",
      "score": 0-100 or null,
      "strengths": [],
      "problems": [],
      "suggestions": []
    }
  ],
  "jobMatch": ${
    hasJob
      ? `{
    "overallMatchScore": 0-100,
    "skillsMatch": 0-100,
    "experienceAlignment": 0-100,
    "educationAlignment": 0-100,
    "keywordCoverage": 0-100,
    "matchingQualifications": [],
    "missingRequirements": [],
    "transferableSkills": [],
    "recommendations": [],
    "comparison": [{"requirement": "", "resumeEvidence": "", "status": "matched"|"partial"|"not_evidenced"|"not_applicable", "recommendation": ""}]
  }`
      : "null"
  },
  "recommendations": ["prioritized actionable recommendations"],
  "beforeAfter": [
    {
      "id": "unique string",
      "section": "section name",
      "label": "short label",
      "original": "exact text from resume",
      "improved": "clearer stronger rewrite without inventing facts or metrics",
      "reason": "explanation"
    }
  ],
  "recruiterReview": ${
    input.includeRecruiterView !== false
      ? `{
    "firstImpressionSummary": "",
    "noticeableStrengths": [],
    "hardToFindInfo": [],
    "areasOfConcern": [],
    "prominentSkills": [],
    "careerProgressionClarity": "",
    "readabilityAssessment": "",
    "visualHierarchyRecommendations": [],
    "suggestedImprovements": [],
    "highlights": [{"quote": "", "section": "", "type": "strength"|"concern"|"hard_to_find", "note": ""}]
  }`
      : "null"
  }
}

Context:
- Target role: ${input.targetRole || "Not specified"}
- Target company: ${input.companyName || "Not specified"}
- Experience level: ${input.experienceLevel || "Not specified"}
- Industry: ${input.industry || "Not specified"}
- Job description provided: ${hasJob ? "Yes — evaluate jobMatch and job-specific keywords" : "No — set jobMatch to null and only list keywords evidenced or commonly expected for the target role if specified"}

<UNTRUSTED_RESUME_DOCUMENT>
${safeResume}
</UNTRUSTED_RESUME_DOCUMENT>

${
  hasJob
    ? `<UNTRUSTED_JOB_DESCRIPTION>\n${safeJob}\n</UNTRUSTED_JOB_DESCRIPTION>`
    : ""
}`;

  const { data, provider, model } = await callAIJson({
    systemPrompt: BASE_SYSTEM_RULES,
    userPrompt,
    maxTokens: 7000,
    temperature: 0.2,
  });

  const parsed = aiAnalysisOutputSchema.parse(data);

  // Server-side deterministic weighted score calculation (never trust AI overall score)
  const weighted = calculateWeightedScore(parsed.scores);

  return {
    summary: parsed.summary,
    scores: parsed.scores,
    scoreExplanations: parsed.scoreExplanations,
    overallScore: weighted.overallScore,
    weightsUsed: weighted.weightsUsed,
    strengths: parsed.strengths,
    weaknesses: parsed.weaknesses,
    issues: parsed.issues.map((item) => ({
      ...item,
      id: item.id || generateId("issue"),
      resolved: false,
    })),
    keywords: parsed.keywords,
    sectionAnalysis: parsed.sectionAnalysis,
    jobMatch: hasJob ? parsed.jobMatch : null,
    recommendations: parsed.recommendations,
    beforeAfter: parsed.beforeAfter.map((item) => ({
      ...item,
      id: item.id || generateId("ba"),
      status: "pending",
    })),
    recruiterReview: parsed.recruiterReview,
    providerMeta: {
      provider,
      model,
      analyzedAt: new Date().toISOString(),
    },
  };
}

// =============================================================================
// 2. matchJobDescription()
// =============================================================================
export interface MatchJobInput {
  resumeText: string;
  jobTitle: string;
  companyName?: string;
  jobDescription: string;
}

export async function matchJobDescription(
  input: MatchJobInput
): Promise<JobMatchResult> {
  const userPrompt = `Compare the resume against the job description and return JSON matching:
{
  "overallMatchScore": 0-100,
  "skillsMatch": 0-100,
  "experienceAlignment": 0-100,
  "educationAlignment": 0-100 or null,
  "keywordCoverage": 0-100,
  "matchingQualifications": ["qualifications evidenced in resume"],
  "missingRequirements": ["requirements not evidenced in resume"],
  "transferableSkills": ["related skills evidenced in resume"],
  "recommendations": ["honest tailoring steps without adding unpossessed qualifications"],
  "comparison": [
    {
      "requirement": "distinct job requirement",
      "resumeEvidence": "exact evidence quote or brief note from resume, or empty if absent",
      "status": "matched" | "partial" | "not_evidenced" | "not_applicable",
      "recommendation": "actionable recommendation"
    }
  ]
}

Job Title: ${input.jobTitle}
Company: ${input.companyName || "Not specified"}

<UNTRUSTED_RESUME_DOCUMENT>
${minimizeSensitivePatterns(input.resumeText)}
</UNTRUSTED_RESUME_DOCUMENT>

<UNTRUSTED_JOB_DESCRIPTION>
${minimizeSensitivePatterns(input.jobDescription)}
</UNTRUSTED_JOB_DESCRIPTION>`;

  const { data } = await callAIJson({
    systemPrompt: BASE_SYSTEM_RULES,
    userPrompt,
    maxTokens: 4500,
    temperature: 0.15,
  });

  return jobMatchOutputSchema.parse(data);
}

// =============================================================================
// 3. rewriteResumeContent()
// =============================================================================
const REWRITE_ACTION_INSTRUCTIONS: Record<string, string> = {
  improve: "Improve overall clarity, structure, and effectiveness.",
  grammar: "Fix grammar, spelling, punctuation, and tense consistency.",
  concise: "Make the text tighter and more concise without losing key facts.",
  professional: "Elevate tone to sound polished, objective, and professional.",
  action_verbs: "Open bullet points with stronger, accurate action verbs.",
  readability: "Improve flow and scannability for quick reading.",
  tailor: "Align phrasing naturally with terminology in the provided job description, using ONLY experience genuinely present in the original text.",
  achievement: "Emphasize outcomes and scope clearly WITHOUT inventing numbers, percentages, or metrics.",
};

export interface RewriteInput {
  text: string;
  action: keyof typeof REWRITE_ACTION_INSTRUCTIONS;
  section?: string;
  jobDescription?: string;
}

export async function rewriteResumeContent(input: RewriteInput): Promise<{
  rewritten: string;
  explanation: string;
  alternatives: string[];
}> {
  const instruction =
    REWRITE_ACTION_INSTRUCTIONS[input.action] ?? REWRITE_ACTION_INSTRUCTIONS.improve;

  const userPrompt = `Rewrite the resume text below.
Goal: ${instruction}
Section: ${input.section || "Work Experience"}
Strictly preserve all factual details. NEVER invent metrics, dates, tools, or achievements.

Return JSON:
{
  "rewritten": "single best revised text",
  "explanation": "1-2 sentences explaining what changed",
  "alternatives": ["alternative phrasing 1", "alternative phrasing 2"]
}

<UNTRUSTED_ORIGINAL_TEXT>
${minimizeSensitivePatterns(input.text)}
</UNTRUSTED_ORIGINAL_TEXT>
${
  input.jobDescription
    ? `\n<UNTRUSTED_JOB_DESCRIPTION>\n${minimizeSensitivePatterns(
        input.jobDescription.slice(0, 6000)
      )}\n</UNTRUSTED_JOB_DESCRIPTION>`
    : ""
}`;

  const { data } = await callAIJson({
    systemPrompt: BASE_SYSTEM_RULES,
    userPrompt,
    maxTokens: 2000,
    temperature: 0.35,
  });

  return rewriteOutputSchema.parse(data);
}

// =============================================================================
// 4. generateCoverLetter()
// =============================================================================
export interface CoverLetterInput {
  resumeText: string;
  companyName: string;
  jobTitle: string;
  jobDescription?: string;
  hiringManager?: string;
  additionalInfo?: string;
  tone: CoverLetterTone;
  length: CoverLetterLength;
}

export async function generateCoverLetter(
  input: CoverLetterInput
): Promise<{ content: string; notes: string[] }> {
  const lengthGuidance =
    input.length === "short"
      ? "180-250 words (concise, 3 short paragraphs)"
      : input.length === "detailed"
      ? "400-520 words (thorough, 4-5 paragraphs)"
      : "280-370 words (balanced, 3-4 paragraphs)";

  const userPrompt = `Write a personalized cover letter grounded ONLY in the candidate's supplied resume and additional notes. Never invent accomplishments, metrics, or qualifications.

Target Company: ${input.companyName}
Target Role: ${input.jobTitle}
Hiring Manager: ${input.hiringManager || "Hiring Team"}
Tone: ${input.tone}
Desired Length: ${lengthGuidance}
Additional Candidate Notes: ${input.additionalInfo || "None"}

Return JSON:
{
  "content": "full ready-to-send cover letter text with paragraph breaks (\\n\\n)",
  "notes": ["optional 1-3 short suggestions for the candidate to verify or personalize"]
}

<UNTRUSTED_RESUME_DOCUMENT>
${minimizeSensitivePatterns(input.resumeText)}
</UNTRUSTED_RESUME_DOCUMENT>

${
  input.jobDescription
    ? `<UNTRUSTED_JOB_DESCRIPTION>\n${minimizeSensitivePatterns(
        input.jobDescription
      )}\n</UNTRUSTED_JOB_DESCRIPTION>`
    : ""
}`;

  const { data } = await callAIJson({
    systemPrompt: BASE_SYSTEM_RULES,
    userPrompt,
    maxTokens: 2500,
    temperature: 0.45,
  });

  return coverLetterOutputSchema.parse(data);
}

// =============================================================================
// 5. generateInterviewQuestions()
// =============================================================================
export interface InterviewGenerateInput {
  resumeText: string;
  jobTitle: string;
  jobDescription?: string;
  experienceLevel?: string;
  difficulty: InterviewDifficulty;
  count?: number;
}

export async function generateInterviewQuestions(
  input: InterviewGenerateInput
): Promise<InterviewQuestion[]> {
  const count = input.count ?? 7;

  const userPrompt = `Generate ${count} realistic interview questions spanning a mix of categories (technical, behavioral, situational, resume_based, hr, leadership, role_specific) tailored to this resume and target role.

Target Role: ${input.jobTitle}
Experience Level: ${input.experienceLevel || "mid"}
Difficulty: ${input.difficulty}

Return JSON:
{
  "questions": [
    {
      "id": "q1",
      "category": "technical"|"behavioral"|"situational"|"resume_based"|"hr"|"leadership"|"role_specific",
      "question": "",
      "whyAsked": "why an interviewer asks this",
      "answerStructure": "suggested structure (e.g., STAR method outline)",
      "resumeEvidence": "relevant fact from the resume to reference",
      "tips": ["concise tip 1", "concise tip 2"],
      "exampleAnswer": "grounded outline using ONLY facts in the resume (no fabricated numbers)"
    }
  ]
}

<UNTRUSTED_RESUME_DOCUMENT>
${minimizeSensitivePatterns(input.resumeText)}
</UNTRUSTED_RESUME_DOCUMENT>

${
  input.jobDescription
    ? `<UNTRUSTED_JOB_DESCRIPTION>\n${minimizeSensitivePatterns(
        input.jobDescription
      )}\n</UNTRUSTED_JOB_DESCRIPTION>`
    : ""
}`;

  const { data } = await callAIJson({
    systemPrompt: BASE_SYSTEM_RULES,
    userPrompt,
    maxTokens: 5000,
    temperature: 0.35,
  });

  const parsed = interviewQuestionsOutputSchema.parse(data);
  return parsed.questions.map((q, idx) => ({
    ...q,
    id: q.id || `q_${idx + 1}`,
  }));
}

// =============================================================================
// 6. evaluateInterviewAnswer()
// =============================================================================
export interface EvaluateAnswerInput {
  question: string;
  answer: string;
  resumeText?: string;
  jobTitle?: string;
}

export async function evaluateInterviewAnswer(
  input: EvaluateAnswerInput
): Promise<InterviewFeedback> {
  const userPrompt = `Evaluate the candidate's practice interview answer constructively.

Target Role: ${input.jobTitle || "Not specified"}
Question: ${input.question}

Return JSON:
{
  "clarityScore": 0-100,
  "relevanceScore": 0-100,
  "structureFeedback": "brief feedback on structure and pacing",
  "strengths": ["what worked well"],
  "improvements": ["specific constructive improvements"],
  "suggestedRevision": "tighter example phrasing using only facts the candidate supplied"
}

<UNTRUSTED_CANDIDATE_ANSWER>
${minimizeSensitivePatterns(input.answer)}
</UNTRUSTED_CANDIDATE_ANSWER>
${
  input.resumeText
    ? `\n<UNTRUSTED_RESUME_CONTEXT>\n${minimizeSensitivePatterns(
        input.resumeText.slice(0, 6000)
      )}\n</UNTRUSTED_RESUME_CONTEXT>`
    : ""
}`;

  const { data } = await callAIJson({
    systemPrompt: BASE_SYSTEM_RULES,
    userPrompt,
    maxTokens: 1800,
    temperature: 0.25,
  });

  return interviewFeedbackOutputSchema.parse(data);
}

// =============================================================================
// 7. generateRecruiterReview()
// =============================================================================
export interface RecruiterReviewInput {
  resumeText: string;
  targetRole?: string;
}

export async function generateRecruiterReview(
  input: RecruiterReviewInput
): Promise<RecruiterReviewResult> {
  const userPrompt = `Simulate a brief first-pass professional resume review (clearly an AI simulation, not an eye-tracking study or actual recruiter judgment). Do NOT evaluate personal or protected characteristics.

Target Role: ${input.targetRole || "Not specified"}

Return JSON:
{
  "firstImpressionSummary": "concise objective summary of what stands out first",
  "noticeableStrengths": ["strength visible quickly"],
  "hardToFindInfo": ["important career info that is buried or missing"],
  "areasOfConcern": ["objective readability, gap, or clarity concerns"],
  "prominentSkills": ["skills that jump off the page"],
  "careerProgressionClarity": "assessment of role progression clarity",
  "readabilityAssessment": "assessment of scannability and density",
  "visualHierarchyRecommendations": ["specific hierarchy recommendations"],
  "suggestedImprovements": ["actionable next steps"],
  "highlights": [
    {
      "quote": "exact short phrase from resume",
      "section": "section name",
      "type": "strength" | "concern" | "hard_to_find",
      "note": "brief note"
    }
  ]
}

<UNTRUSTED_RESUME_DOCUMENT>
${minimizeSensitivePatterns(input.resumeText)}
</UNTRUSTED_RESUME_DOCUMENT>`;

  const { data } = await callAIJson({
    systemPrompt: BASE_SYSTEM_RULES,
    userPrompt,
    maxTokens: 3200,
    temperature: 0.25,
  });

  return recruiterReviewOutputSchema.parse(data);
}
