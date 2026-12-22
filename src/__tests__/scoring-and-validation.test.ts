import { describe, expect, it } from "vitest";
import { calculateWeightedScore, clampScore, compareCategoryScores } from "@/lib/scoring";
import {
  aiAnalysisOutputSchema,
  validateResumeFile,
  verifyFileMagicBytes,
} from "@/lib/validation";

describe("calculateWeightedScore", () => {
  it("computes the exact weighted score when all categories are present", () => {
    const result = calculateWeightedScore({
      ats: 80, // 20% = 16
      content: 90, // 25% = 22.5
      formatting: 70, // 15% = 10.5
      grammar: 80, // 15% = 12
      impact: 60, // 15% = 9
      keywords: 100, // 10% = 10
    });
    expect(result.overallScore).toBe(80);
    expect(result.unavailableCategories).toEqual([]);
    expect(result.availableCategories.length).toBe(6);
  });

  it("normalizes remaining weights when categories are null", () => {
    const result = calculateWeightedScore({
      ats: 100, // 20
      content: 80, // 25
      formatting: null,
      grammar: null,
      impact: null,
      keywords: null,
    });
    // Weighted average over (0.20 + 0.25 = 0.45): (20 + 20) / 0.45 = 88.88 -> 89
    expect(result.overallScore).toBe(89);
    expect(result.unavailableCategories).toContain("formatting");
    expect(result.weightsUsed.ats).toBeCloseTo(44.4, 1);
    expect(result.weightsUsed.content).toBeCloseTo(55.6, 1);
  });

  it("returns null when no categories are assessable", () => {
    const result = calculateWeightedScore({
      ats: null,
      content: null,
      formatting: null,
      grammar: null,
      impact: null,
      keywords: null,
    });
    expect(result.overallScore).toBeNull();
    expect(result.availableCategories).toEqual([]);
  });

  it("clamps invalid scores cleanly", () => {
    expect(clampScore(120)).toBe(100);
    expect(clampScore(-5)).toBe(0);
    expect(clampScore(74.6)).toBe(75);
    expect(clampScore("invalid")).toBeNull();
    expect(clampScore(null)).toBeNull();
  });

  it("computes deltas between two reports", () => {
    const diff = compareCategoryScores(
      { ats: 70, content: 80, formatting: 75, grammar: 90, impact: 60, keywords: null },
      { ats: 82, content: 80, formatting: 85, grammar: 88, impact: 70, keywords: 75 }
    );
    expect(diff.ats.delta).toBe(12);
    expect(diff.content.delta).toBe(0);
    expect(diff.grammar.delta).toBe(-2);
    expect(diff.keywords.delta).toBeNull();
  });
});

describe("validateResumeFile & verifyFileMagicBytes", () => {
  it("accepts valid PDF and DOCX files under 5MB", () => {
    expect(
      validateResumeFile({
        name: "resume.pdf",
        size: 1024 * 250,
        type: "application/pdf",
      }).valid
    ).toBe(true);

    expect(
      validateResumeFile({
        name: "resume.docx",
        size: 1024 * 120,
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }).valid
    ).toBe(true);
  });

  it("rejects oversized files, empty files, and legacy .doc files", () => {
    expect(
      validateResumeFile({
        name: "big.pdf",
        size: 6 * 1024 * 1024,
        type: "application/pdf",
      }).valid
    ).toBe(false);

    expect(
      validateResumeFile({
        name: "empty.pdf",
        size: 0,
        type: "application/pdf",
      }).valid
    ).toBe(false);

    expect(
      validateResumeFile({
        name: "old.doc",
        size: 4000,
        type: "application/msword",
      }).valid
    ).toBe(false);
  });

  it("validates real PDF and DOCX magic byte signatures", () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
    const zipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
    const fakeBytes = new Uint8Array([0x00, 0x00, 0x00, 0x00]);

    expect(verifyFileMagicBytes(pdfBytes, "pdf")).toBe(true);
    expect(verifyFileMagicBytes(fakeBytes, "pdf")).toBe(false);
    expect(verifyFileMagicBytes(zipBytes, "docx")).toBe(true);
    expect(verifyFileMagicBytes(pdfBytes, "docx")).toBe(false);
  });
});

describe("aiAnalysisOutputSchema", () => {
  it("accepts valid structured AI response and allows nullable scores", () => {
    const parsed = aiAnalysisOutputSchema.parse({
      summary: "Well-organized software engineering resume.",
      scores: {
        ats: 84,
        content: 78,
        formatting: 90,
        grammar: 91,
        impact: 68,
        keywords: null,
      },
      strengths: ["Clear structure"],
      weaknesses: ["Few outcome statements"],
      issues: [],
      keywords: { matched: [], partial: [], missing: [] },
      sectionAnalysis: [],
      jobMatch: null,
      recommendations: [],
      beforeAfter: [],
      recruiterReview: null,
    });
    expect(parsed.scores.ats).toBe(84);
    expect(parsed.scores.keywords).toBeNull();
  });

  it("rejects out-of-range scores", () => {
    const result = aiAnalysisOutputSchema.safeParse({
      summary: "Test",
      scores: {
        ats: 150,
        content: 80,
        formatting: 80,
        grammar: 80,
        impact: 80,
        keywords: 80,
      },
    });
    expect(result.success).toBe(false);
  });
});
