"use client";

import * as React from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MessageSquareText,
  Send,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { EXPERIENCE_LEVELS } from "@/constants";
import { useAppData } from "@/hooks/use-app-data";
import {
  evaluateAnswerLocally,
  generateInterviewQuestionsLocally,
} from "@/lib/scoring/local-analyzer";
import { generateId } from "@/lib/utils";
import type {
  InterviewDifficulty,
  InterviewFeedback,
  InterviewQuestion,
} from "@/types";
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
import { Progress } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/menus";

export default function InterviewPrepPage() {
  const {
    demoMode,
    aiConfigured,
    resumes,
    interviewSessions,
    saveInterviewSessionLocal,
  } = useAppData();

  const initialSession = interviewSessions[0] ?? null;
  const [resumeId, setResumeId] = React.useState(resumes[0]?.id || "");
  const [jobTitle, setJobTitle] = React.useState(
    initialSession?.job_title || "Senior Product Frontend Engineer"
  );
  const [jobDescription, setJobDescription] = React.useState("");
  const [experienceLevel, setExperienceLevel] = React.useState("senior");
  const [difficulty, setDifficulty] = React.useState<InterviewDifficulty>("medium");
  const [questions, setQuestions] = React.useState<InterviewQuestion[]>(
    initialSession?.questions ?? []
  );
  const [sessionId, setSessionId] = React.useState<string | null>(
    initialSession?.id ?? null
  );
  const [answers, setAnswers] = React.useState<Record<string, string>>(
    initialSession?.answers ?? {}
  );
  const [feedbackMap, setFeedbackMap] = React.useState<
    Record<string, InterviewFeedback>
  >(initialSession?.feedback ?? {});
  const [practiceIdx, setPracticeIdx] = React.useState(0);
  const [generating, setGenerating] = React.useState(false);
  const [evaluating, setEvaluating] = React.useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const resume = resumes.find((r) => r.id === resumeId) ?? resumes[0];
    if (!resume) {
      toast.error("Upload or select a resume first.");
      return;
    }

    if (!aiConfigured) {
      const localQs = generateInterviewQuestionsLocally({
        resumeText: resume.extracted_text,
        jobTitle,
      });
      const id = generateId("int");
      setQuestions(localQs);
      setSessionId(id);
      setAnswers({});
      setFeedbackMap({});
      setPracticeIdx(0);
      saveInterviewSessionLocal({
        id,
        user_id: "demo-user-001",
        resume_id: resume.id,
        job_title: jobTitle,
        difficulty,
        questions: localQs,
        answers: {},
        feedback: {},
        created_at: new Date().toISOString(),
      });
      toast.success(`Generated ${localQs.length} questions from your resume (local engine).`);
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/interview", {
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
          jobTitle,
          jobDescription,
          experienceLevel,
          difficulty,
          count: 7,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to generate questions.");
        return;
      }
      setQuestions(data.questions);
      setSessionId(data.sessionId);
      setAnswers({});
      setFeedbackMap({});
      setPracticeIdx(0);
      saveInterviewSessionLocal({
        id: data.sessionId || generateId("int"),
        user_id: "me",
        resume_id: resume.id,
        job_title: jobTitle,
        difficulty,
        questions: data.questions,
        answers: {},
        feedback: {},
        created_at: data.createdAt,
      });
      toast.success("Interview question set generated!");
    } catch {
      toast.error("Network error generating questions.");
    } finally {
      setGenerating(false);
    }
  };

  const activeQ = questions[practiceIdx] ?? null;
  const completedCount = Object.keys(feedbackMap).length;
  const progressPct =
    questions.length > 0 ? Math.round((completedCount / questions.length) * 100) : 0;

  const handleEvaluate = async () => {
    if (!activeQ) return;
    const answerText = (answers[activeQ.id] || "").trim();
    if (answerText.length < 10) {
      toast.error("Write a fuller answer before requesting feedback.");
      return;
    }

    if (!aiConfigured) {
      const localFb = evaluateAnswerLocally({ answer: answerText });
      setFeedbackMap((prev) => ({
        ...prev,
        [activeQ.id]: localFb,
      }));
      toast.success("Answer evaluated (local engine).");
      return;
    }

    setEvaluating(true);
    try {
      const res = await fetch("/api/interview/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId:
            !demoMode &&
            sessionId &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              sessionId
            )
              ? sessionId
              : undefined,
          questionId: activeQ.id,
          question: activeQ.question,
          answer: answerText,
          jobTitle,
          resumeText: resumes.find((r) => r.id === resumeId)?.extracted_text || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Feedback request failed.");
        return;
      }
      setFeedbackMap((prev) => ({ ...prev, [activeQ.id]: data.feedback }));
      toast.success("Answer evaluated!");
    } catch {
      toast.error("Network error evaluating answer.");
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Interview Preparation
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Generate role-specific questions grounded in your resume and rehearse answers with structured feedback.
        </p>
      </div>

      {/* Generator Controls */}
      <Card>
        <CardContent className="p-5">
          <form
            onSubmit={handleGenerate}
            className="grid grid-cols-1 gap-4 md:grid-cols-12 items-end"
          >
            <div className="md:col-span-3 space-y-1.5">
              <Label>Resume</Label>
              <Select value={resumeId} onValueChange={setResumeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose resume" />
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
            <div className="md:col-span-3 space-y-1.5">
              <Label htmlFor="int-role">Target role</Label>
              <Input
                id="int-role"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                required
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <Label>Experience</Label>
              <Select value={experienceLevel} onValueChange={setExperienceLevel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPERIENCE_LEVELS.map((l) => (
                    <SelectItem key={l.value} value={l.value}>
                      {l.label.split(" ")[0]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <Label>Difficulty</Label>
              <Select
                value={difficulty}
                onValueChange={(v) => setDifficulty(v as InterviewDifficulty)}
              >
                <SelectTrigger className="capitalize">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Button type="submit" disabled={generating} className="w-full">
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Generate
              </Button>
            </div>
            <div className="md:col-span-12 space-y-1.5">
              <Label htmlFor="int-jd">Job description (optional)</Label>
              <Textarea
                id="int-jd"
                rows={2}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste optional job requirements to focus questions even more closely…"
              />
            </div>
          </form>
        </CardContent>
      </Card>

      {questions.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-14 text-center">
            <MessageSquareText className="h-8 w-8 text-muted-foreground mb-3" />
            <p className="text-base font-semibold">No questions yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Click Generate above to create a tailored interview prep deck.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="practice" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <TabsList>
              <TabsTrigger value="practice">Practice Mode</TabsTrigger>
              <TabsTrigger value="bank">All Questions ({questions.length})</TabsTrigger>
            </TabsList>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span>
                Completed: <strong className="text-foreground">{completedCount}/{questions.length}</strong>
              </span>
              <Progress value={progressPct} className="w-28" />
            </div>
          </div>

          <TabsContent value="practice">
            {activeQ && (
              <Card>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="default" className="capitalize">
                        {activeQ.category.replace("_", " ")}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Question {practiceIdx + 1} of {questions.length}
                      </span>
                      {feedbackMap[activeQ.id] && (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" />
                          Practiced
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-xl leading-snug">
                      {activeQ.question}
                    </CardTitle>
                    <CardDescription>{activeQ.whyAsked}</CardDescription>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      disabled={practiceIdx === 0}
                      onClick={() => setPracticeIdx((i) => Math.max(0, i - 1))}
                      aria-label="Previous question"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      disabled={practiceIdx === questions.length - 1}
                      onClick={() =>
                        setPracticeIdx((i) => Math.min(questions.length - 1, i + 1))
                      }
                      aria-label="Next question"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                    <div className="rounded-xl border border-border bg-background p-3.5">
                      <p className="font-semibold text-foreground mb-1">
                        Suggested structure
                      </p>
                      <p className="text-muted-foreground">{activeQ.answerStructure}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3.5">
                      <p className="font-semibold text-foreground mb-1">
                        Relevant resume evidence
                      </p>
                      <p className="text-muted-foreground">{activeQ.resumeEvidence}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="practice-answer">Your practice answer</Label>
                    <Textarea
                      id="practice-answer"
                      rows={6}
                      value={answers[activeQ.id] || ""}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [activeQ.id]: e.target.value,
                        }))
                      }
                      placeholder="Draft how you would answer this question in a live interview…"
                    />
                    <div className="flex justify-end">
                      <Button onClick={handleEvaluate} disabled={evaluating}>
                        {evaluating ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        Evaluate My Answer
                      </Button>
                    </div>
                  </div>

                  {feedbackMap[activeQ.id] && (
                    <div className="rounded-xl border border-primary/25 bg-primary/5 p-5 space-y-4">
                      <div className="flex flex-wrap items-center gap-6">
                        <div>
                          <p className="text-xs text-muted-foreground">Clarity</p>
                          <p className="text-2xl font-bold text-foreground tabular-nums">
                            {feedbackMap[activeQ.id].clarityScore}/100
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Relevance</p>
                          <p className="text-2xl font-bold text-foreground tabular-nums">
                            {feedbackMap[activeQ.id].relevanceScore}/100
                          </p>
                        </div>
                      </div>
                      <p className="text-sm text-body">
                        {feedbackMap[activeQ.id].structureFeedback}
                      </p>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                        <div>
                          <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                            Strengths
                          </p>
                          <ul className="space-y-1 list-disc pl-4 text-body">
                            {feedbackMap[activeQ.id].strengths.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold text-amber-700 dark:text-amber-400 mb-1">
                            To strengthen
                          </p>
                          <ul className="space-y-1 list-disc pl-4 text-body">
                            {feedbackMap[activeQ.id].improvements.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="bank" className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {questions.map((q, idx) => (
              <Card key={q.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="capitalize">
                      {q.category.replace("_", " ")}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setPracticeIdx(idx);
                      }}
                    >
                      #{idx + 1}
                    </Button>
                  </div>
                  <CardTitle className="text-base leading-snug">{q.question}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-muted-foreground">
                  <p>{q.whyAsked}</p>
                  {q.tips.length > 0 && (
                    <ul className="list-disc pl-4 space-y-1 text-body">
                      {q.tips.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
