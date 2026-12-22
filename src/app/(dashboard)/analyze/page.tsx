"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  ANALYSIS_STEPS,
  EXPERIENCE_LEVELS,
  MAX_JOB_DESCRIPTION_LENGTH,
  MIN_RESUME_TEXT_LENGTH,
} from "@/constants";
import { useAppData } from "@/hooks/use-app-data";
import { SAMPLE_JOB_DESCRIPTION, SAMPLE_RESUME_TEXT } from "@/lib/demo/sample-data";
import { analyzeResumeLocally } from "@/lib/scoring/local-analyzer";
import { cn, formatBytes, generateId } from "@/lib/utils";
import { validateResumeFile } from "@/lib/validation";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/menus";

export default function AnalyzePage() {
  const router = useRouter();
  const { demoMode, aiConfigured, saveAnalysisLocal, saveResumeLocal } =
    useAppData();

  const [mode, setMode] = React.useState<"upload" | "paste">("upload");
  const [dragging, setDragging] = React.useState(false);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [resumeId, setResumeId] = React.useState<string | undefined>(undefined);
  const [resumeTitle, setResumeTitle] = React.useState("");
  const [resumeText, setResumeText] = React.useState("");
  const [uploading, setUploading] = React.useState(false);

  const [targetRole, setTargetRole] = React.useState("");
  const [companyName, setCompanyName] = React.useState("");
  const [jobDescription, setJobDescription] = React.useState("");
  const [experienceLevel, setExperienceLevel] = React.useState("mid");
  const [industry, setIndustry] = React.useState("");
  const [privacyAccepted, setPrivacyAccepted] = React.useState(true);

  const [analyzing, setAnalyzing] = React.useState(false);
  const [currentStep, setCurrentStep] = React.useState(0);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    setErrorMsg(null);
    const check = validateResumeFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (!check.valid) {
      setErrorMsg(check.error || "Invalid file.");
      toast.error(check.error || "Invalid file.");
      return;
    }

    setSelectedFile(file);
    setResumeTitle(file.name.replace(/\.(pdf|docx)$/i, ""));
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Failed to extract text from document.");
        setSelectedFile(null);
        return;
      }

      setResumeText(data.extractedText || "");
      if (data.resumeId) setResumeId(data.resumeId);
      if (data.title) setResumeTitle(data.title);
      toast.success("Document text extracted successfully.");
    } catch {
      setErrorMsg(
        "Network error while uploading the document. Check your connection or paste your resume text directly."
      );
      setSelectedFile(null);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setResumeId(undefined);
    setResumeText("");
    setResumeTitle("");
    setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUseSample = () => {
    setMode("paste");
    setResumeTitle("Alex Morgan — Sample Frontend Resume");
    setResumeText(SAMPLE_RESUME_TEXT);
    setTargetRole("Senior Product Frontend Engineer");
    setCompanyName("Linearis Systems");
    setJobDescription(SAMPLE_JOB_DESCRIPTION);
    setExperienceLevel("senior");
    setIndustry("B2B SaaS");
    setErrorMsg(null);
    toast.success("Loaded fictional sample resume and job description.");
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (resumeText.trim().length < MIN_RESUME_TEXT_LENGTH) {
      setErrorMsg(
        `Please upload a readable resume or paste at least ${MIN_RESUME_TEXT_LENGTH} characters.`
      );
      return;
    }

    if (!privacyAccepted) {
      setErrorMsg("Please acknowledge the AI processing privacy notice before analyzing.");
      return;
    }

    // When no AI API key is configured, run our real local analysis engine
    // directly against the user's actual uploaded/pasted resume text.
    if (!aiConfigured) {
      setAnalyzing(true);
      setCurrentStep(0);

      await new Promise((r) => setTimeout(r, 150));
      setCurrentStep(2);

      const localResult = analyzeResumeLocally({
        resumeText,
        targetRole,
        companyName,
        jobDescription,
      });

      setCurrentStep(5);
      await new Promise((r) => setTimeout(r, 150));
      setCurrentStep(ANALYSIS_STEPS.length - 1);

      const newResumeId = resumeId || generateId("resume");
      const newAnalysisId = generateId("report");
      const nowIso = new Date().toISOString();
      const docTitle =
        resumeTitle.trim() || targetRole.trim() || "Analyzed Resume";

      saveResumeLocal({
        id: newResumeId,
        user_id: "demo-user-001",
        title: docTitle,
        file_path: null,
        file_type: selectedFile?.name.toLowerCase().endsWith(".docx")
          ? "docx"
          : selectedFile?.name.toLowerCase().endsWith(".pdf")
          ? "pdf"
          : "text",
        file_size: selectedFile?.size || resumeText.length,
        extracted_text: resumeText,
        structured_content: null,
        template: "professional",
        created_at: nowIso,
        updated_at: nowIso,
        latest_score: localResult.overallScore,
        version_number: 1,
      });

      saveAnalysisLocal({
        id: newAnalysisId,
        user_id: "demo-user-001",
        resume_id: newResumeId,
        resume_version_id: null,
        resume_title: docTitle,
        target_role: targetRole.trim() || null,
        company_name: companyName.trim() || null,
        job_description: jobDescription.trim() || null,
        overall_score: localResult.overallScore,
        ats_score: localResult.scores.ats,
        content_score: localResult.scores.content,
        formatting_score: localResult.scores.formatting,
        grammar_score: localResult.scores.grammar,
        impact_score: localResult.scores.impact,
        keyword_score: localResult.scores.keywords,
        job_match_score: localResult.jobMatch?.overallMatchScore ?? null,
        analysis_result: localResult,
        status: "completed",
        created_at: nowIso,
      });

      toast.success(
        `Analyzed "${docTitle}" — score: ${localResult.overallScore ?? "N/A"}/100`
      );
      router.push(`/reports/${newAnalysisId}`);
      return;
    }

    setAnalyzing(true);
    setCurrentStep(0);

    // Step indicator reflects stage progress cleanly while the single server analysis executes
    const stepTimer = setInterval(() => {
      setCurrentStep((prev) => (prev < ANALYSIS_STEPS.length - 2 ? prev + 1 : prev));
    }, 2200);

    try {
      const isUuid =
        typeof resumeId === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          resumeId
        );
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeId: !demoMode && isUuid ? resumeId : undefined,
          title: resumeTitle || targetRole || "Untitled Resume",
          resumeText,
          targetRole,
          companyName,
          jobDescription,
          experienceLevel,
          industry,
          includeRecruiterView: true,
          privacyAccepted,
        }),
      });

      clearInterval(stepTimer);
      const data = await res.json();

      if (!res.ok) {
        setAnalyzing(false);
        setErrorMsg(
          data.error || "Analysis failed. Please review your document and try again."
        );
        return;
      }

      setCurrentStep(ANALYSIS_STEPS.length - 1);

      saveAnalysisLocal({
        id: data.id,
        user_id: "me",
        resume_id: data.resumeId,
        resume_version_id: null,
        resume_title: resumeTitle || targetRole || "Untitled Resume",
        target_role: targetRole || null,
        company_name: companyName || null,
        job_description: jobDescription || null,
        overall_score: data.result.overallScore,
        ats_score: data.result.scores.ats,
        content_score: data.result.scores.content,
        formatting_score: data.result.scores.formatting,
        grammar_score: data.result.scores.grammar,
        impact_score: data.result.scores.impact,
        keyword_score: data.result.scores.keywords,
        job_match_score: data.result.jobMatch?.overallMatchScore ?? null,
        analysis_result: data.result,
        status: "completed",
        created_at: data.createdAt,
      });

      toast.success("Analysis report ready!");
      router.push(`/reports/${data.id}`);
    } catch {
      clearInterval(stepTimer);
      setAnalyzing(false);
      setErrorMsg("Network error while analyzing your resume. Please try again.");
    }
  };

  if (analyzing) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
            <CardTitle className="text-xl">Analyzing your resume</CardTitle>
            <CardDescription>
              Evaluating structure, clarity, ATS compatibility, and evidence against your target role.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-2">
            {ANALYSIS_STEPS.map((label, idx) => {
              const done = idx < currentStep;
              const active = idx === currentStep;
              return (
                <div
                  key={label}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-all",
                    active
                      ? "border-primary/40 bg-primary/5 text-foreground font-medium"
                      : done
                      ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400"
                      : "border-transparent text-muted-foreground"
                  )}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : active ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
                  ) : (
                    <span className="h-4 w-4 shrink-0 rounded-full border border-border" />
                  )}
                  <span>{label}</span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <form onSubmit={handleAnalyze} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Let&apos;s analyze your resume
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload your resume to discover opportunities for improvement.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={handleUseSample}>
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Load sample resume
        </Button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upload / Paste Column */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>1. Resume Document</CardTitle>
            <CardDescription>
              PDF or DOCX up to 5 MB, or paste plain resume text directly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Tabs value={mode} onValueChange={(v) => setMode(v as "upload" | "paste")}>
              <TabsList>
                <TabsTrigger value="upload">Upload File</TabsTrigger>
                <TabsTrigger value="paste">Paste Text</TabsTrigger>
              </TabsList>

              <TabsContent value="upload" className="space-y-4">
                {!selectedFile ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-all",
                      dragging
                        ? "border-primary bg-primary/5 scale-[1.01]"
                        : "border-border bg-background hover:border-primary/50"
                    )}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) processFile(f);
                      }}
                    />
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface text-primary shadow-subtle">
                      <Upload className={cn("h-5 w-5 transition-transform", dragging && "-translate-y-1")} />
                    </div>
                    <p className="text-sm font-semibold text-foreground">
                      Drag & drop your resume here
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Supports text-based PDF and DOCX &bull; Max 5 MB
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Browse files
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border bg-background p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <FileText className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {selectedFile.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatBytes(selectedFile.size)} &bull;{" "}
                            {uploading ? "Extracting text…" : `${resumeText.length.toLocaleString()} characters extracted`}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Remove file"
                        onClick={handleRemoveFile}
                        className="hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    {uploading && (
                      <div className="flex items-center gap-2 text-xs text-primary">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Reading document server-side…
                      </div>
                    )}
                    {!uploading && resumeText && (
                      <div className="max-h-52 overflow-y-auto rounded-lg border border-border bg-surface p-3 text-xs font-mono text-muted-foreground whitespace-pre-wrap leading-relaxed">
                        {resumeText.slice(0, 1800)}
                        {resumeText.length > 1800 ? "\n…" : ""}
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="paste" className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="resume-title">Document label</Label>
                  <Input
                    id="resume-title"
                    value={resumeTitle}
                    onChange={(e) => setResumeTitle(e.target.value)}
                    placeholder="e.g., Product Designer — 2026 Draft"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="resume-text">Resume text</Label>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {resumeText.length.toLocaleString()} chars
                    </span>
                  </div>
                  <Textarea
                    id="resume-text"
                    rows={12}
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Paste your complete resume text here (contact info, summary, experience, skills, education)…"
                    className="font-mono text-xs leading-relaxed"
                  />
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Optional Job Context Column */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>2. Target Job (Optional)</CardTitle>
              <Badge variant="outline">Recommended</Badge>
            </div>
            <CardDescription>
              Adding a job description unlocks keyword matching and requirement alignment.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="target-role">Target job title</Label>
                <Input
                  id="target-role"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Senior Frontend Engineer"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="company-name">Company name</Label>
                <Input
                  id="company-name"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Linearis Systems"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Experience level</Label>
                <Select value={experienceLevel} onValueChange={setExperienceLevel}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPERIENCE_LEVELS.map((l) => (
                      <SelectItem key={l.value} value={l.value}>
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="industry">Industry</Label>
                <Input
                  id="industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="SaaS, Healthcare…"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="job-desc">Job description</Label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {jobDescription.length.toLocaleString()} /{" "}
                  {MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()}
                </span>
              </div>
              <Textarea
                id="job-desc"
                rows={7}
                maxLength={MAX_JOB_DESCRIPTION_LENGTH}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job posting responsibilities and qualifications…"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Privacy Notice + Submit */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-start gap-3 text-xs text-muted-foreground cursor-pointer max-w-2xl">
            <input
              type="checkbox"
              checked={privacyAccepted}
              onChange={(e) => setPrivacyAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
            />
            <span>
              <ShieldCheck className="inline h-3.5 w-3.5 mr-1 text-primary -mt-0.5" />
              I understand that my resume text is processed server-side by the configured AI provider solely to generate this feedback. Common sensitive number patterns are redacted automatically, and ATS scores are advisory estimates.
            </span>
          </label>
          <Button
            type="submit"
            size="lg"
            disabled={uploading || analyzing || resumeText.trim().length < MIN_RESUME_TEXT_LENGTH}
            className="w-full sm:w-auto shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            Analyze Resume
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
