"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import { useAppData } from "@/hooks/use-app-data";
import { generateRecruiterReviewLocally } from "@/lib/scoring/local-analyzer";
import { cn } from "@/lib/utils";
import type { RecruiterReviewResult } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/menus";

export default function RecruiterViewPage() {
  const { demoMode, aiConfigured, resumes, analyses } = useAppData();

  const [resumeId, setResumeId] = React.useState(resumes[0]?.id || "");
  const [targetRole, setTargetRole] = React.useState("Senior Frontend Engineer");
  const [loading, setLoading] = React.useState(false);
  const [review, setReview] = React.useState<RecruiterReviewResult | null>(
    analyses[0]?.analysis_result?.recruiterReview ?? null
  );

  // Optional timed first-pass scan simulation (10 seconds)
  const [scanActive, setScanActive] = React.useState(false);
  const [secondsLeft, setSecondsLeft] = React.useState(10);

  React.useEffect(() => {
    if (!scanActive) return;
    if (secondsLeft <= 0) {
      setScanActive(false);
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [scanActive, secondsLeft]);

  const activeResume = resumes.find((r) => r.id === resumeId) ?? resumes[0] ?? null;

  const handleRun = async () => {
    if (!activeResume) {
      toast.error("Upload or select a resume first.");
      return;
    }

    if (!aiConfigured) {
      const localReview = generateRecruiterReviewLocally({
        resumeText: activeResume.extracted_text,
        targetRole,
      });
      setReview(localReview);
      toast.success("Recruiter View scan completed (local engine).");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/recruiter-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeId:
            !demoMode &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              activeResume.id
            )
              ? activeResume.id
              : undefined,
          resumeText: activeResume.extracted_text,
          targetRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Recruiter View request failed.");
        return;
      }
      setReview(data.review);
      toast.success("Recruiter View simulation ready.");
    } catch {
      toast.error("Network error running simulation.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="default">AI Simulation</Badge>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Recruiter View
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Simulate the first impression your resume creates during a brief professional review.
          </p>
        </div>

        <Button
          variant={scanActive ? "secondary" : "outline"}
          size="sm"
          onClick={() => {
            if (scanActive) {
              setScanActive(false);
            } else {
              setSecondsLeft(10);
              setScanActive(true);
            }
          }}
        >
          {scanActive ? (
            <>
              <RotateCcw className="h-4 w-4" />
              Stop ({secondsLeft}s)
            </>
          ) : (
            <>
              <Timer className="h-4 w-4" />
              Start 10s Scan Mode
            </>
          )}
        </Button>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          <strong>Transparency notice:</strong> Recruiter View is an AI-generated readability and hierarchy simulation — not an actual recruiter evaluation or eye-tracking study. It never evaluates personal or protected characteristics (age, gender, ethnicity, disability, religion, or marital status).
        </span>
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-5 md:grid-cols-12 items-end">
          <div className="md:col-span-5 space-y-1.5">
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
          <div className="md:col-span-4 space-y-1.5">
            <Label htmlFor="rv-role">Target role</Label>
            <Input
              id="rv-role"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <Button onClick={handleRun} disabled={loading} className="w-full">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Run Simulation
            </Button>
          </div>
        </CardContent>
      </Card>

      {review ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Highlighted Evidence Preview */}
          <Card className="lg:col-span-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Eye className="h-4 w-4 text-primary" />
                  Highlighted Evidence
                </CardTitle>
                <CardDescription>
                  Key moments noticed quickly vs. items that add scan friction.
                </CardDescription>
              </div>
              {scanActive && (
                <Badge variant="warning" className="tabular-nums text-xs">
                  <Play className="h-3 w-3" />
                  {secondsLeft}s remaining
                </Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {review.highlights.map((hl, i) => (
                <div
                  key={`${hl.quote}-${i}`}
                  className={cn(
                    "rounded-xl border p-4 text-xs space-y-1.5 transition-all",
                    hl.type === "strength"
                      ? "border-emerald-500/25 bg-emerald-500/5"
                      : hl.type === "concern"
                      ? "border-amber-500/25 bg-amber-500/5"
                      : "border-red-500/25 bg-red-500/5",
                    scanActive && hl.type === "hard_to_find" && "opacity-45"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{hl.section}</span>
                    <Badge
                      variant={
                        hl.type === "strength"
                          ? "success"
                          : hl.type === "concern"
                          ? "warning"
                          : "destructive"
                      }
                      className="text-[10px]"
                    >
                      {hl.type === "strength"
                        ? "Stands out"
                        : hl.type === "concern"
                        ? "Concern"
                        : "Hard to find"}
                    </Badge>
                  </div>
                  <p className="italic text-foreground">&ldquo;{hl.quote}&rdquo;</p>
                  <p className="text-muted-foreground">{hl.note}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Right: Structured Insights */}
          <div className="lg:col-span-6 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">First Impression Summary</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-body leading-relaxed">
                {review.firstImpressionSummary}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Most Prominent Skills</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {review.prominentSkills.map((s) => (
                  <Badge key={s} variant="default">
                    {s}
                  </Badge>
                ))}
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Noticeable Strengths
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1.5 text-xs text-body list-disc pl-4">
                    {review.noticeableStrengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    Areas of Concern
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1.5 text-xs text-body list-disc pl-4">
                    {review.areasOfConcern.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Readability &amp; Progression</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-body leading-relaxed">
                <p>
                  <strong className="text-foreground">Career progression:</strong>{" "}
                  {review.careerProgressionClarity}
                </p>
                <p>
                  <strong className="text-foreground">Readability:</strong>{" "}
                  {review.readabilityAssessment}
                </p>
                {review.visualHierarchyRecommendations.length > 0 && (
                  <ul className="pt-1 list-disc pl-4 space-y-1">
                    {review.visualHierarchyRecommendations.map((v) => (
                      <li key={v}>{v}</li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
