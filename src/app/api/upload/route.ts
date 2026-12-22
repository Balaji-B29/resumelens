import { NextResponse } from "next/server";
import {
  extractResumeText,
  DocumentExtractionError,
} from "@/lib/document-processing/extract";
import { requireAuthenticatedUser } from "@/lib/server/guards";
import { sanitizeFilename } from "@/lib/utils";
import {
  validateResumeFile,
  verifyFileMagicBytes,
} from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a PDF or DOCX file.", code: "NO_FILE" },
        { status: 400 }
      );
    }

    const validation = validateResumeFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });

    if (!validation.valid || !validation.fileType) {
      return NextResponse.json(
        { error: validation.error, code: "INVALID_FILE" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!verifyFileMagicBytes(new Uint8Array(buffer), validation.fileType)) {
      return NextResponse.json(
        {
          error:
            "The file contents do not match its extension. Please upload a valid PDF or DOCX document.",
          code: "INVALID_FILE_SIGNATURE",
        },
        { status: 400 }
      );
    }

    const extractedText = await extractResumeText(buffer, validation.fileType);

    // If Supabase is configured and the user is authenticated, also store privately
    const auth = await requireAuthenticatedUser();
    if (auth instanceof NextResponse) {
      // Only allow unauthenticated extraction in demo mode (no backend configured)
      if (auth.status === 503) {
        return NextResponse.json({
          title: file.name.replace(/\.(pdf|docx)$/i, ""),
          fileType: validation.fileType,
          fileSize: file.size,
          extractedText,
          stored: false,
        });
      }
      return auth;
    }

    const uniqueName = `${crypto.randomUUID()}-${sanitizeFilename(file.name)}`;
    const storagePath = `${auth.userId}/${uniqueName}`;

    const { error: uploadError } = await auth.supabase.storage
      .from("resumes")
      .upload(storagePath, buffer, {
        contentType:
          validation.fileType === "pdf"
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        {
          error: "Failed to save your document to secure storage. Please try again.",
          code: "STORAGE_ERROR",
        },
        { status: 500 }
      );
    }

    const title = file.name.replace(/\.(pdf|docx)$/i, "").slice(0, 180) || "Untitled Resume";

    const { data: resumeRow, error: insertError } = await auth.supabase
      .from("resumes")
      .insert({
        user_id: auth.userId,
        title,
        file_path: storagePath,
        file_type: validation.fileType,
        file_size: file.size,
        extracted_text: extractedText,
        template: "professional",
      })
      .select("id, title, file_path, file_type, file_size, created_at, updated_at")
      .single();

    if (insertError || !resumeRow) {
      // Clean up orphaned storage object
      await auth.supabase.storage.from("resumes").remove([storagePath]);
      return NextResponse.json(
        { error: "Unable to record resume metadata.", code: "DB_ERROR" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      resumeId: resumeRow.id,
      title: resumeRow.title,
      fileType: validation.fileType,
      fileSize: file.size,
      extractedText,
      stored: true,
    });
  } catch (err) {
    if (err instanceof DocumentExtractionError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 422 }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error processing the uploaded document.", code: "UPLOAD_ERROR" },
      { status: 500 }
    );
  }
}
