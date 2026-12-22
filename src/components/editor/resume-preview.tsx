"use client";

import * as React from "react";
import type { ResumeTemplateId, StructuredResume } from "@/types";
import { cn } from "@/lib/utils";

interface ResumePreviewProps {
  resume: StructuredResume;
  template: ResumeTemplateId;
}

export function ResumePreview({ resume, template }: ResumePreviewProps) {
  const accent = resume.style.accentColor || "#4F46E5";
  const fontClass =
    template === "executive" ||
    resume.style.font === "georgia" ||
    resume.style.font === "times"
      ? "font-serif"
      : "font-sans";
  const padClass =
    resume.style.pageMargin === "narrow"
      ? "p-6"
      : resume.style.pageMargin === "wide"
      ? "p-12"
      : "p-9";
  const gapClass =
    resume.style.sectionSpacing === "compact"
      ? "space-y-3"
      : resume.style.sectionSpacing === "relaxed"
      ? "space-y-6"
      : "space-y-4";

  const fontSizePx = Math.max(10, Math.min(14, (resume.style.fontSize || 10) * 1.15));

  const contactItems = [
    resume.contact.email,
    resume.contact.phone,
    resume.contact.location,
    resume.contact.linkedin,
    resume.contact.website,
    resume.contact.github,
  ].filter(Boolean);

  const heading = (title: string) => (
    <div className="mb-1.5">
      <h4
        className={cn(
          "font-bold uppercase tracking-wider",
          template === "minimal" ? "text-slate-800" : ""
        )}
        style={{
          fontSize: `${fontSizePx - 0.5}px`,
          color: template === "minimal" ? "#0F172A" : accent,
        }}
      >
        {title}
      </h4>
      <div className="mt-1 h-px w-full bg-slate-200" />
    </div>
  );

  const order = resume.sectionOrder?.length
    ? resume.sectionOrder
    : ["summary", "experience", "projects", "skills", "education", "certifications", "languages", "custom"];

  return (
    <div
      className={cn(
        "relative mx-auto w-full rounded-xl border border-border bg-white text-slate-800 shadow-elevated overflow-hidden",
        fontClass
      )}
      style={{ fontSize: `${fontSizePx}px`, lineHeight: 1.48 }}
    >
      {template === "modern" && (
        <div className="h-2 w-full" style={{ backgroundColor: accent }} />
      )}

      <div className={cn(padClass, gapClass)}>
        {/* Header */}
        <div
          className={cn(
            "pb-3 border-b",
            template === "executive" ? "border-b-2" : "border-b"
          )}
          style={{ borderColor: template === "minimal" ? "#CBD5E1" : accent }}
        >
          <h2
            className="font-bold tracking-tight leading-tight"
            style={{
              fontSize: `${fontSizePx + 10}px`,
              color: template === "modern" ? accent : "#0F172A",
            }}
          >
            {resume.contact.fullName || "Your Name"}
          </h2>
          {resume.contact.headline && (
            <p
              className="mt-0.5 font-medium text-slate-600"
              style={{ fontSize: `${fontSizePx + 1.5}px` }}
            >
              {resume.contact.headline}
            </p>
          )}
          {contactItems.length > 0 && (
            <p
              className="mt-1.5 text-slate-500 flex flex-wrap gap-x-2 gap-y-0.5"
              style={{ fontSize: `${fontSizePx - 1.5}px` }}
            >
              {contactItems.map((item, idx) => (
                <span key={`${item}-${idx}`}>
                  {idx > 0 && <span className="mr-2 text-slate-300">|</span>}
                  {item}
                </span>
              ))}
            </p>
          )}
        </div>

        {/* Ordered sections */}
        {order.map((key) => {
          if (key === "summary" && resume.summary.trim()) {
            return (
              <section key="summary">
                {heading("Professional Summary")}
                <p className="text-slate-700 whitespace-pre-line">{resume.summary}</p>
              </section>
            );
          }

          if (key === "experience" && resume.experience.length > 0) {
            return (
              <section key="experience">
                {heading("Work Experience")}
                <div className="space-y-3">
                  {resume.experience.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-bold text-slate-900">{exp.role || "Role"}</span>
                        <span
                          className="text-slate-500 tabular-nums"
                          style={{ fontSize: `${fontSizePx - 1.2}px` }}
                        >
                          {exp.startDate}
                          {exp.startDate ? " – " : ""}
                          {exp.current ? "Present" : exp.endDate}
                        </span>
                      </div>
                      <p
                        className="text-slate-600 font-medium"
                        style={{ fontSize: `${fontSizePx - 0.8}px` }}
                      >
                        {[exp.company, exp.location].filter(Boolean).join(" • ")}
                      </p>
                      <ul className="mt-1.5 space-y-1 pl-4 list-disc text-slate-700">
                        {exp.bullets
                          .filter((b) => b.trim())
                          .map((b, i) => (
                            <li key={`${exp.id}-b-${i}`}>{b}</li>
                          ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (key === "projects" && resume.projects.length > 0) {
            return (
              <section key="projects">
                {heading("Projects")}
                <div className="space-y-2.5">
                  {resume.projects.map((p) => (
                    <div key={p.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          {p.name}
                          {p.role ? ` — ${p.role}` : ""}
                        </span>
                        {p.technologies && (
                          <span
                            className="text-slate-500"
                            style={{ fontSize: `${fontSizePx - 1.5}px` }}
                          >
                            {p.technologies}
                          </span>
                        )}
                      </div>
                      <ul className="mt-1 space-y-0.5 pl-4 list-disc text-slate-700">
                        {p.bullets
                          .filter((b) => b.trim())
                          .map((b, i) => (
                            <li key={`${p.id}-b-${i}`}>{b}</li>
                          ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (key === "skills" && resume.skills.length > 0) {
            return (
              <section key="skills">
                {heading("Skills")}
                <p className="text-slate-700">{resume.skills.join("  •  ")}</p>
              </section>
            );
          }

          if (key === "education" && resume.education.length > 0) {
            return (
              <section key="education">
                {heading("Education")}
                <div className="space-y-2">
                  {resume.education.map((edu) => (
                    <div key={edu.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-bold text-slate-900">{edu.degree}</span>
                        <span
                          className="text-slate-500 tabular-nums"
                          style={{ fontSize: `${fontSizePx - 1.2}px` }}
                        >
                          {edu.startDate}
                          {edu.startDate && edu.endDate ? " – " : ""}
                          {edu.endDate}
                        </span>
                      </div>
                      <p className="text-slate-600">
                        {[edu.institution, edu.location].filter(Boolean).join(" • ")}
                      </p>
                      {edu.details && (
                        <p
                          className="text-slate-500 mt-0.5"
                          style={{ fontSize: `${fontSizePx - 1}px` }}
                        >
                          {edu.details}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (key === "certifications" && resume.certifications.length > 0) {
            return (
              <section key="certifications">
                {heading("Certifications")}
                <ul className="space-y-1 pl-4 list-disc text-slate-700">
                  {resume.certifications.map((c) => (
                    <li key={c.id}>
                      <span className="font-medium text-slate-900">{c.name}</span>
                      {c.issuer ? ` — ${c.issuer}` : ""}
                      {c.date ? ` (${c.date})` : ""}
                    </li>
                  ))}
                </ul>
              </section>
            );
          }

          if (key === "languages" && resume.languages.length > 0) {
            return (
              <section key="languages">
                {heading("Languages")}
                <p className="text-slate-700">{resume.languages.join("  •  ")}</p>
              </section>
            );
          }

          if (key === "custom" && resume.customSections.length > 0) {
            return (
              <React.Fragment key="custom">
                {resume.customSections.map((cs) =>
                  cs.title.trim() ? (
                    <section key={cs.id}>
                      {heading(cs.title)}
                      <ul className="space-y-1 pl-4 list-disc text-slate-700">
                        {cs.items
                          .filter((x) => x.trim())
                          .map((x, i) => (
                            <li key={`${cs.id}-${i}`}>{x}</li>
                          ))}
                      </ul>
                    </section>
                  ) : null
                )}
              </React.Fragment>
            );
          }

          return null;
        })}
      </div>
    </div>
  );
}
