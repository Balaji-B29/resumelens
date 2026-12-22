"use client";

import * as React from "react";
import {
  Copy,
  Download,
  FileText,
  Loader2,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useAppData } from "@/hooks/use-app-data";
import { generateCoverLetterLocally } from "@/lib/scoring/local-analyzer";
import {
  downloadBytesAsFile,
  generateCoverLetterPdfBytes,
} from "@/lib/document-processing/pdf-export";
import { formatDate, generateId, sanitizeFilename } from "@/lib/utils";
import type { CoverLetterLength, CoverLetterTone } from "@/types";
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

const TONES: CoverLetterTone[] = [
  "professional",
  "friendly",
  "confident",
  "enthusiastic",
  "formal",
];

const LENGTHS: { value: CoverLetterLength; label: string }[] = [
  { value: "short", label: "Short (180–250 words)" },
  { value: "standard", label: "Standard (280–370 words)" },
  { value: "detailed", label: "Detailed (400–520 words)" },
];

export default function CoverLettersPage() {
  const {
    demoMode,
    aiConfigured,
    profile,
    resumes,
    coverLetters,
    saveCoverLetterLocal,
    deleteCoverLetterLocal,
  } = useAppData();

  const [resumeId, setResumeId] = React.useState(resumes[0]?.id || "");
  const [companyName, setCompanyName] = React.useState(
    coverLetters[0]?.company_name || ""
  );
  const [jobTitle, setJobTitle] = React.useState(coverLetters[0]?.job_title || "");
  const [hiringManager, setHiringManager] = React.useState("");
  const [jobDescription, setJobDescription] = React.useState("");
  const [additionalInfo, setAdditionalInfo] = React.useState("");
  const [tone, setTone] = React.useState<CoverLetterTone>("professional");
  const [length, setLength] = React.useState<CoverLetterLength>("standard");
  const [draft, setDraft] = React.useState(coverLetters[0]?.content || "");
  const [activeId, setActiveId] = React.useState<string | null>(
    coverLetters[0]?.id || null
  );
  const [generating, setGenerating] = React.useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const resume = resumes.find((r) => r.id === resumeId) ?? resumes[0];
    if (!resume) {
      toast.error("Please upload or add a resume first.");
      return;
    }
    if (!companyName.trim() || !jobTitle.trim()) {
      toast.error("Enter both company name and target job title.");
      return;
    }

    if (!aiConfigured) {
      const local = generateCoverLetterLocally({
        resumeText: resume.extracted_text,
        companyName: companyName.trim(),
        jobTitle: jobTitle.trim(),
        hiringManager,
        tone,
        additionalInfo,
      });
      setDraft(local.content);
      const id = generateId("cl");
      setActiveId(id);
      await saveCoverLetterLocal({
        id,
        user_id: "demo-user-001",
        resume_id: resume.id,
        company_name: companyName.trim(),
        job_title: jobTitle.trim(),
        tone,
        content: local.content,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      toast.success("Cover letter drafted from your resume (local engine).");
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/cover-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeId:
            !demoMode &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              resume.id
            )
              ? resume.id
              : undefined,
          resumeText: resume.extracted_text,
          companyName,
          jobTitle,
          jobDescription,
          hiringManager,
          additionalInfo,
          tone,
          length,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to generate cover letter.");
        return;
      }
      setDraft(data.content);
      const id = data.id || generateId("cl");
      setActiveId(id);
      await saveCoverLetterLocal({
        id,
        user_id: demoMode ? "demo-user-001" : "me",
        resume_id: resume.id,
        company_name: companyName,
        job_title: jobTitle,
        tone,
        content: data.content,
        created_at: data.createdAt,
        updated_at: data.createdAt,
      });
      toast.success("Cover letter generated!");
    } catch {
      toast.error("Network error generating cover letter.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!draft.trim()) return;
    const id = activeId || generateId("cl");
    setActiveId(id);
    await saveCoverLetterLocal({
      id,
      user_id: demoMode ? "demo-user-001" : "me",
      resume_id: resumeId || null,
      company_name: companyName || "Company",
      job_title: jobTitle || "Target Role",
      tone,
      content: draft,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    toast.success("Cover letter saved.");
  };

  const handleExport = async () => {
    if (!draft.trim()) return;
    try {
      const bytes = await generateCoverLetterPdfBytes({
        company_name: companyName || "Company",
        job_title: jobTitle || "Role",
        content: draft,
        senderName: profile?.full_name || "Cover Letter",
      });
      downloadBytesAsFile(
        bytes,
        `${sanitizeFilename(companyName || "cover-letter")}-cover-letter.pdf`
      );
      toast.success("Cover letter PDF downloaded.");
    } catch {
      toast.error("Could not export PDF.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Cover Letter Generator
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Generate tailored cover letters grounded exclusively in the facts you provide.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Letter Details</CardTitle>
            <CardDescription>Customize tone, length, and role context.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerate} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Select resume</Label>
                <Select value={resumeId} onValueChange={setResumeId}>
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
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cl-company">Company name</Label>
                  <Input
                    id="cl-company"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Linearis Systems"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cl-role">Job title</Label>
                  <Input
                    id="cl-role"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="Frontend Engineer"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cl-manager">Hiring manager (optional)</Label>
                <Input
                  id="cl-manager"
                  value={hiringManager}
                  onChange={(e) => setHiringManager(e.target.value)}
                  placeholder="Hiring Team"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Tone</Label>
                  <Select
                    value={tone}
                    onValueChange={(v) => setTone(v as CoverLetterTone)}
                  >
                    <SelectTrigger className="capitalize">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TONES.map((t) => (
                        <SelectItem key={t} value={t} className="capitalize">
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Length</Label>
                  <Select
                    value={length}
                    onValueChange={(v) => setLength(v as CoverLetterLength)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LENGTHS.map((l) => (
                        <SelectItem key={l.value} value={l.value}>
                          {l.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cl-jd">Job description (optional)</Label>
                <Textarea
                  id="cl-jd"
                  rows={4}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste key responsibilities…"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cl-notes">Additional notes (optional)</Label>
                <Textarea
                  id="cl-notes"
                  rows={2}
                  value={additionalInfo}
                  onChange={(e) => setAdditionalInfo(e.target.value)}
                  placeholder="Mention relocation, portfolio link, or specific interest…"
                />
              </div>
              <Button type="submit" disabled={generating} className="w-full" size="lg">
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Generate Cover Letter
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7 flex flex-col">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Editable Draft</CardTitle>
              <CardDescription>Review and personalize before sending.</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(draft);
                  toast.success("Copied to clipboard.");
                }}
                disabled={!draft}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
              <Button variant="outline" size="sm" onClick={handleSaveDraft} disabled={!draft}>
                <Save className="h-3.5 w-3.5" />
                Save
              </Button>
              <Button size="sm" onClick={handleExport} disabled={!draft}>
                <Download className="h-3.5 w-3.5" />
                PDF
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex-1">
            <Textarea
              rows={20}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Your generated cover letter will appear here…"
              className="h-full min-h-[420px] leading-relaxed text-sm"
            />
          </CardContent>
        </Card>
      </div>

      {/* Saved Cover Letters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Saved Cover Letters</CardTitle>
        </CardHeader>
        <CardContent>
          {coverLetters.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No saved cover letters yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {coverLetters.map((cl) => (
                <div
                  key={cl.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-background p-4"
                >
                  <button
                    type="button"
                    className="text-left min-w-0 flex-1"
                    onClick={() => {
                      setActiveId(cl.id);
                      setCompanyName(cl.company_name);
                      setJobTitle(cl.job_title);
                      setTone(cl.tone);
                      setDraft(cl.content);
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <p className="truncate text-sm font-semibold text-foreground">
                        {cl.job_title}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {cl.company_name} &bull; {formatDate(cl.updated_at)}
                    </p>
                    <Badge variant="outline" className="mt-2 capitalize text-[10px]">
                      {cl.tone}
                    </Badge>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete cover letter"
                    onClick={async () => {
                      await deleteCoverLetterLocal(cl.id);
                      toast.success("Cover letter deleted.");
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
