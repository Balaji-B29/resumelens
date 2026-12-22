"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Download,
  Eye,
  FileSearch,
  FileText,
  FolderOpen,
  PenLine,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useAppData } from "@/hooks/use-app-data";
import {
  downloadBytesAsFile,
  generateAnalysisReportPdfBytes,
} from "@/lib/document-processing/pdf-export";
import {
  cn,
  formatDate,
  getFirstName,
  getScoreMeta,
  sanitizeFilename,
} from "@/lib/utils";
import { PerformanceChart } from "@/components/charts/performance-chart";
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
import { Skeleton } from "@/components/ui/primitives";

export default function DashboardPage() {
  const {
    loading,
    profile,
    resumes,
    analyses,
    analysesUsedThisMonth,
    analysesLimit,
    deleteAnalysisLocal,
  } = useAppData();

  const [range, setRange] = React.useState<"7d" | "30d" | "90d" | "all">("90d");

  const firstName = getFirstName(profile?.full_name, profile?.email);
  const latest = analyses[0] ?? null;
  const previous = analyses[1] ?? null;
  const scoreDelta =
    latest?.overall_score != null && previous?.overall_score != null
      ? latest.overall_score - previous.overall_score
      : null;
  const remaining = Math.max(0, analysesLimit - analysesUsedThisMonth);
  const priorityIssues = latest?.analysis_result?.issues
    ?.filter((i) => !i.resolved)
    .slice(0, 4) ?? [];

  const handleDownload = async (id: string) => {
    const target = analyses.find((a) => a.id === id);
    if (!target) return;
    try {
      const bytes = await generateAnalysisReportPdfBytes(target);
      downloadBytesAsFile(
        bytes,
        `${sanitizeFilename(target.resume_title || "report")}-analysis.pdf`
      );
      toast.success("Report PDF downloaded.");
    } catch {
      toast.error("Could not generate PDF report.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-2/3" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Welcome back, {firstName}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Here&apos;s how your resume is performing.
          </p>
        </div>
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link href="/analyze">
            <FileSearch className="h-4 w-4" />
            Analyze New Resume
          </Link>
        </Button>
      </div>

      {/* Empty state for new users */}
      {resumes.length === 0 && analyses.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-muted/60 text-primary">
              <Upload className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">
              Upload your first resume to begin
            </h3>
            <p className="mt-2 max-w-md text-sm text-muted-foreground leading-relaxed">
              ResumeLens extracts your document text securely and delivers a transparent weighted score, ATS check, and tailored suggestions.
            </p>
            <Button asChild className="mt-6">
              <Link href="/analyze">
                Analyze My Resume
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Latest Resume Score",
                value: latest?.overall_score != null ? `${latest.overall_score}` : "—",
                suffix: latest?.overall_score != null ? "/100" : "",
                icon: TrendingUp,
                delta:
                  scoreDelta !== null
                    ? `${scoreDelta >= 0 ? "+" : ""}${scoreDelta} vs previous`
                    : null,
                deltaPositive: scoreDelta !== null ? scoreDelta >= 0 : true,
              },
              {
                label: "Latest Job Match",
                value:
                  latest?.job_match_score != null ? `${latest.job_match_score}%` : "—",
                suffix: "",
                icon: Target,
                delta: latest?.target_role ? latest.target_role : "Add a JD to measure",
                deltaPositive: true,
              },
              {
                label: "Total Resumes",
                value: `${resumes.length}`,
                suffix: "",
                icon: FolderOpen,
                delta: `${analyses.length} total report${analyses.length === 1 ? "" : "s"}`,
                deltaPositive: true,
              },
              {
                label: "Analyses Remaining",
                value: `${remaining}`,
                suffix: `/${analysesLimit}`,
                icon: Sparkles,
                delta: "Monthly quota",
                deltaPositive: remaining > 0,
              },
            ].map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.04 }}
                >
                  <Card className="h-full">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-muted-foreground">
                          {stat.label}
                        </span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <div className="mt-3 flex items-baseline gap-1">
                        <span className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
                          {stat.value}
                        </span>
                        {stat.suffix && (
                          <span className="text-sm text-muted-foreground">
                            {stat.suffix}
                          </span>
                        )}
                      </div>
                      {stat.delta && (
                        <p
                          className={cn(
                            "mt-1.5 truncate text-xs",
                            stat.deltaPositive ? "text-muted-foreground" : "text-destructive"
                          )}
                        >
                          {stat.delta}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Chart + Resume Health */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>Resume Performance</CardTitle>
                  <CardDescription>
                    Weighted score progression across your analyses.
                  </CardDescription>
                </div>
                <div className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-1 w-fit">
                  {(["7d", "30d", "90d", "all"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRange(r)}
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                        range === r
                          ? "bg-surface text-foreground shadow-subtle"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {r === "all" ? "All" : r.toUpperCase()}
                    </button>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                <PerformanceChart analyses={analyses} range={range} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-4 flex flex-col">
              <CardHeader>
                <CardTitle>Resume Health</CardTitle>
                <CardDescription>Latest weighted overall estimate.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                <ScoreRing score={latest?.overall_score ?? null} size={156} strokeWidth={11} />
                <p className="text-xs text-muted-foreground max-w-[230px] leading-relaxed">
                  {latest?.overall_score != null
                    ? `${getScoreMeta(latest.overall_score).label} baseline for ${
                        latest.target_role || "general applications"
                      }. Scores are advisory estimates.`
                    : "Run your first analysis to calculate your score."}
                </p>
                {latest && (
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href={`/reports/${latest.id}`}>
                      Open Latest Report
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions + Priority Improvements */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Jump straight into your next improvement.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                {[
                  { label: "Upload Resume", href: "/analyze", icon: Upload },
                  { label: "Match a Job", href: "/job-matcher", icon: Target },
                  { label: "Rewrite Resume", href: "/writer", icon: PenLine },
                  { label: "Cover Letter", href: "/cover-letters", icon: FileText },
                ].map((a) => {
                  const Icon = a.icon;
                  return (
                    <Link
                      key={a.href}
                      href={a.href}
                      className="flex flex-col items-start gap-2.5 rounded-xl border border-border bg-background p-4 transition-all hover:border-primary/40 hover:bg-muted/40"
                    >
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-semibold text-foreground">{a.label}</span>
                    </Link>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>Priority Improvements</CardTitle>
                  <CardDescription>
                    Top unresolved suggestions from your latest report.
                  </CardDescription>
                </div>
                {latest && (
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/reports/${latest.id}?tab=suggestions`}>View all</Link>
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                {priorityIssues.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No open priority issues in your latest report.
                  </p>
                ) : (
                  priorityIssues.map((issue) => (
                    <div
                      key={issue.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border bg-background p-3.5"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <AlertTriangle
                          className={cn(
                            "h-4 w-4 shrink-0 mt-0.5",
                            issue.severity === "critical"
                              ? "text-red-500"
                              : issue.severity === "high"
                              ? "text-amber-500"
                              : "text-blue-500"
                          )}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {issue.title}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                            {issue.section} &bull; {issue.description}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          issue.severity === "critical"
                            ? "destructive"
                            : issue.severity === "high"
                            ? "warning"
                            : "info"
                        }
                        className="capitalize shrink-0"
                      >
                        {issue.severity}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Analyses Table */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Analyses</CardTitle>
                <CardDescription>Your latest resume evaluations and reports.</CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/history">View History</Link>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
                      <th className="pb-3 pr-4">Resume</th>
                      <th className="pb-3 pr-4">Target Job</th>
                      <th className="pb-3 pr-4">Score</th>
                      <th className="pb-3 pr-4">Job Match</th>
                      <th className="pb-3 pr-4">Date</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {analyses.slice(0, 6).map((row) => {
                      const meta = getScoreMeta(row.overall_score);
                      return (
                        <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                          <td className="py-3.5 pr-4 font-medium text-foreground">
                            <Link
                              href={`/reports/${row.id}`}
                              className="hover:text-primary transition-colors"
                            >
                              {row.resume_title || "Untitled Resume"}
                            </Link>
                          </td>
                          <td className="py-3.5 pr-4 text-muted-foreground">
                            {row.target_role || "General"}
                          </td>
                          <td className="py-3.5 pr-4">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums",
                                meta.bgClass,
                                meta.textClass,
                                meta.borderClass
                              )}
                            >
                              {row.overall_score ?? "—"}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 text-muted-foreground tabular-nums">
                            {row.job_match_score != null ? `${row.job_match_score}%` : "—"}
                          </td>
                          <td className="py-3.5 pr-4 text-muted-foreground">
                            {formatDate(row.created_at)}
                          </td>
                          <td className="py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button asChild variant="ghost" size="icon-sm" aria-label="View report">
                                <Link href={`/reports/${row.id}`}>
                                  <Eye className="h-4 w-4" />
                                </Link>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Download PDF"
                                onClick={() => handleDownload(row.id)}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Delete analysis"
                                className="hover:text-destructive"
                                onClick={async () => {
                                  await deleteAnalysisLocal(row.id);
                                  toast.success("Analysis deleted.");
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
