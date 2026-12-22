"use client";

import * as React from "react";
import { PLANS } from "@/constants";
import {
  getInitialDemoState,
  loadDemoState,
  resetDemoState,
  saveDemoState,
  type DemoStoreState,
} from "@/lib/demo/demo-store";
import { createClient } from "@/lib/supabase/client";
import { generateId, getCurrentBillingPeriod } from "@/lib/utils";
import type {
  AnalysisRecord,
  CoverLetterRecord,
  InterviewSessionRecord,
  JobMatchRecord,
  NotificationRecord,
  PlanId,
  Profile,
  ResumeRecord,
  SubscriptionRecord,
  UsageRecord,
} from "@/types";

interface AppDataContextValue {
  demoMode: boolean;
  aiConfigured: boolean;
  stripeConfigured: boolean;
  loading: boolean;
  profile: Profile | null;
  plan: PlanId;
  subscription: SubscriptionRecord | null;
  resumes: ResumeRecord[];
  analyses: AnalysisRecord[];
  jobMatches: JobMatchRecord[];
  coverLetters: CoverLetterRecord[];
  interviewSessions: InterviewSessionRecord[];
  notifications: NotificationRecord[];
  usageRecords: UsageRecord[];
  analysesUsedThisMonth: number;
  analysesLimit: number;
  refresh: () => Promise<void>;
  resetDemo: () => void;
  updateProfileLocal: (patch: Partial<Profile>) => Promise<void>;
  saveResumeLocal: (resume: ResumeRecord) => void;
  deleteResumeLocal: (id: string) => Promise<void>;
  renameResumeLocal: (id: string, title: string) => Promise<void>;
  duplicateResumeLocal: (id: string) => Promise<ResumeRecord | null>;
  saveAnalysisLocal: (analysis: AnalysisRecord) => void;
  deleteAnalysisLocal: (id: string) => Promise<void>;
  toggleIssueResolvedLocal: (analysisId: string, issueId: string) => Promise<void>;
  updateBeforeAfterStatusLocal: (
    analysisId: string,
    itemId: string,
    status: "pending" | "accepted" | "rejected"
  ) => void;
  saveJobMatchLocal: (match: JobMatchRecord) => void;
  saveCoverLetterLocal: (letter: CoverLetterRecord) => Promise<void>;
  deleteCoverLetterLocal: (id: string) => Promise<void>;
  saveInterviewSessionLocal: (session: InterviewSessionRecord) => void;
  markAllNotificationsRead: () => Promise<void>;
}

const AppDataContext = React.createContext<AppDataContextValue | null>(null);

const hasSupabaseClientEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [demoMode, setDemoMode] = React.useState(!hasSupabaseClientEnv);
  const [aiConfigured, setAiConfigured] = React.useState(false);
  const [stripeConfigured, setStripeConfigured] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  const [demoState, setDemoState] = React.useState<DemoStoreState>(getInitialDemoState);
  const [liveProfile, setLiveProfile] = React.useState<Profile | null>(null);
  const [liveSub, setLiveSub] = React.useState<SubscriptionRecord | null>(null);
  const [liveResumes, setLiveResumes] = React.useState<ResumeRecord[]>([]);
  const [liveAnalyses, setLiveAnalyses] = React.useState<AnalysisRecord[]>([]);
  const [liveJobMatches, setLiveJobMatches] = React.useState<JobMatchRecord[]>([]);
  const [liveCoverLetters, setLiveCoverLetters] = React.useState<CoverLetterRecord[]>([]);
  const [liveInterviews, setLiveInterviews] = React.useState<InterviewSessionRecord[]>([]);
  const [liveNotifications, setLiveNotifications] = React.useState<NotificationRecord[]>([]);
  const [liveUsage, setLiveUsage] = React.useState<UsageRecord[]>([]);

  const persistDemo = React.useCallback((updater: (prev: DemoStoreState) => DemoStoreState) => {
    setDemoState((prev) => {
      const next = updater(prev);
      saveDemoState(next);
      return next;
    });
  }, []);

  const refresh = React.useCallback(async () => {
    try {
      const statusRes = await fetch("/api/status", { cache: "no-store" });
      if (statusRes.ok) {
        const status = await statusRes.json();
        setAiConfigured(Boolean(status.aiConfigured));
        setStripeConfigured(Boolean(status.stripeConfigured));
        setDemoMode(Boolean(status.demoMode));
      }
    } catch {
      // Keep default client state
    }

    if (!hasSupabaseClientEnv) {
      setDemoState(loadDemoState());
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLiveProfile(null);
        setLoading(false);
        return;
      }

      const [
        profRes,
        subRes,
        resumesRes,
        analysesRes,
        matchesRes,
        lettersRes,
        intRes,
        notifRes,
        usageRes,
      ] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("subscriptions").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("resumes").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
        supabase.from("analyses").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("job_matches").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("cover_letters").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
        supabase.from("interview_sessions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(25),
        supabase.from("usage_records").select("*").eq("user_id", user.id),
      ]);

      const resumesData = (resumesRes.data || []) as ResumeRecord[];
      const analysesData = ((analysesRes.data || []) as AnalysisRecord[]).map((a) => ({
        ...a,
        resume_title:
          a.resume_title ||
          resumesData.find((r) => r.id === a.resume_id)?.title ||
          "Resume",
      }));

      const enrichedResumes = resumesData.map((r) => {
        const latest = analysesData.find((a) => a.resume_id === r.id);
        return {
          ...r,
          latest_score: latest?.overall_score ?? null,
          version_number: 1,
        };
      });

      setLiveProfile((profRes.data as Profile) || null);
      setLiveSub((subRes.data as SubscriptionRecord) || null);
      setLiveResumes(enrichedResumes);
      setLiveAnalyses(analysesData);
      setLiveJobMatches((matchesRes.data || []) as JobMatchRecord[]);
      setLiveCoverLetters((lettersRes.data || []) as CoverLetterRecord[]);
      setLiveInterviews((intRes.data || []) as InterviewSessionRecord[]);
      setLiveNotifications((notifRes.data || []) as NotificationRecord[]);
      setLiveUsage((usageRes.data || []) as UsageRecord[]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const plan: PlanId = demoMode
    ? demoState.plan
    : liveSub && (liveSub.status === "active" || liveSub.status === "trialing")
    ? liveSub.plan
    : "free";

  const { periodStart } = getCurrentBillingPeriod();
  const analysesUsedThisMonth = demoMode
    ? demoState.usageCount
    : liveUsage.find(
        (u) => u.feature === "analysis" && u.period_start.slice(0, 7) === periodStart.slice(0, 7)
      )?.usage_count ?? 0;
  const analysesLimit = (PLANS[plan] ?? PLANS.free).limits.analysis;

  const updateProfileLocal = React.useCallback(
    async (patch: Partial<Profile>) => {
      if (demoMode) {
        persistDemo((prev) => ({
          ...prev,
          profile: { ...prev.profile, ...patch, updated_at: new Date().toISOString() },
        }));
        return;
      }
      if (!liveProfile) return;
      const supabase = createClient();
      const { data } = await supabase
        .from("profiles")
        .update(patch)
        .eq("id", liveProfile.id)
        .select("*")
        .single();
      if (data) setLiveProfile(data as Profile);
    },
    [demoMode, liveProfile, persistDemo]
  );

  const saveResumeLocal = React.useCallback(
    (resume: ResumeRecord) => {
      if (demoMode) {
        persistDemo((prev) => {
          const exists = prev.resumes.some((r) => r.id === resume.id);
          return {
            ...prev,
            resumes: exists
              ? prev.resumes.map((r) => (r.id === resume.id ? resume : r))
              : [resume, ...prev.resumes],
          };
        });
        return;
      }
      setLiveResumes((prev) => {
        const exists = prev.some((r) => r.id === resume.id);
        return exists
          ? prev.map((r) => (r.id === resume.id ? resume : r))
          : [resume, ...prev];
      });
    },
    [demoMode, persistDemo]
  );

  const deleteResumeLocal = React.useCallback(
    async (id: string) => {
      if (demoMode) {
        persistDemo((prev) => ({
          ...prev,
          resumes: prev.resumes.filter((r) => r.id !== id),
          analyses: prev.analyses.filter((a) => a.resume_id !== id),
        }));
        return;
      }
      const supabase = createClient();
      const target = liveResumes.find((r) => r.id === id);
      if (target?.file_path) {
        await supabase.storage.from("resumes").remove([target.file_path]);
      }
      await supabase.from("resumes").delete().eq("id", id);
      setLiveResumes((prev) => prev.filter((r) => r.id !== id));
      setLiveAnalyses((prev) => prev.filter((a) => a.resume_id !== id));
    },
    [demoMode, liveResumes, persistDemo]
  );

  const renameResumeLocal = React.useCallback(
    async (id: string, title: string) => {
      if (demoMode) {
        persistDemo((prev) => ({
          ...prev,
          resumes: prev.resumes.map((r) =>
            r.id === id ? { ...r, title, updated_at: new Date().toISOString() } : r
          ),
        }));
        return;
      }
      const supabase = createClient();
      await supabase.from("resumes").update({ title }).eq("id", id);
      setLiveResumes((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, title, updated_at: new Date().toISOString() } : r
        )
      );
    },
    [demoMode, persistDemo]
  );

  const duplicateResumeLocal = React.useCallback(
    async (id: string): Promise<ResumeRecord | null> => {
      const source = (demoMode ? demoState.resumes : liveResumes).find((r) => r.id === id);
      if (!source) return null;
      if (demoMode) {
        const copy: ResumeRecord = {
          ...source,
          id: generateId("demo-resume"),
          title: `${source.title} (Copy)`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          version_number: 1,
        };
        persistDemo((prev) => ({ ...prev, resumes: [copy, ...prev.resumes] }));
        return copy;
      }
      const supabase = createClient();
      const { data } = await supabase
        .from("resumes")
        .insert({
          user_id: source.user_id,
          title: `${source.title} (Copy)`,
          file_type: source.file_type,
          file_size: source.file_size,
          extracted_text: source.extracted_text,
          structured_content: source.structured_content,
          template: source.template,
        })
        .select("*")
        .single();
      if (data) {
        const row = data as ResumeRecord;
        setLiveResumes((prev) => [row, ...prev]);
        return row;
      }
      return null;
    },
    [demoMode, demoState.resumes, liveResumes, persistDemo]
  );

  const saveAnalysisLocal = React.useCallback(
    (analysis: AnalysisRecord) => {
      if (demoMode) {
        persistDemo((prev) => ({
          ...prev,
          analyses: [analysis, ...prev.analyses],
          usageCount: prev.usageCount + 1,
        }));
        return;
      }
      setLiveAnalyses((prev) => [analysis, ...prev]);
    },
    [demoMode, persistDemo]
  );

  const deleteAnalysisLocal = React.useCallback(
    async (id: string) => {
      if (demoMode) {
        persistDemo((prev) => ({
          ...prev,
          analyses: prev.analyses.filter((a) => a.id !== id),
        }));
        return;
      }
      const supabase = createClient();
      await supabase.from("analyses").delete().eq("id", id);
      setLiveAnalyses((prev) => prev.filter((a) => a.id !== id));
    },
    [demoMode, persistDemo]
  );

  const toggleIssueResolvedLocal = React.useCallback(
    async (analysisId: string, issueId: string) => {
      const updateList = (list: AnalysisRecord[]) =>
        list.map((a) => {
          if (a.id !== analysisId) return a;
          const issues = a.analysis_result.issues.map((i) =>
            i.id === issueId ? { ...i, resolved: !i.resolved } : i
          );
          return {
            ...a,
            analysis_result: { ...a.analysis_result, issues },
          };
        });

      if (demoMode) {
        persistDemo((prev) => ({ ...prev, analyses: updateList(prev.analyses) }));
        return;
      }
      const nextList = updateList(liveAnalyses);
      setLiveAnalyses(nextList);
      const target = nextList.find((a) => a.id === analysisId);
      if (target) {
        const supabase = createClient();
        await supabase
          .from("analyses")
          .update({ analysis_result: target.analysis_result })
          .eq("id", analysisId);
      }
    },
    [demoMode, liveAnalyses, persistDemo]
  );

  const updateBeforeAfterStatusLocal = React.useCallback(
    (
      analysisId: string,
      itemId: string,
      status: "pending" | "accepted" | "rejected"
    ) => {
      const updateList = (list: AnalysisRecord[]) =>
        list.map((a) => {
          if (a.id !== analysisId) return a;
          return {
            ...a,
            analysis_result: {
              ...a.analysis_result,
              beforeAfter: a.analysis_result.beforeAfter.map((b) =>
                b.id === itemId ? { ...b, status } : b
              ),
            },
          };
        });

      if (demoMode) {
        persistDemo((prev) => ({ ...prev, analyses: updateList(prev.analyses) }));
      } else {
        setLiveAnalyses(updateList);
      }
    },
    [demoMode, persistDemo]
  );

  const saveJobMatchLocal = React.useCallback(
    (match: JobMatchRecord) => {
      if (demoMode) {
        persistDemo((prev) => ({ ...prev, jobMatches: [match, ...prev.jobMatches] }));
        return;
      }
      setLiveJobMatches((prev) => [match, ...prev]);
    },
    [demoMode, persistDemo]
  );

  const saveCoverLetterLocal = React.useCallback(
    async (letter: CoverLetterRecord) => {
      if (demoMode) {
        persistDemo((prev) => {
          const exists = prev.coverLetters.some((c) => c.id === letter.id);
          return {
            ...prev,
            coverLetters: exists
              ? prev.coverLetters.map((c) => (c.id === letter.id ? letter : c))
              : [letter, ...prev.coverLetters],
          };
        });
        return;
      }
      const supabase = createClient();
      await supabase
        .from("cover_letters")
        .update({ content: letter.content })
        .eq("id", letter.id);
      setLiveCoverLetters((prev) => {
        const exists = prev.some((c) => c.id === letter.id);
        return exists
          ? prev.map((c) => (c.id === letter.id ? letter : c))
          : [letter, ...prev];
      });
    },
    [demoMode, persistDemo]
  );

  const deleteCoverLetterLocal = React.useCallback(
    async (id: string) => {
      if (demoMode) {
        persistDemo((prev) => ({
          ...prev,
          coverLetters: prev.coverLetters.filter((c) => c.id !== id),
        }));
        return;
      }
      const supabase = createClient();
      await supabase.from("cover_letters").delete().eq("id", id);
      setLiveCoverLetters((prev) => prev.filter((c) => c.id !== id));
    },
    [demoMode, persistDemo]
  );

  const saveInterviewSessionLocal = React.useCallback(
    (session: InterviewSessionRecord) => {
      if (demoMode) {
        persistDemo((prev) => {
          const exists = prev.interviewSessions.some((s) => s.id === session.id);
          return {
            ...prev,
            interviewSessions: exists
              ? prev.interviewSessions.map((s) => (s.id === session.id ? session : s))
              : [session, ...prev.interviewSessions],
          };
        });
        return;
      }
      setLiveInterviews((prev) => {
        const exists = prev.some((s) => s.id === session.id);
        return exists
          ? prev.map((s) => (s.id === session.id ? session : s))
          : [session, ...prev];
      });
    },
    [demoMode, persistDemo]
  );

  const markAllNotificationsRead = React.useCallback(async () => {
    if (demoMode) {
      persistDemo((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, is_read: true })),
      }));
      return;
    }
    const supabase = createClient();
    const unreadIds = liveNotifications.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length > 0) {
      await supabase.from("notifications").update({ is_read: true }).in("id", unreadIds);
    }
    setLiveNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }, [demoMode, liveNotifications, persistDemo]);

  const resetDemo = React.useCallback(() => {
    setDemoState(resetDemoState());
  }, []);

  const value: AppDataContextValue = {
    demoMode,
    aiConfigured,
    stripeConfigured,
    loading,
    profile: demoMode ? demoState.profile : liveProfile,
    plan,
    subscription: demoMode ? null : liveSub,
    resumes: demoMode ? demoState.resumes : liveResumes,
    analyses: demoMode ? demoState.analyses : liveAnalyses,
    jobMatches: demoMode ? demoState.jobMatches : liveJobMatches,
    coverLetters: demoMode ? demoState.coverLetters : liveCoverLetters,
    interviewSessions: demoMode ? demoState.interviewSessions : liveInterviews,
    notifications: demoMode ? demoState.notifications : liveNotifications,
    usageRecords: demoMode ? [] : liveUsage,
    analysesUsedThisMonth,
    analysesLimit,
    refresh,
    resetDemo,
    updateProfileLocal,
    saveResumeLocal,
    deleteResumeLocal,
    renameResumeLocal,
    duplicateResumeLocal,
    saveAnalysisLocal,
    deleteAnalysisLocal,
    toggleIssueResolvedLocal,
    updateBeforeAfterStatusLocal,
    saveJobMatchLocal,
    saveCoverLetterLocal,
    deleteCoverLetterLocal,
    saveInterviewSessionLocal,
    markAllNotificationsRead,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = React.useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData must be used inside AppDataProvider");
  return ctx;
}
