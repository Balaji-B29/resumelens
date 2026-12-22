"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Loader2,
  Plus,
  Redo2,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { ACCENT_COLORS, RESUME_TEMPLATES } from "@/constants";
import { useAppData } from "@/hooks/use-app-data";
import { SAMPLE_STRUCTURED_RESUME } from "@/lib/demo/sample-data";
import { rewriteTextLocally } from "@/lib/scoring/local-analyzer";
import {
  downloadBytesAsFile,
  generateResumePdfBytes,
} from "@/lib/document-processing/pdf-export";
import { cn, generateId, sanitizeFilename } from "@/lib/utils";
import type { ResumeTemplateId, StructuredResume } from "@/types";
import { ResumePreview } from "@/components/editor/resume-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/overlays";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/menus";

const AI_ACTIONS = [
  { id: "improve", label: "Improve writing" },
  { id: "grammar", label: "Fix grammar" },
  { id: "concise", label: "Make more concise" },
  { id: "professional", label: "More professional" },
  { id: "action_verbs", label: "Strengthen verbs" },
  { id: "readability", label: "Improve readability" },
  { id: "achievement", label: "Focus on outcomes" },
] as const;

function WriterInner() {
  const searchParams = useSearchParams();
  const { demoMode, aiConfigured, resumes, saveResumeLocal } = useAppData();

  const initialResume =
    resumes.find((r) => r.id === searchParams.get("resume")) ?? resumes[0] ?? null;

  const [activeId, setActiveId] = React.useState(
    initialResume?.id ?? generateId("resume")
  );
  const [title, setTitle] = React.useState(
    initialResume?.title ?? "Untitled Resume"
  );
  const [template, setTemplate] = React.useState<ResumeTemplateId>(
    initialResume?.template ?? "professional"
  );
  const [doc, setDoc] = React.useState<StructuredResume>(
    initialResume?.structured_content ?? SAMPLE_STRUCTURED_RESUME
  );
  const [skillsInput, setSkillsInput] = React.useState(
    (initialResume?.structured_content ?? SAMPLE_STRUCTURED_RESUME).skills.join(", ")
  );
  const [languagesInput, setLanguagesInput] = React.useState(
    (initialResume?.structured_content ?? SAMPLE_STRUCTURED_RESUME).languages.join(", ")
  );

  // Undo/Redo history
  const [past, setPast] = React.useState<StructuredResume[]>([]);
  const [future, setFuture] = React.useState<StructuredResume[]>([]);
  const [savedLabel, setSavedLabel] = React.useState("Saved");
  const [exporting, setExporting] = React.useState(false);

  // Contextual AI dialog
  const [aiOpen, setAiOpen] = React.useState(false);
  const [aiTargetText, setAiTargetText] = React.useState("");
  const [aiAction, setAiAction] = React.useState<(typeof AI_ACTIONS)[number]["id"]>("improve");
  const [aiSuggestion, setAiSuggestion] = React.useState<{
    rewritten: string;
    explanation: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = React.useState(false);
  const [applyCallback, setApplyCallback] = React.useState<((text: string) => void) | null>(null);

  const commit = React.useCallback(
    (updater: (prev: StructuredResume) => StructuredResume) => {
      setDoc((prev) => {
        setPast((p) => [...p.slice(-25), prev]);
        setFuture([]);
        setSavedLabel("Saving…");
        return updater(prev);
      });
    },
    []
  );

  // Autosave to local/demo store after gentle debounce
  React.useEffect(() => {
    const t = setTimeout(() => {
      saveResumeLocal({
        id: activeId,
        user_id: demoMode ? "demo-user-001" : "me",
        title,
        file_path: null,
        file_type: "text",
        file_size: JSON.stringify(doc).length,
        extracted_text: `${doc.contact.fullName}\n${doc.summary}\n${doc.skills.join(", ")}`,
        structured_content: doc,
        template,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        latest_score: initialResume?.latest_score ?? null,
        version_number: (initialResume?.version_number ?? 1),
      });
      setSavedLabel("Saved");
    }, 800);
    return () => clearTimeout(t);
  }, [doc, template, title, activeId, demoMode, saveResumeLocal, initialResume]);

  const handleUndo = () => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setFuture((f) => [doc, ...f]);
    setPast((p) => p.slice(0, -1));
    setDoc(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setPast((p) => [...p, doc]);
    setFuture((f) => f.slice(1));
    setDoc(next);
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const bytes = await generateResumePdfBytes(doc, template);
      downloadBytesAsFile(bytes, `${sanitizeFilename(title || doc.contact.fullName)}.pdf`);
      toast.success("Selectable PDF exported!");
    } catch {
      toast.error("Failed to generate PDF.");
    } finally {
      setExporting(false);
    }
  };

  const handleSaveNewVersion = () => {
    const newId = generateId("resume-v");
    setActiveId(newId);
    const nextTitle = title.includes("(v") ? `${title} Copy` : `${title} (v2)`;
    setTitle(nextTitle);
    saveResumeLocal({
      id: newId,
      user_id: demoMode ? "demo-user-001" : "me",
      title: nextTitle,
      file_path: null,
      file_type: "text",
      file_size: JSON.stringify(doc).length,
      extracted_text: `${doc.contact.fullName}\n${doc.summary}`,
      structured_content: doc,
      template,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      version_number: (initialResume?.version_number ?? 1) + 1,
    });
    toast.success("Saved as a new resume version.");
  };

  const openAiRewrite = (text: string, onApply: (revised: string) => void) => {
    setAiTargetText(text);
    setAiSuggestion(null);
    setApplyCallback(() => onApply);
    setAiOpen(true);
  };

  const runAiRewrite = async () => {
    if (!aiTargetText.trim()) return;
    if (!aiConfigured) {
      setAiSuggestion(rewriteTextLocally({ text: aiTargetText, action: aiAction }));
      return;
    }

    setAiLoading(true);
    try {
      const res = await fetch("/api/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: aiTargetText,
          action: aiAction,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "AI rewrite failed.");
        return;
      }
      setAiSuggestion({
        rewritten: data.result.rewritten,
        explanation: data.result.explanation,
      });
    } catch {
      toast.error("Network error calling AI rewriter.");
    } finally {
      setAiLoading(false);
    }
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= doc.sectionOrder.length) return;
    commit((prev) => {
      const order = [...prev.sectionOrder];
      const [item] = order.splice(index, 1);
      order.splice(target, 0, item);
      return { ...prev, sectionOrder: order };
    });
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-9 w-64 font-semibold"
            aria-label="Resume title"
          />
          <Badge variant="outline" className="text-[11px]">
            {savedLabel}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Undo"
            onClick={handleUndo}
            disabled={past.length === 0}
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Redo"
            onClick={handleRedo}
            disabled={future.length === 0}
          >
            <Redo2 className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={handleSaveNewVersion}>
            <Save className="h-4 w-4" />
            Save Version
          </Button>
          <Button size="sm" onClick={handleExportPdf} disabled={exporting}>
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Download PDF
          </Button>
        </div>
      </div>

      {/* Split-screen Editor */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* LEFT: Editable Form */}
        <div className="xl:col-span-6 space-y-4">
          <Tabs defaultValue="content">
            <TabsList>
              <TabsTrigger value="content">Content</TabsTrigger>
              <TabsTrigger value="design">Template &amp; Style</TabsTrigger>
              <TabsTrigger value="order">Section Order</TabsTrigger>
            </TabsList>

            <TabsContent value="content" className="space-y-4">
              {/* Contact */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Personal Details</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      ["fullName", "Full Name"],
                      ["headline", "Professional Headline"],
                      ["email", "Email"],
                      ["phone", "Phone"],
                      ["location", "Location"],
                      ["linkedin", "LinkedIn"],
                      ["website", "Portfolio / Website"],
                      ["github", "GitHub"],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field} className="space-y-1">
                      <Label className="text-xs">{label}</Label>
                      <Input
                        value={doc.contact[field]}
                        onChange={(e) =>
                          commit((prev) => ({
                            ...prev,
                            contact: { ...prev.contact, [field]: e.target.value },
                          }))
                        }
                        className="h-9 text-xs"
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Summary */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-sm">Professional Summary</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      openAiRewrite(doc.summary, (text) =>
                        commit((prev) => ({ ...prev, summary: text }))
                      )
                    }
                  >
                    <Wand2 className="h-3.5 w-3.5 text-primary" />
                    AI Rewrite
                  </Button>
                </CardHeader>
                <CardContent>
                  <Textarea
                    rows={4}
                    value={doc.summary}
                    onChange={(e) =>
                      commit((prev) => ({ ...prev, summary: e.target.value }))
                    }
                    className="text-xs leading-relaxed"
                  />
                </CardContent>
              </Card>

              {/* Experience */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-sm">Work Experience</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      commit((prev) => ({
                        ...prev,
                        experience: [
                          ...prev.experience,
                          {
                            id: generateId("exp"),
                            role: "Role Title",
                            company: "Company Name",
                            location: "",
                            startDate: "2024",
                            endDate: "Present",
                            current: true,
                            bullets: [""],
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add role
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {doc.experience.map((exp, ei) => (
                    <div
                      key={exp.id}
                      className="rounded-xl border border-border bg-background p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground">
                          Experience #{ei + 1}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Remove experience"
                          onClick={() =>
                            commit((prev) => ({
                              ...prev,
                              experience: prev.experience.filter((x) => x.id !== exp.id),
                            }))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Input
                          value={exp.role}
                          placeholder="Job Title"
                          className="h-8 text-xs"
                          onChange={(e) =>
                            commit((prev) => ({
                              ...prev,
                              experience: prev.experience.map((x) =>
                                x.id === exp.id ? { ...x, role: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          value={exp.company}
                          placeholder="Company"
                          className="h-8 text-xs"
                          onChange={(e) =>
                            commit((prev) => ({
                              ...prev,
                              experience: prev.experience.map((x) =>
                                x.id === exp.id ? { ...x, company: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          value={exp.startDate}
                          placeholder="Start (e.g. 2022)"
                          className="h-8 text-xs"
                          onChange={(e) =>
                            commit((prev) => ({
                              ...prev,
                              experience: prev.experience.map((x) =>
                                x.id === exp.id ? { ...x, startDate: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          value={exp.current ? "Present" : exp.endDate}
                          placeholder="End (or Present)"
                          className="h-8 text-xs"
                          onChange={(e) =>
                            commit((prev) => ({
                              ...prev,
                              experience: prev.experience.map((x) =>
                                x.id === exp.id
                                  ? {
                                      ...x,
                                      current: e.target.value.toLowerCase() === "present",
                                      endDate: e.target.value,
                                    }
                                  : x
                              ),
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        {exp.bullets.map((bullet, bi) => (
                          <div key={`${exp.id}-b-${bi}`} className="flex items-start gap-1.5">
                            <Textarea
                              rows={2}
                              value={bullet}
                              onChange={(e) =>
                                commit((prev) => ({
                                  ...prev,
                                  experience: prev.experience.map((x) =>
                                    x.id === exp.id
                                      ? {
                                          ...x,
                                          bullets: x.bullets.map((old, idx) =>
                                            idx === bi ? e.target.value : old
                                          ),
                                        }
                                      : x
                                  ),
                                }))
                              }
                              className="text-xs min-h-[56px]"
                            />
                            <div className="flex flex-col gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                title="AI improve bullet"
                                onClick={() =>
                                  openAiRewrite(bullet, (revised) =>
                                    commit((prev) => ({
                                      ...prev,
                                      experience: prev.experience.map((x) =>
                                        x.id === exp.id
                                          ? {
                                              ...x,
                                              bullets: x.bullets.map((old, idx) =>
                                                idx === bi ? revised : old
                                              ),
                                            }
                                          : x
                                      ),
                                    }))
                                  )
                                }
                              >
                                <Sparkles className="h-3.5 w-3.5 text-primary" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Remove bullet"
                                onClick={() =>
                                  commit((prev) => ({
                                    ...prev,
                                    experience: prev.experience.map((x) =>
                                      x.id === exp.id
                                        ? {
                                            ...x,
                                            bullets: x.bullets.filter((_, idx) => idx !== bi),
                                          }
                                        : x
                                    ),
                                  }))
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                              </Button>
                            </div>
                          </div>
                        ))}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            commit((prev) => ({
                              ...prev,
                              experience: prev.experience.map((x) =>
                                x.id === exp.id ? { ...x, bullets: [...x.bullets, ""] } : x
                              ),
                            }))
                          }
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add bullet
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Skills & Languages */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Skills &amp; Languages</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Skills (comma separated)</Label>
                    <Textarea
                      rows={2}
                      value={skillsInput}
                      onChange={(e) => {
                        setSkillsInput(e.target.value);
                        const list = e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        commit((prev) => ({ ...prev, skills: list }));
                      }}
                      className="text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Languages (comma separated)</Label>
                    <Input
                      value={languagesInput}
                      onChange={(e) => {
                        setLanguagesInput(e.target.value);
                        const list = e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        commit((prev) => ({ ...prev, languages: list }));
                      }}
                      className="h-9 text-xs"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Education */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-sm">Education</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      commit((prev) => ({
                        ...prev,
                        education: [
                          ...prev.education,
                          {
                            id: generateId("edu"),
                            degree: "Degree",
                            institution: "University",
                            location: "",
                            startDate: "",
                            endDate: "",
                            details: "",
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {doc.education.map((edu) => (
                    <div
                      key={edu.id}
                      className="rounded-xl border border-border bg-background p-3 space-y-2"
                    >
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Input
                          value={edu.degree}
                          placeholder="Degree"
                          className="h-8 text-xs"
                          onChange={(e) =>
                            commit((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === edu.id ? { ...x, degree: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          value={edu.institution}
                          placeholder="Institution"
                          className="h-8 text-xs"
                          onChange={(e) =>
                            commit((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === edu.id ? { ...x, institution: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <Input
                          value={edu.details}
                          placeholder="Relevant coursework or honors"
                          className="h-8 text-xs"
                          onChange={(e) =>
                            commit((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === edu.id ? { ...x, details: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() =>
                            commit((prev) => ({
                              ...prev,
                              education: prev.education.filter((x) => x.id !== edu.id),
                            }))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="design" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Templates</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {RESUME_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplate(tpl.id)}
                      className={cn(
                        "rounded-xl border p-4 text-left transition-all",
                        template === tpl.id
                          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                          : "border-border bg-background hover:border-primary/40"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-foreground">{tpl.name}</span>
                        {tpl.premium && <Badge variant="default">Pro</Badge>}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{tpl.description}</p>
                      <p className="mt-2 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                        {tpl.atsNote}
                      </p>
                    </button>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Typography &amp; Layout</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Font family</Label>
                      <Select
                        value={doc.style.font}
                        onValueChange={(v) =>
                          commit((prev) => ({
                            ...prev,
                            style: {
                              ...prev.style,
                              font: v as StructuredResume["style"]["font"],
                            },
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="inter">Sans (Inter / Helvetica)</SelectItem>
                          <SelectItem value="georgia">Serif (Georgia / Times)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Font size ({doc.style.fontSize}pt)</Label>
                      <input
                        type="range"
                        min={9}
                        max={11.5}
                        step={0.5}
                        value={doc.style.fontSize}
                        onChange={(e) =>
                          commit((prev) => ({
                            ...prev,
                            style: { ...prev.style, fontSize: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-primary mt-2"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Section spacing</Label>
                      <Select
                        value={doc.style.sectionSpacing}
                        onValueChange={(v) =>
                          commit((prev) => ({
                            ...prev,
                            style: {
                              ...prev.style,
                              sectionSpacing: v as StructuredResume["style"]["sectionSpacing"],
                            },
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="compact">Compact</SelectItem>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="relaxed">Relaxed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Page margins</Label>
                      <Select
                        value={doc.style.pageMargin}
                        onValueChange={(v) =>
                          commit((prev) => ({
                            ...prev,
                            style: {
                              ...prev.style,
                              pageMargin: v as StructuredResume["style"]["pageMargin"],
                            },
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="narrow">Narrow</SelectItem>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="wide">Wide</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Accent color</Label>
                    <div className="flex flex-wrap gap-2">
                      {ACCENT_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() =>
                            commit((prev) => ({
                              ...prev,
                              style: { ...prev.style, accentColor: c.value },
                            }))
                          }
                          aria-label={`Select ${c.name} accent color`}
                          className={cn(
                            "h-8 w-8 rounded-full border-2 transition-transform hover:scale-105",
                            doc.style.accentColor === c.value
                              ? "border-foreground scale-105"
                              : "border-transparent"
                          )}
                          style={{ backgroundColor: c.value }}
                        />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="order">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Reorder Sections</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {doc.sectionOrder.map((sec, idx) => (
                    <div
                      key={sec}
                      className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    >
                      <span className="capitalize font-medium">{sec}</span>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, -1)}
                          aria-label={`Move ${sec} up`}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={idx === doc.sectionOrder.length - 1}
                          onClick={() => moveSection(idx, 1)}
                          aria-label={`Move ${sec} down`}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* RIGHT: Live Preview */}
        <div className="xl:col-span-6 xl:sticky xl:top-20">
          <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>Live preview &bull; {template} template</span>
            <span>US Letter &bull; Selectable PDF</span>
          </div>
          <ResumePreview resume={doc} template={template} />
        </div>
      </div>

      {/* Contextual AI Rewrite Dialog */}
      <Dialog open={aiOpen} onOpenChange={setAiOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="h-4 w-4 text-primary" />
              AI Writing Assistant
            </DialogTitle>
            <DialogDescription>
              Review any suggested revision carefully before applying it to your resume.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {AI_ACTIONS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAiAction(a.id)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    aiAction === a.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Original text</Label>
              <Textarea
                rows={3}
                value={aiTargetText}
                onChange={(e) => setAiTargetText(e.target.value)}
                className="text-xs"
              />
            </div>
            <Button onClick={runAiRewrite} disabled={aiLoading} className="w-full">
              {aiLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Generate Revision
            </Button>
            {aiSuggestion && (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 space-y-2">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Suggested Revision
                </p>
                <p className="text-sm text-foreground leading-relaxed">
                  {aiSuggestion.rewritten}
                </p>
                <p className="text-xs text-muted-foreground">{aiSuggestion.explanation}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAiOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!aiSuggestion || !applyCallback}
              onClick={() => {
                if (aiSuggestion && applyCallback) {
                  applyCallback(aiSuggestion.rewritten);
                  toast.success("Applied revision to your resume.");
                  setAiOpen(false);
                }
              }}
            >
              <Check className="h-4 w-4" />
              Accept &amp; Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function WriterPage() {
  return (
    <React.Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <WriterInner />
    </React.Suspense>
  );
}
