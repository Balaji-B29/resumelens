"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { useAppData } from "@/hooks/use-app-data";
import { SAMPLE_JOB_DESCRIPTION } from "@/lib/demo/sample-data";
import { matchJobLocally } from "@/lib/scoring/local-analyzer";
import { generateId } from "@/lib/utils";
import type { JobMatchResult } from "@/types";
import { ScoreRing } from "@/components/shared/score-ring";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/menus";

export default function JobMatcherPage() {
  const { demoMode, aiConfigured, resumes, jobMatches, saveJobMatchLocal } =
    useAppData();

  const [selectedResumeId, setSelectedResumeId] = React.useState(
    resumes[0]?.id || ""
  );
  const [resumeText, setResumeText] = React.useState(
    resumes[0]?.extracted_text || ""
  );
  const [jobTitle, setJobTitle] = React.useState("");
  const [companyName, setCompanyName] = React.useState("");
  const [jobDescription, setJobDescription] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<JobMatchResult | null>(
    jobMatches[0]?.recommendations ?? null
  );

  React.useEffect(() => {
    if (!selectedResumeId && resumes[0]) {
      setSelectedResumeId(resumes[0].id);
      setResumeText(resumes[0].extracted_text);
    }
  }, [resumes, selectedResumeId]);

  const handleSelectResume = (id: string) => {
    setSelectedResumeId(id);
    const found = resumes.find((r) => r.id === id);
    if (found) setResumeText(found.extracted_text);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (resumeText.trim().length < 80) {
      setError("Please select a resume or paste at least 80 characters of resume text.");
      return;
    }
    if (jobTitle.trim().length < 2 || jobDescription.trim().length < 40) {
      setError("Enter a job title and at least 40 characters of job description.");
      return;
    }

    if (!aiConfigured) {
      const localMatch = matchJobLocally({
        resumeText,
        jobTitle,
        companyName,
        jobDescription,
      });
      setResult(localMatch);
      saveJobMatchLocal({
        id: generateId("match"),
        user_id: "demo-user-001",
        resume_id: selectedResumeId || "custom",
        resume_title:
          resumes.find((r) => r.id === selectedResumeId)?.title || "Resume",
        job_title: jobTitle,
        company_name: companyName || null,
        job_description: jobDescription,
        match_score: localMatch.overallMatchScore,
        matching_skills: localMatch.matchingQualifications,
        missing_skills: localMatch.missingRequirements,
        recommendations: localMatch,
        created_at: new Date().toISOString(),
      });
      toast.success(
        `Matched against "${jobTitle}" — ${localMatch.overallMatchScore}% alignment (local engine).`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/job-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeId:
            !demoMode &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              selectedResumeId
            )
              ? selectedResumeId
              : undefined,
          resumeText,
          jobTitle,
          companyName,
          jobDescription,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Job matching failed.");
        return;
      }
      setResult(data.result);
      saveJobMatchLocal({
        id: generateId("match"),
        user_id: "me",
        resume_id: selectedResumeId,
        resume_title:
          resumes.find((r) => r.id === selectedResumeId)?.title || "Resume",
        job_title: jobTitle,
        company_name: companyName || null,
        job_description: jobDescription,
        match_score: data.result.overallMatchScore,
        matching_skills: data.result.matchingQualifications,
        missing_skills: data.result.missingRequirements,
        recommendations: data.result,
        created_at: new Date().toISOString(),
      });
      toast.success("Job match completed!");
    } catch {
      setError("Network error while analyzing job match.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Job Description Matcher
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Compare your documented experience against a target role — without inventing unpossessed qualifications.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setJobTitle("Senior Product Frontend Engineer");
            setCompanyName("Linearis Systems");
            setJobDescription(SAMPLE_JOB_DESCRIPTION);
            toast.success("Loaded sample job posting.");
          }}
        >
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Load sample job
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleAnalyze} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Your Resume</CardTitle>
            <CardDescription>Select a saved resume or edit text directly.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {resumes.length > 0 && (
              <div className="space-y-1.5">
                <Label>Saved resume</Label>
                <Select value={selectedResumeId} onValueChange={handleSelectResume}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a resume" />
                  </SelectTrigger>
                  <SelectContent>
                    {resumes.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="jm-resume">Resume text preview</Label>
              <Textarea
                id="jm-resume"
                rows={12}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume content here…"
                className="font-mono text-xs leading-relaxed"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Target Job Description</CardTitle>
            <CardDescription>Paste the role details you want to evaluate against.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="jm-title">Job title</Label>
                <Input
                  id="jm-title"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Senior Product Engineer"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="jm-company">Company (optional)</Label>
                <Input
                  id="jm-company"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Inc."
                />
              </div>
            </div>
            <div className="space-y-1.5 flex-1">
              <Label htmlFor="jm-desc">Job description</Label>
              <Textarea
                id="jm-desc"
                rows={9}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste responsibilities, required skills, and qualifications…"
                required
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Target className="h-4 w-4" />
              )}
              Analyze Match
            </Button>
          </CardContent>
        </Card>
      </form>

      {result && (
        <div className="space-y-6 pt-2">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <Card className="md:col-span-4 flex flex-col items-center justify-center p-6 text-center">
              <ScoreRing
                score={result.overallMatchScore}
                size={148}
                strokeWidth={10}
                label="match"
              />
              <p className="mt-3 text-xs text-muted-foreground max-w-xs">
                Reflects alignment between resume evidence and stated job requirements — not a hiring probability.
              </p>
            </Card>
            <Card className="md:col-span-8">
              <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>Match Breakdown</CardTitle>
                  <CardDescription>Dimension-level alignment estimates.</CardDescription>
                </div>
                <Button asChild size="sm">
                  <Link href={`/writer?resume=${selectedResumeId}`}>
                    Tailor My Resume for This Job
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { label: "Skills Match", val: result.skillsMatch },
                  { label: "Experience", val: result.experienceAlignment },
                  { label: "Education", val: result.educationAlignment },
                  { label: "Keywords", val: result.keywordCoverage },
                ].map((d) => (
                  <div
                    key={d.label}
                    className="rounded-xl border border-border bg-background p-4 text-center"
                  >
                    <p className="text-xs text-muted-foreground">{d.label}</p>
                    <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
                      {d.val != null ? `${d.val}%` : "—"}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Matching Qualifications</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-xs text-body">
                  {result.matchingQualifications.map((q) => (
                    <li key={q} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Missing Requirements</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-xs text-body list-disc pl-4">
                  {result.missingRequirements.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Transferable Skills</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-xs text-body list-disc pl-4">
                  {result.transferableSkills.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Requirement Comparison Table</CardTitle>
              <CardDescription>
                Side-by-side audit citing direct evidence from your resume.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
                      <th className="pb-3 pr-4">Requirement</th>
                      <th className="pb-3 pr-4">Resume Evidence</th>
                      <th className="pb-3 pr-4">Match Status</th>
                      <th className="pb-3">Recommendation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-xs">
                    {result.comparison.map((row) => (
                      <tr key={row.requirement}>
                        <td className="py-3.5 pr-4 font-medium text-foreground">
                          {row.requirement}
                        </td>
                        <td className="py-3.5 pr-4 text-muted-foreground">
                          {row.resumeEvidence || "—"}
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge
                            variant={
                              row.status === "matched"
                                ? "success"
                                : row.status === "partial"
                                ? "warning"
                                : row.status === "not_evidenced"
                                ? "destructive"
                                : "outline"
                            }
                          >
                            {row.status === "matched"
                              ? "Matched"
                              : row.status === "partial"
                              ? "Partial Match"
                              : row.status === "not_evidenced"
                              ? "Not Evidenced"
                              : "Not Applicable"}
                          </Badge>
                        </td>
                        <td className="py-3.5 text-muted-foreground">
                          {row.recommendation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
