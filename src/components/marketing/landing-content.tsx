"use client";

import * as React from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  FileSearch,
  FileText,
  MessageSquareText,
  PenLine,
  ShieldCheck,
  Sparkles,
  Target,
  Upload,
  Wand2,
} from "lucide-react";
import { PLANS } from "@/constants";
import { SpotlightCard } from "@/components/shared/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/overlays";
import { cn } from "@/lib/utils";

const FAQ_ITEMS = [
  {
    q: "How does ResumeLens work?",
    a: "Upload a PDF or DOCX resume (or paste text directly), optionally add a target job description, and ResumeLens extracts the document text server-side. Our AI evaluates clarity, formatting, ATS structure, skills, and role alignment, then computes your final weighted score deterministically on the server.",
  },
  {
    q: "Is my resume data private?",
    a: "Yes. Uploaded documents are stored in a private Supabase Storage bucket secured with Row Level Security so only your authenticated account can read or delete them. We strip sensitive number patterns before sending text to the configured AI provider and never sell or repurpose your resume.",
  },
  {
    q: "What is an ATS score?",
    a: "An Applicant Tracking System (ATS) score estimates how cleanly common parsing software can read headings, contact details, dates, and relevant keywords. It is strictly an advisory estimate and does not guarantee how any specific employer's hiring software evaluates an application.",
  },
  {
    q: "What file formats are supported?",
    a: "You can upload text-based PDF and DOCX files up to 5 MB, or paste your resume text directly. Password-protected PDFs and image-only scanned PDFs are detected automatically with helpful recovery guidance.",
  },
  {
    q: "Can I use ResumeLens for free?",
    a: "Yes. The Free plan includes 3 resume analyses per month, basic scoring, basic job matching, limited AI rewrites, and clean PDF exports with no credit card required.",
  },
  {
    q: "Can I delete my uploaded resume?",
    a: "Yes. You can delete individual resumes, individual analysis reports, all resume data at once, or permanently delete your entire account — including stored document files — from your Settings page.",
  },
  {
    q: "Can I cancel my subscription?",
    a: "Yes. Paid subscriptions can be upgraded, downgraded, or canceled anytime through the Stripe Customer Portal from your Subscription settings.",
  },
];

const BEFORE_AFTER_EXAMPLES = [
  {
    section: "Work Experience",
    label: "Ownership & clarity",
    original:
      "Worked on frontend performance profiling, reducing redundant re-renders in large data tables.",
    improved:
      "Profiled frontend performance to reduce redundant re-renders in large data tables.",
    note: "Replaces passive phrasing with a direct action verb while claiming only what the original line says.",
  },
  {
    section: "Professional Summary",
    label: "Specificity over buzzwords",
    original:
      "Frontend engineer with 6 years of experience designing and shipping accessible, high-throughput TypeScript and React web applications for B2B SaaS products.",
    improved:
      "Frontend engineer with 6 years of experience designing and shipping accessible TypeScript and React web applications for B2B SaaS products.",
    note: "Removes the unsubstantiated 'high-throughput' qualifier without adding technologies or claims not in the original line.",
  },
];

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function LandingPageContent() {
  const [compareMode, setCompareMode] = React.useState<"both" | "before" | "after">("both");
  const [billing, setBilling] = React.useState<"monthly" | "yearly">("monthly");

  const heroRef = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroY = useTransform(heroScroll, [0, 1], [0, 72]);
  const heroOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.18]);
  const heroScale = useTransform(heroScroll, [0, 1], [1, 0.94]);

  return (
    <div className="relative overflow-x-clip">
      {/* Live Scroll Progress Ribbon */}
      <motion.div
        aria-hidden="true"
        className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left"
        style={{
          scaleX: smoothProgress,
          background:
            "linear-gradient(90deg, #F59E0B 0%, #F43F5E 52%, #9333EA 100%)",
        }}
      />

      {/* HERO */}
      <section
        ref={heroRef}
        className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center py-16 sm:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-grid-subtle [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)] opacity-55"
        />

        <motion.div
          style={{ y: heroY, opacity: heroOpacity, scale: heroScale }}
          className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 will-change-transform"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
            className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-white/30 bg-surface px-6 py-14 text-center sm:px-14 sm:py-20"
          >
            {/* Subtle animated specular top sheen across hero glass */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                background:
                  "linear-gradient(110deg, transparent 25%, rgba(255,255,255,0.22) 45%, transparent 65%)",
              }}
              animate={{ x: ["-100%", "140%"] }}
              transition={{
                duration: 7,
                repeat: Infinity,
                repeatDelay: 4,
                ease: "easeInOut",
              }}
            />

            <div className="relative z-10">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT_EXPO }}
                className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md shadow-subtle"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#ffd6a5] animate-pulse" />
                AI-powered career assistant
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.14, ease: EASE_OUT_EXPO }}
                className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08] drop-shadow-sm"
              >
                Turn your resume into{" "}
                <span className="bg-gradient-to-r from-[#ffd6a5] via-[#ffe8d6] to-[#fbcfe8] bg-clip-text text-transparent">
                  your strongest advantage.
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.22, ease: EASE_OUT_EXPO }}
                className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed"
              >
                Analyze your resume, discover missing skills, and get personalized AI suggestions to improve your next job application.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.3, ease: EASE_OUT_EXPO }}
                className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
              >
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Button asChild size="lg" className="w-full sm:w-auto shimmer-btn">
                    <Link href="/analyze">
                      Analyze My Resume
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                    <Link href="/reports/demo-analysis-latest">
                      View Sample Report
                    </Link>
                  </Button>
                </motion.div>
              </motion.div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.42 }}
                className="mt-5 text-xs text-muted-foreground"
              >
                No credit card required &bull; 3 free analyses per month
              </motion.p>
            </div>
          </motion.div>
        </motion.div>

        {/* Subtle animated scroll indicator */}
        <motion.a
          href="#features"
          aria-label="Scroll to features"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, y: [0, 7, 0] }}
          transition={{
            opacity: { delay: 0.65, duration: 0.5 },
            y: { duration: 2.2, repeat: Infinity, ease: "easeInOut" },
          }}
          className="mt-8 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs text-white/85 backdrop-blur-md hover:bg-white/20 transition-colors"
        >
          <span>Explore features</span>
          <ChevronDown className="h-3.5 w-3.5" />
        </motion.a>
      </section>

      {/* FEATURES BENTO GRID */}
      <section id="features" className="border-t border-white/20 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Features
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Everything you need to refine every application.
            </h2>
            <p className="mt-3 text-base text-muted-foreground leading-relaxed">
              Six focused workflows designed to keep your resume accurate, scannable, and aligned with the role you want.
            </p>
          </motion.div>

          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: FileSearch,
                title: "AI Resume Analysis",
                desc: "Evidence-grounded reviews across six weighted categories with prioritized, actionable issues.",
                span: "lg:col-span-2",
                visual: (
                  <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
                    {[
                      { k: "ATS", v: 88, c: "from-sky-300 to-indigo-300" },
                      { k: "Content", v: 82, c: "from-amber-300 to-rose-300" },
                      { k: "Formatting", v: 90, c: "from-emerald-300 to-teal-300" },
                    ].map((x, idx) => (
                      <div
                        key={x.k}
                        className="rounded-lg border border-white/20 bg-white/10 p-3 space-y-2"
                      >
                        <p className="text-[11px] text-muted-foreground">{x.k}</p>
                        <p className="text-xl font-bold tabular-nums text-white">{x.v}</p>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${x.v}%` }}
                            viewport={{ once: true, amount: "some" }}
                            transition={{
                              duration: 0.9,
                              delay: 0.15 + idx * 0.1,
                              ease: EASE_OUT_EXPO,
                            }}
                            className={cn("h-full rounded-full bg-gradient-to-r", x.c)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ),
              },
              {
                icon: ShieldCheck,
                title: "ATS Compatibility Check",
                desc: "Spot section heading gaps, parsing risks, and formatting habits that slow automated screening.",
                span: "",
                visual: (
                  <div className="mt-6 space-y-2.5 rounded-xl border border-white/20 bg-white/10 p-4 text-xs backdrop-blur-md">
                    {["Standard headings", "Clean reading order", "Consistent dates"].map((item, i) => (
                      <motion.div
                        key={item}
                        initial={{ opacity: 0, x: -10 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true, amount: "some" }}
                        transition={{ duration: 0.4, delay: 0.2 + i * 0.08 }}
                        className="flex items-center gap-2 text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                        <span>{item}</span>
                      </motion.div>
                    ))}
                  </div>
                ),
              },
              {
                icon: Target,
                title: "Job Description Matching",
                desc: "Compare every job requirement side-by-side against direct evidence in your resume.",
                span: "",
                visual: (
                  <div className="mt-6 flex flex-wrap gap-2 rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
                    <Badge variant="success">Matched</Badge>
                    <Badge variant="warning">Partial</Badge>
                    <Badge variant="destructive">Not Evidenced</Badge>
                  </div>
                ),
              },
              {
                icon: PenLine,
                title: "AI Resume Rewriter",
                desc: "Split-screen editor with four original templates, live preview, contextual AI actions, and clean PDF export.",
                span: "",
                visual: (
                  <div className="mt-6 space-y-2 rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
                    <motion.div
                      animate={{ width: ["60%", "78%", "60%"] }}
                      transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                      className="h-2 rounded-full bg-gradient-to-r from-[#ffd6a5] to-[#fbcfe8]"
                    />
                    <div className="h-2 w-full rounded-full bg-white/25" />
                    <div className="h-2 w-5/6 rounded-full bg-white/15" />
                    <div className="pt-1 flex gap-1.5">
                      <span className="text-[10px] rounded-full border border-white/25 bg-white/15 px-2 py-0.5 text-white font-medium">
                        Action verbs
                      </span>
                      <span className="text-[10px] rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-muted-foreground">
                        Concise
                      </span>
                    </div>
                  </div>
                ),
              },
              {
                icon: FileText,
                title: "Cover Letter Generator",
                desc: "Draft tailored letters in five tones grounded solely in facts you supply, ready to export as PDF.",
                span: "",
                visual: (
                  <div className="mt-6 flex flex-wrap gap-1.5 rounded-xl border border-white/20 bg-white/10 p-4 text-[11px] backdrop-blur-md">
                    {["Professional", "Friendly", "Confident", "Formal"].map((t) => (
                      <span
                        key={t}
                        className="rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-white/90 transition-colors hover:bg-white/25"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                ),
              },
              {
                icon: MessageSquareText,
                title: "Interview Preparation",
                desc: "Role-specific questions with resume evidence cues and an interactive Practice Mode with structured feedback.",
                span: "md:col-span-2 lg:col-span-3",
                visual: (
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-white/20 bg-white/10 p-4 text-xs backdrop-blur-md">
                    {[
                      { label: "Technical", note: "Tailored to your stack" },
                      { label: "Behavioral", note: "STAR structure prompts" },
                      { label: "Recruiter View", note: "AI first-pass scan simulation" },
                    ].map((c) => (
                      <motion.div
                        key={c.label}
                        whileHover={{ scale: 1.02 }}
                        transition={{ type: "spring", stiffness: 320, damping: 22 }}
                        className="rounded-xl border border-white/25 bg-white/10 p-3.5"
                      >
                        <p className="font-semibold text-white">{c.label}</p>
                        <p className="mt-1 text-muted-foreground">{c.note}</p>
                      </motion.div>
                    ))}
                  </div>
                ),
              },
            ].map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <SpotlightCard
                  key={feat.title}
                  delay={idx * 0.06}
                  className={cn("p-6", feat.span)}
                >
                  <div>
                    <motion.div
                      whileHover={{ rotate: 6, scale: 1.08 }}
                      transition={{ type: "spring", stiffness: 350, damping: 18 }}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-white/15 text-white shadow-subtle"
                    >
                      <Icon className="h-5 w-5" />
                    </motion.div>
                    <h3 className="mt-4 text-lg font-semibold text-white">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                  {feat.visual}
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="border-t border-white/20 bg-surface/50 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              How It Works
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              From raw draft to polished PDF in three steps.
            </h2>
          </motion.div>

          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: Upload,
                title: "Upload your resume",
                desc: "Drop a PDF or DOCX (up to 5 MB) or paste text directly. Optionally add a target role and job description.",
              },
              {
                step: "02",
                icon: Wand2,
                title: "Get intelligent AI analysis",
                desc: "Receive a deterministic weighted score, ATS parsing estimate, keyword gaps, and honest before/after suggestions.",
              },
              {
                step: "03",
                icon: Briefcase,
                title: "Improve and export your resume",
                desc: "Refine wording in the split-screen writer, pick an ATS-friendly template, and export clean selectable PDFs.",
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <SpotlightCard key={item.step} delay={idx * 0.1} className="p-6">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/30 bg-white/15 text-white">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-xs font-mono font-semibold text-primary">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* BEFORE & AFTER */}
      <section className="border-t border-white/20 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
            className="flex flex-col items-center gap-6 text-center"
          >
            <div className="mx-auto max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Truthful Rewriting
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Stronger writing. Zero invented metrics.
              </h2>
              <p className="mt-3 text-base text-muted-foreground">
                ResumeLens sharpens structure, clarity, and action verbs using only the facts you provide.
              </p>
            </div>

            {/* Sliding layoutId Pill Toggle */}
            <div className="relative inline-flex items-center rounded-xl border border-white/25 bg-white/10 p-1 backdrop-blur-md">
              {(["both", "before", "after"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCompareMode(m)}
                  className={cn(
                    "relative z-10 rounded-lg px-4 py-1.5 text-xs font-medium capitalize transition-colors",
                    compareMode === m ? "text-white" : "text-white/75 hover:text-white"
                  )}
                >
                  {compareMode === m && (
                    <motion.span
                      layoutId="compare-mode-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-primary shadow-subtle"
                    />
                  )}
                  {m === "both" ? "Side by side" : m}
                </button>
              ))}
            </div>
          </motion.div>

          <div className="mx-auto mt-10 max-w-5xl space-y-5">
            {BEFORE_AFTER_EXAMPLES.map((ex, idx) => (
              <SpotlightCard key={ex.label} delay={idx * 0.08}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/20 bg-white/10 px-5 py-3">
                  <span className="text-xs font-semibold text-white">
                    {ex.section} — {ex.label}
                  </span>
                  <span className="text-xs text-muted-foreground">{ex.note}</span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={compareMode}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                    className={cn(
                      "grid grid-cols-1",
                      compareMode === "both" ? "md:grid-cols-2 md:divide-x divide-white/20" : ""
                    )}
                  >
                    {(compareMode === "both" || compareMode === "before") && (
                      <div className="p-5 sm:p-6">
                        <Badge variant="outline" className="mb-3">
                          Original
                        </Badge>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {ex.original}
                        </p>
                      </div>
                    )}
                    {(compareMode === "both" || compareMode === "after") && (
                      <div className="p-5 sm:p-6 bg-emerald-500/10">
                        <Badge variant="success" className="mb-3">
                          Improved
                        </Badge>
                        <p className="text-sm text-white leading-relaxed font-medium">
                          {ex.improved}
                        </p>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="border-t border-white/20 bg-surface/50 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Pricing
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Simple, transparent plans.
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Start free and upgrade only when your search calls for deeper tools.
            </p>

            {/* Sliding layoutId Billing Toggle */}
            <div className="relative mt-6 inline-flex items-center rounded-xl border border-white/25 bg-white/10 p-1 backdrop-blur-md">
              {(["monthly", "yearly"] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBilling(b)}
                  className={cn(
                    "relative z-10 inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-colors",
                    billing === b ? "text-white" : "text-white/75 hover:text-white"
                  )}
                >
                  {billing === b && (
                    <motion.span
                      layoutId="billing-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-primary shadow-subtle"
                    />
                  )}
                  <span>{b}</span>
                  {b === "yearly" && (
                    <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      Save 20%
                    </span>
                  )}
                </button>
              ))}
            </div>
          </motion.div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {(["free", "pro", "premium"] as const).map((id, idx) => {
              const p = PLANS[id];
              const price =
                billing === "monthly" ? p.monthlyPrice : p.yearlyMonthlyEquivalent;

              return (
                <div key={id} className="relative pt-3">
                  {p.recommended && (
                    <Badge className="absolute -top-0 left-6 z-20 bg-primary text-white border-white/40">
                      Recommended
                    </Badge>
                  )}
                  <SpotlightCard
                    delay={idx * 0.08}
                    className={cn(
                      "h-full p-7",
                      p.recommended && "border-white/55 ring-1 ring-white/35"
                    )}
                  >
                    <div>
                      <h3 className="text-lg font-semibold text-white">{p.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>

                      <div className="mt-6 flex items-baseline gap-1">
                        <AnimatePresence mode="wait">
                          <motion.span
                            key={`${id}-${billing}`}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.22 }}
                            className="text-4xl font-bold tracking-tight text-white tabular-nums"
                          >
                            ${price === 0 ? "0" : billing === "monthly" ? price : price.toFixed(2)}
                          </motion.span>
                        </AnimatePresence>
                        <span className="text-sm text-muted-foreground">/month</span>
                      </div>
                      {billing === "yearly" && p.yearlyPrice > 0 && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Billed ${p.yearlyPrice} annually
                        </p>
                      )}

                      <ul className="mt-6 space-y-3 text-sm">
                        {p.features.map((f) => (
                          <li key={f} className="flex items-start gap-2.5">
                            <Check className="h-4 w-4 shrink-0 text-[#ffd6a5] mt-0.5" />
                            <span className="text-muted-foreground">{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8">
                      <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                        <Button
                          asChild
                          variant={p.recommended ? "default" : "outline"}
                          className="w-full"
                          size="lg"
                        >
                          <Link href={id === "free" ? "/sign-up" : `/subscription?plan=${id}`}>
                            {id === "free" ? "Start Free" : `Choose ${p.name}`}
                          </Link>
                        </Button>
                      </motion.div>
                    </div>
                  </SpotlightCard>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-white/20 py-20 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
            className="text-center mb-10"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              FAQ
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Frequently asked questions
            </h2>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.6, delay: 0.08, ease: EASE_OUT_EXPO }}
            className="rounded-2xl border border-white/30 bg-surface px-6 shadow-card"
          >
            <Accordion type="single" collapsible>
              {FAQ_ITEMS.map((item, idx) => (
                <AccordionItem key={item.q} value={`faq-${idx}`}>
                  <AccordionTrigger>{item.q}</AccordionTrigger>
                  <AccordionContent>{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="border-t border-white/20 bg-surface/50 py-20 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <SpotlightCard className="px-6 py-12 text-center sm:px-12 sm:py-16">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Ready to improve your next application?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
                Upload your resume in seconds and get clear, honest, structured feedback tailored to your target role.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Button asChild size="lg" className="shimmer-btn">
                    <Link href="/analyze">
                      Analyze My Resume Free
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Button asChild variant="outline" size="lg">
                    <Link href="/reports/demo-analysis-latest">Explore Sample Report</Link>
                  </Button>
                </motion.div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>
    </div>
  );
}
