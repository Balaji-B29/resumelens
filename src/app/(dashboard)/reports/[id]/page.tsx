"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Info,
  PenLine,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_LABELS, SCORING_WEIGHTS } from "@/constants";
import { useAppData } from "@/hooks/use-app-data";
import {
  downloadBytesAsFile,
  generateAnalysisReportPdfBytes,
} from "@/lib/document-processing/pdf-export";
import { cn, formatDate, getScoreMeta, sanitizeFilename } from "@/lib/utils";
import type { CategoryScores } from "@/types";
import { CategoryRadarChart } from "@/components/charts/category-radar-chart";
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
import { Progress } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";

export default function AnalysisReportPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const {
    analyses,
    toggleIssueResolvedLocal,
    updateBeforeAfterStatusLocal,
  } = useAppData();

  const report = React.useMemo(
    () => analyses.find((a) => a.id === params.id) ?? analyses[0] ?? null,
    [analyses, params.id]
  );

  const defaultTab = searchParams.get("tab") || "overview";
  const [tab, setTab] = React.useState(defaultTab);
  const [severityFilter, setSeverityFilter] = React.useState<string>("all");

  if (!report) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-16 text-center">
          <h2 className="text-lg font-semibold">Report not found</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Run a new resume analysis to generate an interactive report.
          </p>
          <Button asChild className="mt-5">
            <Link href="/analyze">Analyze Resume</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const r = report.analysis_result;
  const scoreKeys = Object.keys(SCORING_WEIGHTS) as (keyof CategoryScores)[];

  const copyText = async (text: string, label = "Copied to clipboard") => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(label);
    } catch {
      toast.error("Could not copy text.");
    }
  };

  const handleDownloadPdf = async () => {
    try {
      const bytes = await generateAnalysisReportPdfBytes(report);
      downloadBytesAsFile(
        bytes,
        `${sanitizeFilename(report.resume_title || "resume")}-report.pdf`
      );
      toast.success("Analysis report PDF downloaded.");
    } catch {
      toast.error("Failed to export report PDF.");
    }
  };

  const filteredIssues = r.issues.filter(
    (i) => severityFilter === "all" || i.severity === severityFilter
  );

  return (
    <div className="space-y-6">
      {/* Report Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/history"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to History
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              {report.resume_title || "Resume Analysis Report"}
            </h2>
            {r.providerMeta?.provider === "local-engine" && (
              <Badge variant="info">Local Engine</Badge>
            )}
            {r.providerMeta?.provider === "demo" && (
              <Badge variant="outline">Sample Data</Badge>
            )}
            {(r.providerMeta?.provider === "gemini" ||
              r.providerMeta?.provider === "openai") && (
              <Badge variant="success">Live AI</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {report.target_role ? `Target role: ${report.target_role}` : "General evaluation"}
            {report.company_name ? ` at ${report.company_name}` : ""} &bull; Analyzed{" "}
            {formatDate(report.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleDownloadPdf}>
            <Download className="h-4 w-4" />
            Download Report
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/analyze">
              <RefreshCw className="h-4 w-4" />
              Reanalyze
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href={`/writer?resume=${report.resume_id}`}>
              <PenLine className="h-4 w-4" />
              Improve Resume
            </Link>
          </Button>
        </div>
      </div>

      {/* Report Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="space-y-5">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="ats">ATS Check</TabsTrigger>
          <TabsTrigger value="content">Content Quality</TabsTrigger>
          <TabsTrigger value="keywords">Keywords</TabsTrigger>
          <TabsTrigger value="job-match">Job Match</TabsTrigger>
          <TabsTrigger value="suggestions">Suggestions</TabsTrigger>
          <TabsTrigger value="recruiter">Recruiter View</TabsTrigger>
        </TabsList>

        {/* OVERVIEW */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-4 flex flex-col items-center justify-center p-6 text-center">
              <ScoreRing score={report.overall_score} size={172} strokeWidth={12} />
              <p className="mt-4 text-xs text-muted-foreground leading-relaxed max-w-xs">
                Calculated deterministically on the server from the weighted category scores. ATS and overall scores are estimates, not hiring guarantees.
              </p>
              {report.job_match_score != null && (
                <div className="mt-5 w-full rounded-xl border border-border bg-background px-4 py-3 flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Estimated Job Match
                  </span>
                  <span className="text-lg font-bold text-primary tabular-nums">
                    {report.job_match_score}%
                  </span>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle>Executive Summary</CardTitle>
                <CardDescription>
                  Grounded directly in evidence from the uploaded document.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-sm text-body leading-relaxed">{r.summary}</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Key Strengths
                    </p>
                    <ul className="space-y-1.5 text-xs text-foreground">
                      {r.strengths.map((s) => (
                        <li key={s} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      Areas to Improve
                    </p>
                    <ul className="space-y-1.5 text-xs text-foreground">
                      {r.weaknesses.map((w) => (
                        <li key={w} className="flex items-start gap-2">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500 mt-0.5" />
                          <span>{w}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Weighted Category Scores</CardTitle>
                <CardDescription>
                  Weights are normalized automatically if any category cannot be assessed reliably.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {scoreKeys.map((key) => {
                  const score = r.scores[key];
                  const meta = getScoreMeta(score);
                  const weight =
                    r.weightsUsed?.[key] ?? Math.round(SCORING_WEIGHTS[key] * 100);
                  return (
                    <div key={key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-foreground">
                          {CATEGORY_LABELS[key]}{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            ({weight}% weight)
                          </span>
                        </span>
                        <span className={cn("font-semibold tabular-nums", meta.textClass)}>
                          {score != null ? `${score}/100` : "Unavailable"}
                        </span>
                      </div>
                      <Progress
                        value={score ?? 0}
                        indicatorClassName={
                          score == null
                            ? "bg-muted-foreground/30"
                            : score >= 90
                            ? "bg-emerald-500"
                            : score >= 75
                            ? "bg-blue-500"
                            : score >= 60
                            ? "bg-amber-500"
                            : "bg-red-500"
                        }
                      />
                      {r.scoreExplanations?.[key] && (
                        <p className="text-xs text-muted-foreground">
                          {r.scoreExplanations[key]}
                        </p>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Balance Profile</CardTitle>
                <CardDescription>Visual comparison across scoring categories.</CardDescription>
              </CardHeader>
              <CardContent>
                <CategoryRadarChart scores={r.scores} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ATS CHECK */}
        <TabsContent value="ats" className="space-y-5">
          <div className="flex items-start gap-2.5 rounded-xl border border-blue-500/25 bg-blue-500/10 p-4 text-xs text-blue-800 dark:text-blue-300">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              <strong>Important notice:</strong> ATS scores are estimates based on formatting clarity, standard headings, and keyword alignment. They do not guarantee parsing outcomes in any specific employer&apos;s recruitment software.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card className="flex flex-col items-center justify-center p-6 text-center">
              <ScoreRing score={r.scores.ats} size={132} strokeWidth={10} />
              <p className="mt-3 text-sm font-semibold">ATS Compatibility</p>
            </Card>
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>ATS Assessment Notes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-body">
                <p>{r.scoreExplanations?.ats || "Evaluate standard headings, consistent dates, and clean reading order."}</p>
                <ul className="space-y-2 text-xs text-foreground">
                  {r.recommendations.map((rec) => (
                    <li key={rec} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* CONTENT QUALITY */}
        <TabsContent value="content" className="space-y-4">
          {r.sectionAnalysis.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No section-level breakdown available for this report.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {r.sectionAnalysis.map((sec) => (
                <Card key={sec.name}>
                  <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                    <div>
                      <CardTitle className="text-base">{sec.name}</CardTitle>
                      <CardDescription className="capitalize">
                        Status: {sec.status.replace("_", " ")}
                      </CardDescription>
                    </div>
                    <Badge
                      variant={
                        sec.status === "strong"
                          ? "success"
                          : sec.status === "good"
                          ? "info"
                          : sec.status === "needs_work"
                          ? "warning"
                          : "destructive"
                      }
                    >
                      {sec.score != null ? `${sec.score}/100` : sec.status}
                    </Badge>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    {sec.strengths.length > 0 && (
                      <div>
                        <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                          Strengths
                        </p>
                        <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                          {sec.strengths.map((s) => (
                            <li key={s}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {sec.problems.length > 0 && (
                      <div>
                        <p className="font-semibold text-amber-700 dark:text-amber-400 mb-1">
                          Problems
                        </p>
                        <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                          {sec.problems.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {sec.suggestions.length > 0 && (
                      <div>
                        <p className="font-semibold text-primary mb-1">Suggestions</p>
                        <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                          {sec.suggestions.map((sg) => (
                            <li key={sg}>{sg}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* KEYWORDS */}
        <TabsContent value="keywords" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {[
              {
                title: "Matching Keywords",
                variant: "success" as const,
                items: r.keywords.matched,
                desc: "Directly evidenced in your resume.",
              },
              {
                title: "Partially Matched",
                variant: "warning" as const,
                items: r.keywords.partial,
                desc: "Related concept present; could be clearer.",
              },
              {
                title: "Missing Keywords",
                variant: "destructive" as const,
                items: r.keywords.missing,
                desc: "Only add if you genuinely have this experience.",
              },
            ].map((group) => (
              <Card key={group.title}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-base">
                    <span>{group.title}</span>
                    <Badge variant={group.variant}>{group.items.length}</Badge>
                  </CardTitle>
                  <CardDescription>{group.desc}</CardDescription>
                </CardHeader>
                <CardContent>
                  {group.items.length === 0 ? (
                    <p className="text-xs text-muted-foreground">None listed.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((kw) => (
                        <div
                          key={`${group.title}-${kw.term}`}
                          className="group relative"
                          title={kw.evidence || kw.category}
                        >
                          <Badge variant={group.variant} className="py-1 px-2.5">
                            {kw.term}
                            <span className="opacity-65 text-[10px] capitalize">
                              &bull; {kw.category}
                            </span>
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* JOB MATCH */}
        <TabsContent value="job-match" className="space-y-5">
          {!r.jobMatch ? (
            <Card>
              <CardContent className="flex flex-col items-center py-12 text-center">
                <Target className="h-8 w-8 text-muted-foreground mb-3" />
                <p className="text-base font-semibold">No job description attached</p>
                <p className="mt-1 text-sm text-muted-foreground max-w-md">
                  Use the Job Matcher to compare this resume against a specific role description and see requirement-by-requirement evidence.
                </p>
                <Button asChild className="mt-4">
                  <Link href="/job-matcher">Open Job Matcher</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                {[
                  { label: "Overall Match", value: r.jobMatch.overallMatchScore },
                  { label: "Skills Match", value: r.jobMatch.skillsMatch },
                  { label: "Experience", value: r.jobMatch.experienceAlignment },
                  { label: "Education", value: r.jobMatch.educationAlignment },
                  { label: "Keywords", value: r.jobMatch.keywordCoverage },
                ].map((m) => (
                  <Card key={m.label}>
                    <CardContent className="p-4 text-center">
                      <p className="text-xs text-muted-foreground">{m.label}</p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                        {m.value != null ? `${m.value}%` : "—"}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Card>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle>Requirement Alignment Matrix</CardTitle>
                    <CardDescription>
                      Match percentages reflect resume evidence alignment — never hiring probabilities.
                    </CardDescription>
                  </div>
                  <Button asChild size="sm">
                    <Link href={`/writer?resume=${report.resume_id}`}>
                      <Sparkles className="h-3.5 w-3.5" />
                      Tailor My Resume
                    </Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-sm">
                      <thead>
                        <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
                          <th className="pb-3 pr-4">Requirement</th>
                          <th className="pb-3 pr-4">Resume Evidence</th>
                          <th className="pb-3 pr-4">Match Status</th>
                          <th className="pb-3">Recommendation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border text-xs">
                        {r.jobMatch.comparison.map((row) => (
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
            </>
          )}
        </TabsContent>

        {/* SUGGESTIONS & BEFORE/AFTER */}
        <TabsContent value="suggestions" className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "critical", "high", "medium", "minor"] as const).map((sev) => (
              <Button
                key={sev}
                variant={severityFilter === sev ? "default" : "outline"}
                size="sm"
                onClick={() => setSeverityFilter(sev)}
                className="capitalize"
              >
                {sev === "all" ? `All (${r.issues.length})` : sev}
              </Button>
            ))}
          </div>

          <div className="space-y-4">
            {filteredIssues.map((issue) => (
              <Card
                key={issue.id}
                className={cn(issue.resolved && "opacity-65 bg-muted/30")}
              >
                <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge
                        variant={
                          issue.severity === "critical"
                            ? "destructive"
                            : issue.severity === "high"
                            ? "warning"
                            : issue.severity === "medium"
                            ? "info"
                            : "outline"
                        }
                        className="capitalize"
                      >
                        {issue.severity}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {issue.section}
                      </span>
                      {issue.resolved && <Badge variant="success">Resolved</Badge>}
                    </div>
                    <CardTitle className="text-base">{issue.title}</CardTitle>
                    <CardDescription className="mt-1">
                      {issue.description}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {issue.suggestedText && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyText(issue.suggestedText, "Suggestion copied")}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </Button>
                    )}
                    <Button
                      variant={issue.resolved ? "secondary" : "default"}
                      size="sm"
                      onClick={() => toggleIssueResolvedLocal(report.id, issue.id)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {issue.resolved ? "Unresolve" : "Mark resolved"}
                    </Button>
                  </div>
                </CardHeader>
                {(issue.originalText || issue.suggestedText) && (
                  <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {issue.originalText && (
                      <div className="rounded-lg border border-border bg-background p-3 text-xs">
                        <p className="font-semibold text-muted-foreground mb-1">Original</p>
                        <p className="text-body leading-relaxed">{issue.originalText}</p>
                      </div>
                    )}
                    {issue.suggestedText && (
                      <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs">
                        <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                          Suggested improvement
                        </p>
                        <p className="text-foreground leading-relaxed">{issue.suggestedText}</p>
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            ))}
          </div>

          {r.beforeAfter.length > 0 && (
            <div className="space-y-4 pt-2">
              <h3 className="text-lg font-semibold text-foreground">
                Before &amp; After Comparisons
              </h3>
              {r.beforeAfter.map((item) => (
                <Card key={item.id}>
                  <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-3">
                    <div>
                      <CardTitle className="text-sm">
                        {item.section} — {item.label}
                      </CardTitle>
                      <CardDescription>{item.reason}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyText(item.improved)}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant={item.status === "accepted" ? "success" : "outline"}
                        size="sm"
                        onClick={() => {
                          updateBeforeAfterStatusLocal(report.id, item.id, "accepted");
                          toast.success("Suggestion accepted.");
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept
                      </Button>
                      <Button
                        variant={item.status === "rejected" ? "destructive" : "outline"}
                        size="sm"
                        onClick={() => {
                          updateBeforeAfterStatusLocal(report.id, item.id, "rejected");
                          toast.info("Suggestion rejected.");
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-border bg-background p-4 text-sm text-muted-foreground leading-relaxed">
                      <Badge variant="outline" className="mb-2">
                        Original
                      </Badge>
                      <p>{item.original}</p>
                    </div>
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4 text-sm text-foreground leading-relaxed">
                      <Badge variant="success" className="mb-2">
                        Improved
                      </Badge>
                      <p>{item.improved}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* RECRUITER VIEW */}
        <TabsContent value="recruiter" className="space-y-5">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              <strong>AI Simulation Notice:</strong> Recruiter View simulates a brief professional first-pass review for readability and clarity. It is not an actual recruiter judgment or eye-tracking study, and never evaluates protected personal characteristics.
            </span>
          </div>

          {!r.recruiterReview ? (
            <Card>
              <CardContent className="flex flex-col items-center py-12 text-center">
                <Eye className="h-8 w-8 text-muted-foreground mb-3" />
                <p className="text-base font-semibold">Recruiter View unavailable on this report</p>
                <Button asChild className="mt-4">
                  <Link href="/recruiter-view">Run Recruiter View Simulation</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>First Impression Summary</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-body leading-relaxed">
                  {r.recruiterReview.firstImpressionSummary}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Most Noticeable Strengths</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-body list-disc pl-4">
                    {r.recruiterReview.noticeableStrengths.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Hard-to-Find Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-body list-disc pl-4">
                    {r.recruiterReview.hardToFindInfo.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              <Card className="md:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">Prominent Skills Spotted</CardTitle>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/recruiter-view">Open Timed Review Mode</Link>
                  </Button>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {r.recruiterReview.prominentSkills.map((s) => (
                    <Badge key={s} variant="default">
                      {s}
                    </Badge>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
