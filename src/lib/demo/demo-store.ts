"use client";

import {
  SAMPLE_ANALYSES,
  SAMPLE_COVER_LETTERS,
  SAMPLE_INTERVIEW_SESSIONS,
  SAMPLE_JOB_MATCHES,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_PROFILE,
  SAMPLE_RESUMES,
} from "./sample-data";
import type {
  AnalysisRecord,
  CoverLetterRecord,
  InterviewSessionRecord,
  JobMatchRecord,
  NotificationRecord,
  PlanId,
  Profile,
  ResumeRecord,
} from "@/types";

export interface DemoStoreState {
  profile: Profile;
  plan: PlanId;
  resumes: ResumeRecord[];
  analyses: AnalysisRecord[];
  jobMatches: JobMatchRecord[];
  coverLetters: CoverLetterRecord[];
  interviewSessions: InterviewSessionRecord[];
  notifications: NotificationRecord[];
  usageCount: number;
}

const STORAGE_KEY = "resumelens_demo_state_v1";

export function getInitialDemoState(): DemoStoreState {
  return {
    profile: SAMPLE_PROFILE,
    plan: "pro",
    resumes: SAMPLE_RESUMES,
    analyses: SAMPLE_ANALYSES,
    jobMatches: SAMPLE_JOB_MATCHES,
    coverLetters: SAMPLE_COVER_LETTERS,
    interviewSessions: SAMPLE_INTERVIEW_SESSIONS,
    notifications: SAMPLE_NOTIFICATIONS,
    usageCount: 3,
  };
}

export function loadDemoState(): DemoStoreState {
  if (typeof window === "undefined") return getInitialDemoState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialDemoState();
    const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
    return {
      ...getInitialDemoState(),
      ...parsed,
    };
  } catch {
    return getInitialDemoState();
  }
}

export function saveDemoState(state: DemoStoreState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota failures
  }
}

export function resetDemoState(): DemoStoreState {
  const initial = getInitialDemoState();
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return initial;
}
