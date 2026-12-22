import { MIN_RESUME_TEXT_LENGTH } from "@/constants";

export class DocumentExtractionError extends Error {
  code: string;
  constructor(message: string, code = "EXTRACTION_FAILED") {
    super(message);
    this.name = "DocumentExtractionError";
    this.code = code;
  }
}

/**
 * Extracts text from a PDF buffer using PDF.js (pdfjs-dist) legacy build.
 * Detects password-protected PDFs and scanned image-only PDFs cleanly.
 */
export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  try {
    // Use legacy build which runs cleanly in Node.js server runtimes
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
      disableFontFace: true,
      verbosity: 0,
    });

    const doc = await loadingTask.promise;
    const pages: string[] = [];

    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let lastY: number | null = null;
      let currentLine = "";

      for (const item of content.items as Array<{
        str?: string;
        transform?: number[];
        hasEOL?: boolean;
      }>) {
        const text = item.str ?? "";
        const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = text;
        } else {
          currentLine += (currentLine && text && !currentLine.endsWith(" ") ? " " : "") + text;
        }
        if (item.hasEOL) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = "";
        }
        lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      pages.push(lines.join("\n"));
    }

    await doc.destroy();

    const combined = pages.join("\n\n").replace(/\u0000/g, "").trim();
    if (combined.length < MIN_RESUME_TEXT_LENGTH) {
      throw new DocumentExtractionError(
        "No readable text could be extracted from this PDF. It may be a scanned image PDF. Please upload a text-based PDF, DOCX, or paste your resume text directly.",
        "SCANNED_PDF"
      );
    }
    return combined;
  } catch (err) {
    if (err instanceof DocumentExtractionError) throw err;
    const message = err instanceof Error ? err.message : "";
    if (/password|encrypted/i.test(message)) {
      throw new DocumentExtractionError(
        "This PDF is password-protected. Please remove the password protection and try uploading again.",
        "PASSWORD_PROTECTED"
      );
    }
    throw new DocumentExtractionError(
      "Could not read this PDF file. Please ensure it is not corrupted, or paste your resume text directly.",
      "INVALID_PDF"
    );
  }
}

/**
 * Extracts text from a DOCX buffer using Mammoth.js.
 */
export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  try {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    const text = (result.value ?? "").replace(/\u0000/g, "").trim();

    if (text.length < MIN_RESUME_TEXT_LENGTH) {
      throw new DocumentExtractionError(
        "This DOCX document appears to be empty or contains very little text. Please verify the file or paste your resume text directly.",
        "EMPTY_DOCX"
      );
    }

    return text;
  } catch (err) {
    if (err instanceof DocumentExtractionError) throw err;
    throw new DocumentExtractionError(
      "Could not extract text from this DOCX file. Make sure it is a valid Word (.docx) document.",
      "INVALID_DOCX"
    );
  }
}

export async function extractResumeText(
  buffer: Buffer,
  fileType: "pdf" | "docx"
): Promise<string> {
  if (fileType === "pdf") return extractTextFromPdf(buffer);
  return extractTextFromDocx(buffer);
}
