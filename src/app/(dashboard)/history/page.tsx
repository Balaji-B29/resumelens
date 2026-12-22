"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Download,
  Eye,
  GitCompare,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_LABELS } from "@/constants";
import { useAppData } from "@/hooks/use-app-data";
import {
  downloadBytesAsFile,
  generateAnalysisReportPdfBytes,
} from "@/lib/document-processing/pdf-export";
import { compareCategoryScores } from "@/lib/scoring";
import { cn, formatDate, getScoreMeta, sanitizeFilename } from "@/lib/utils";
import type { CategoryScores } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/overlays";

export default function HistoryPage() {
  const { analyses, deleteAnalysisLocal } = useAppData();

  const [query, setQuery] = React.useState("");
  const [minScore, setMinScore] = React.useState(0);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [compareOpen, setCompareOpen] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return analyses.filter((a) => {
      const matchText =
        !q ||
        (a.resume_title || "").toLowerCase().includes(q) ||
        (a.target_role || "").toLowerCase().includes(q);
      const matchScore = (a.overall_score ?? 0) >= minScore;
      return matchText && matchScore;
    });
  }, [analyses, query, minScore]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const reportA = analyses.find((a) => a.id === selectedIds[0]) ?? null;
  const reportB = analyses.find((a) => a.id === selectedIds[1]) ?? null;

  const comparisonData = React.useMemo(() => {
    if (!reportA || !reportB) return [];
    const diff = compareCategoryScores(
      reportA.analysis_result.scores,
      reportB.analysis_result.scores
    );
    return (Object.keys(CATEGORY_LABELS) as (keyof CategoryScores)[]).map((k) => ({
      name: CATEGORY_LABELS[k].split(" ")[0],
      earlier: diff[k].before ?? 0,
      later: diff[k].after ?? 0,
    }));
  }, [reportA, reportB]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Analysis History
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review past reports and select any two analyses to compare progress side by side.
          </p>
        </div>
        <Button
          disabled={selectedIds.length !== 2}
          onClick={() => setCompareOpen(true)}
        >
          <GitCompare className="h-4 w-4" />
          Compare Selected ({selectedIds.length}/2)
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by resume or role…"
            className="pl-9 h-9"
          />
        </div>
        <select
          aria-label="Filter by minimum score"
          value={minScore}
          onChange={(e) => setMinScore(Number(e.target.value))}
          className="h-9 rounded-lg border border-input bg-surface px-3 text-xs font-medium text-foreground"
        >
          <option value={0}>All scores</option>
          <option value={60}>Score ≥ 60 (Fair+)</option>
          <option value={75}>Score ≥ 75 (Strong+)</option>
          <option value={90}>Score ≥ 90 (Excellent)</option>
        </select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Past Reports ({filtered.length})</CardTitle>
          <CardDescription>
            Check two rows to compare category scores and deltas.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
                <th className="pb-3 pr-3 w-10">Pick</th>
                <th className="pb-3 pr-4">Resume</th>
                <th className="pb-3 pr-4">Target Role</th>
                <th className="pb-3 pr-4">Score</th>
                <th className="pb-3 pr-4">Match</th>
                <th className="pb-3 pr-4">Date</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((a) => {
                const meta = getScoreMeta(a.overall_score);
                const checked = selectedIds.includes(a.id);
                return (
                  <tr
                    key={a.id}
                    className={cn("transition-colors", checked ? "bg-primary/5" : "hover:bg-muted/30")}
                  >
                    <td className="py-3.5 pr-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelect(a.id)}
                        aria-label={`Select ${a.resume_title} for comparison`}
                        className="h-4 w-4 rounded accent-primary"
                      />
                    </td>
                    <td className="py-3.5 pr-4 font-medium text-foreground">
                      <Link href={`/reports/${a.id}`} className="hover:text-primary">
                        {a.resume_title || "Untitled Resume"}
                      </Link>
                    </td>
                    <td className="py-3.5 pr-4 text-muted-foreground">
                      {a.target_role || "General"}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums",
                          meta.bgClass,
                          meta.textClass,
                          meta.borderClass
                        )}
                      >
                        {a.overall_score ?? "—"}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums text-muted-foreground">
                      {a.job_match_score != null ? `${a.job_match_score}%` : "—"}
                    </td>
                    <td className="py-3.5 pr-4 text-muted-foreground">
                      {formatDate(a.created_at)}
                    </td>
                    <td className="py-3.5 text-right space-x-1">
                      <Button asChild variant="ghost" size="icon-sm">
                        <Link href={`/reports/${a.id}`} aria-label="View report">
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Download PDF"
                        onClick={async () => {
                          const bytes = await generateAnalysisReportPdfBytes(a);
                          downloadBytesAsFile(
                            bytes,
                            `${sanitizeFilename(a.resume_title || "report")}.pdf`
                          );
                        }}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="hover:text-destructive"
                        onClick={async () => {
                          await deleteAnalysisLocal(a.id);
                          toast.success("Analysis deleted.");
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Side-by-side comparison dialog */}
      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Report Comparison</DialogTitle>
            <DialogDescription>
              Comparing category scores across your two selected reports.
            </DialogDescription>
          </DialogHeader>
          {reportA && reportB && (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl border border-border bg-background p-4">
                  <p className="text-xs text-muted-foreground truncate">
                    {formatDate(reportA.created_at)}
                  </p>
                  <p className="mt-1 text-3xl font-bold tabular-nums">
                    {reportA.overall_score ?? "—"}
                  </p>
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-muted/40 p-4">
                  <p className="text-xs text-muted-foreground">Delta</p>
                  <Badge
                    variant={
                      (reportB.overall_score ?? 0) >= (reportA.overall_score ?? 0)
                        ? "success"
                        : "destructive"
                    }
                    className="mt-1 text-sm tabular-nums"
                  >
                    {(reportB.overall_score ?? 0) - (reportA.overall_score ?? 0) >= 0 ? "+" : ""}
                    {(reportB.overall_score ?? 0) - (reportA.overall_score ?? 0)} pts
                  </Badge>
                </div>
                <div className="rounded-xl border border-border bg-background p-4">
                  <p className="text-xs text-muted-foreground truncate">
                    {formatDate(reportB.created_at)}
                  </p>
                  <p className="mt-1 text-3xl font-bold tabular-nums text-primary">
                    {reportB.overall_score ?? "—"}
                  </p>
                </div>
              </div>

              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--popover))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar dataKey="earlier" name={formatDate(reportA.created_at)} fill="#94A3B8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="later" name={formatDate(reportB.created_at)} fill="#4F46E5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
