import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type {
  AnalysisRecord,
  CoverLetterRecord,
  ResumeTemplateId,
  StructuredResume,
} from "@/types";

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return rgb(0.31, 0.27, 0.9);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(
    Number.isFinite(r) ? r : 0.31,
    Number.isFinite(g) ? g : 0.27,
    Number.isFinite(b) ? b : 0.9
  );
}

/**
 * Replaces characters outside WinAnsi encoding so standard PDF fonts never throw.
 */
function sanitizePdfText(text: string): string {
  return (text || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA1-\xFF]/g, "");
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safe = sanitizePdfText(text);
  const paragraphs = safe.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

class PdfCursor {
  doc: PDFDocument;
  page: PDFPage;
  y: number;
  width: number;
  height: number;
  margin: number;

  constructor(doc: PDFDocument, margin = 48) {
    this.doc = doc;
    this.page = doc.addPage([612, 792]); // US Letter
    this.width = 612;
    this.height = 792;
    this.margin = margin;
    this.y = this.height - margin;
  }

  ensureSpace(needed: number) {
    if (this.y - needed < this.margin) {
      this.page = this.doc.addPage([this.width, this.height]);
      this.y = this.height - this.margin;
    }
  }

  get contentWidth() {
    return this.width - this.margin * 2;
  }
}

export async function generateResumePdfBytes(
  resume: StructuredResume,
  template: ResumeTemplateId = "professional"
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${resume.contact.fullName || "Resume"} - ResumeLens`);
  doc.setCreator("ResumeLens");

  const useSerif =
    template === "executive" ||
    resume.style.font === "georgia" ||
    resume.style.font === "times";

  const regular = await doc.embedFont(
    useSerif ? StandardFonts.TimesRoman : StandardFonts.Helvetica
  );
  const bold = await doc.embedFont(
    useSerif ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold
  );

  const margin =
    resume.style.pageMargin === "narrow"
      ? 36
      : resume.style.pageMargin === "wide"
      ? 60
      : 46;
  const baseSize = Math.max(9, Math.min(11.5, resume.style.fontSize || 10));
  const sectionGap =
    resume.style.sectionSpacing === "compact"
      ? 10
      : resume.style.sectionSpacing === "relaxed"
      ? 18
      : 14;
  const accent = hexToRgb(resume.style.accentColor || "#4F46E5");
  const dark = rgb(0.06, 0.09, 0.16);
  const body = rgb(0.22, 0.27, 0.34);
  const muted = rgb(0.4, 0.46, 0.54);
  const rule = rgb(0.84, 0.87, 0.91);

  const c = new PdfCursor(doc, margin);

  // Header accent bar for Modern template
  if (template === "modern") {
    c.page.drawRectangle({
      x: 0,
      y: c.height - 8,
      width: c.width,
      height: 8,
      color: accent,
    });
  }

  // Name & headline
  const nameText = sanitizePdfText(resume.contact.fullName || "Your Name");
  const nameSize = template === "executive" ? 22 : 20;
  c.page.drawText(nameText, {
    x: c.margin,
    y: c.y - nameSize,
    font: bold,
    size: nameSize,
    color: template === "modern" ? accent : dark,
  });
  c.y -= nameSize + 5;

  if (resume.contact.headline) {
    c.page.drawText(sanitizePdfText(resume.contact.headline), {
      x: c.margin,
      y: c.y - baseSize - 1,
      font: regular,
      size: baseSize + 1,
      color: template === "minimal" ? muted : body,
    });
    c.y -= baseSize + 7;
  }

  const contactParts = [
    resume.contact.email,
    resume.contact.phone,
    resume.contact.location,
    resume.contact.linkedin,
    resume.contact.website,
    resume.contact.github,
  ].filter((x) => x && x.trim().length > 0);

  if (contactParts.length > 0) {
    const contactLine = contactParts.join("  |  ");
    const wrapped = wrapText(contactLine, regular, baseSize - 1.2, c.contentWidth);
    for (const line of wrapped) {
      c.page.drawText(line, {
        x: c.margin,
        y: c.y - (baseSize - 1),
        font: regular,
        size: baseSize - 1.2,
        color: muted,
      });
      c.y -= baseSize + 2;
    }
  }

  c.y -= 4;
  c.page.drawLine({
    start: { x: c.margin, y: c.y },
    end: { x: c.width - c.margin, y: c.y },
    thickness: template === "executive" ? 1.5 : 0.8,
    color: template === "minimal" ? rule : accent,
  });
  c.y -= sectionGap;

  const drawSectionHeading = (title: string) => {
    c.ensureSpace(34);
    const label = sanitizePdfText(title.toUpperCase());
    c.page.drawText(label, {
      x: c.margin,
      y: c.y - (baseSize + 0.5),
      font: bold,
      size: baseSize,
      color: template === "minimal" ? dark : accent,
    });
    c.y -= baseSize + 4;
    c.page.drawLine({
      start: { x: c.margin, y: c.y },
      end: { x: c.width - c.margin, y: c.y },
      thickness: 0.6,
      color: rule,
    });
    c.y -= 7;
  };

  const drawWrapped = (text: string, font: PDFFont, size: number, color = body, indent = 0) => {
    const lines = wrapText(text, font, size, c.contentWidth - indent);
    const lineHeight = size * 1.38;
    for (const line of lines) {
      c.ensureSpace(lineHeight + 2);
      if (line) {
        c.page.drawText(line, {
          x: c.margin + indent,
          y: c.y - size,
          font,
          size,
          color,
        });
      }
      c.y -= lineHeight;
    }
  };

  const order = resume.sectionOrder?.length
    ? resume.sectionOrder
    : ["summary", "experience", "projects", "skills", "education", "certifications", "languages", "custom"];

  for (const key of order) {
    if (key === "summary" && resume.summary?.trim()) {
      drawSectionHeading("Professional Summary");
      drawWrapped(resume.summary, regular, baseSize - 0.3, body);
      c.y -= sectionGap;
    }

    if (key === "experience" && resume.experience?.length > 0) {
      drawSectionHeading("Work Experience");
      for (const exp of resume.experience) {
        c.ensureSpace(40);
        const dateStr = sanitizePdfText(
          `${exp.startDate || ""}${exp.startDate ? " - " : ""}${
            exp.current ? "Present" : exp.endDate || ""
          }`
        );
        c.page.drawText(sanitizePdfText(exp.role || "Role"), {
          x: c.margin,
          y: c.y - baseSize,
          font: bold,
          size: baseSize,
          color: dark,
        });
        if (dateStr) {
          const dw = regular.widthOfTextAtSize(dateStr, baseSize - 1);
          c.page.drawText(dateStr, {
            x: c.width - c.margin - dw,
            y: c.y - baseSize,
            font: regular,
            size: baseSize - 1,
            color: muted,
          });
        }
        c.y -= baseSize + 3;
        const sub = [exp.company, exp.location].filter(Boolean).join("  -  ");
        if (sub) {
          c.page.drawText(sanitizePdfText(sub), {
            x: c.margin,
            y: c.y - (baseSize - 0.5),
            font: regular,
            size: baseSize - 0.5,
            color: muted,
          });
          c.y -= baseSize + 3;
        }
        for (const bullet of exp.bullets.filter((b) => b.trim())) {
          const lines = wrapText(bullet, regular, baseSize - 0.4, c.contentWidth - 14);
          const lh = (baseSize - 0.4) * 1.38;
          lines.forEach((line, i) => {
            c.ensureSpace(lh + 2);
            if (i === 0) {
              c.page.drawText("-", {
                x: c.margin + 2,
                y: c.y - (baseSize - 0.4),
                font: bold,
                size: baseSize - 0.4,
                color: accent,
              });
            }
            c.page.drawText(line, {
              x: c.margin + 12,
              y: c.y - (baseSize - 0.4),
              font: regular,
              size: baseSize - 0.4,
              color: body,
            });
            c.y -= lh;
          });
        }
        c.y -= 7;
      }
      c.y -= Math.max(0, sectionGap - 7);
    }

    if (key === "projects" && resume.projects?.length > 0) {
      drawSectionHeading("Projects");
      for (const proj of resume.projects) {
        c.ensureSpace(34);
        const header = [proj.name, proj.role].filter(Boolean).join(" - ");
        c.page.drawText(sanitizePdfText(header), {
          x: c.margin,
          y: c.y - baseSize,
          font: bold,
          size: baseSize,
          color: dark,
        });
        c.y -= baseSize + 3;
        if (proj.technologies) {
          drawWrapped(`Technologies: ${proj.technologies}`, regular, baseSize - 1, muted);
        }
        for (const bullet of proj.bullets.filter((b) => b.trim())) {
          drawWrapped(`- ${bullet}`, regular, baseSize - 0.4, body, 6);
        }
        c.y -= 6;
      }
      c.y -= Math.max(0, sectionGap - 6);
    }

    if (key === "skills" && resume.skills?.length > 0) {
      drawSectionHeading("Skills");
      drawWrapped(resume.skills.join("  |  "), regular, baseSize - 0.3, body);
      c.y -= sectionGap;
    }

    if (key === "education" && resume.education?.length > 0) {
      drawSectionHeading("Education");
      for (const edu of resume.education) {
        c.ensureSpace(32);
        const dateStr = sanitizePdfText(
          `${edu.startDate || ""}${edu.startDate && edu.endDate ? " - " : ""}${
            edu.endDate || ""
          }`
        );
        c.page.drawText(sanitizePdfText(edu.degree || "Degree"), {
          x: c.margin,
          y: c.y - baseSize,
          font: bold,
          size: baseSize,
          color: dark,
        });
        if (dateStr) {
          const dw = regular.widthOfTextAtSize(dateStr, baseSize - 1);
          c.page.drawText(dateStr, {
            x: c.width - c.margin - dw,
            y: c.y - baseSize,
            font: regular,
            size: baseSize - 1,
            color: muted,
          });
        }
        c.y -= baseSize + 3;
        const inst = [edu.institution, edu.location].filter(Boolean).join(" - ");
        if (inst) drawWrapped(inst, regular, baseSize - 0.5, muted);
        if (edu.details) drawWrapped(edu.details, regular, baseSize - 0.6, body);
        c.y -= 5;
      }
      c.y -= Math.max(0, sectionGap - 5);
    }

    if (key === "certifications" && resume.certifications?.length > 0) {
      drawSectionHeading("Certifications");
      for (const cert of resume.certifications) {
        const line = [cert.name, cert.issuer, cert.date].filter(Boolean).join(" - ");
        drawWrapped(`- ${line}`, regular, baseSize - 0.4, body, 2);
      }
      c.y -= sectionGap;
    }

    if (key === "languages" && resume.languages?.length > 0) {
      drawSectionHeading("Languages");
      drawWrapped(resume.languages.join("  |  "), regular, baseSize - 0.3, body);
      c.y -= sectionGap;
    }

    if (key === "custom" && resume.customSections?.length > 0) {
      for (const cs of resume.customSections) {
        if (!cs.title?.trim() || cs.items.length === 0) continue;
        drawSectionHeading(cs.title);
        for (const item of cs.items.filter((i) => i.trim())) {
          drawWrapped(`- ${item}`, regular, baseSize - 0.4, body, 2);
        }
        c.y -= sectionGap;
      }
    }
  }

  return doc.save();
}

export async function generateCoverLetterPdfBytes(
  letter: Pick<CoverLetterRecord, "company_name" | "job_title" | "content"> & {
    senderName?: string;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const c = new PdfCursor(doc, 60);
  const accent = hexToRgb("#4F46E5");
  const dark = rgb(0.06, 0.09, 0.16);
  const body = rgb(0.2, 0.25, 0.33);

  c.page.drawText(sanitizePdfText(letter.senderName || "Cover Letter"), {
    x: c.margin,
    y: c.y - 18,
    font: bold,
    size: 18,
    color: dark,
  });
  c.y -= 26;
  c.page.drawText(sanitizePdfText(`${letter.job_title} — ${letter.company_name}`), {
    x: c.margin,
    y: c.y - 11,
    font: regular,
    size: 11,
    color: accent,
  });
  c.y -= 20;
  c.page.drawLine({
    start: { x: c.margin, y: c.y },
    end: { x: c.width - c.margin, y: c.y },
    thickness: 1,
    color: accent,
  });
  c.y -= 24;

  const lines = wrapText(letter.content, regular, 10.5, c.contentWidth);
  for (const line of lines) {
    c.ensureSpace(18);
    if (line) {
      c.page.drawText(line, {
        x: c.margin,
        y: c.y - 10.5,
        font: regular,
        size: 10.5,
        color: body,
      });
    }
    c.y -= line ? 16 : 10;
  }

  return doc.save();
}

export async function generateAnalysisReportPdfBytes(
  analysis: AnalysisRecord
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const c = new PdfCursor(doc, 48);
  const accent = hexToRgb("#4F46E5");
  const dark = rgb(0.06, 0.09, 0.16);
  const body = rgb(0.22, 0.27, 0.34);
  const muted = rgb(0.4, 0.46, 0.54);

  c.page.drawText("ResumeLens Analysis Report", {
    x: c.margin,
    y: c.y - 18,
    font: bold,
    size: 18,
    color: accent,
  });
  c.y -= 24;
  c.page.drawText(
    sanitizePdfText(
      `Resume: ${analysis.resume_title || "Untitled Resume"}  |  Target Role: ${
        analysis.target_role || "General"
      }`
    ),
    { x: c.margin, y: c.y - 10, font: regular, size: 10, color: muted }
  );
  c.y -= 22;

  const scoreText = `Overall Score: ${analysis.overall_score ?? "N/A"} / 100`;
  c.page.drawText(scoreText, {
    x: c.margin,
    y: c.y - 14,
    font: bold,
    size: 14,
    color: dark,
  });
  c.y -= 22;

  const writeLines = (text: string, size = 10, font = regular, color = body) => {
    for (const line of wrapText(text, font, size, c.contentWidth)) {
      c.ensureSpace(size * 1.5);
      if (line) {
        c.page.drawText(line, { x: c.margin, y: c.y - size, font, size, color });
      }
      c.y -= line ? size * 1.45 : 7;
    }
  };

  writeLines("Executive Summary", 11.5, bold, dark);
  writeLines(analysis.analysis_result.summary || "", 10, regular, body);
  c.y -= 8;

  writeLines("Category Scores (Weighted Estimate)", 11.5, bold, dark);
  const s = analysis.analysis_result.scores;
  writeLines(
    `ATS: ${s.ats ?? "N/A"} | Content: ${s.content ?? "N/A"} | Formatting: ${
      s.formatting ?? "N/A"
    } | Grammar: ${s.grammar ?? "N/A"} | Impact: ${s.impact ?? "N/A"} | Keywords: ${
      s.keywords ?? "N/A"
    }`,
    10
  );
  c.y -= 8;

  if (analysis.analysis_result.strengths.length > 0) {
    writeLines("Strengths", 11.5, bold, dark);
    for (const item of analysis.analysis_result.strengths) {
      writeLines(`- ${item}`, 9.8);
    }
    c.y -= 8;
  }

  if (analysis.analysis_result.issues.length > 0) {
    writeLines("Actionable Issues", 11.5, bold, dark);
    for (const issue of analysis.analysis_result.issues) {
      writeLines(`[${issue.severity.toUpperCase()}] ${issue.title} (${issue.section})`, 10, bold, dark);
      writeLines(issue.description, 9.5);
      if (issue.suggestedText) {
        writeLines(`Suggested: ${issue.suggestedText}`, 9.3, regular, muted);
      }
      c.y -= 4;
    }
  }

  c.y -= 8;
  writeLines(
    "Note: ATS and match scores generated by ResumeLens are estimates intended to guide improvement and do not guarantee hiring or screening outcomes.",
    8.5,
    regular,
    muted
  );

  return doc.save();
}

export function downloadBytesAsFile(bytes: Uint8Array, filename: string, mime = "application/pdf") {
  const blob = new Blob([bytes as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
