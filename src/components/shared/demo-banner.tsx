"use client";

import * as React from "react";
import { FlaskConical, RotateCcw } from "lucide-react";
import { useAppData } from "@/hooks/use-app-data";
import { toast } from "sonner";

export function DemoBanner() {
  const { demoMode, aiConfigured, resetDemo } = useAppData();
  if (!demoMode) return null;

  return (
    <div className="border-b border-amber-500/25 bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-300">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-3.5 w-3.5 shrink-0" />
          <span>
            {aiConfigured ? (
              <>
                <strong>Live AI Active (Browser Storage):</strong> Real-time AI analysis is enabled! Reports are saved locally in your browser. Add Supabase keys in <code>.env.local</code> for cloud accounts.
              </>
            ) : (
              <>
                <strong>Local Mode:</strong> Real resume parsing (PDF/DOCX), deterministic ATS scoring, keyword analysis, and job matching work immediately in your browser. Add Supabase/Gemini/OpenAI keys in <code>.env.local</code> for cloud storage &amp; LLM mode.
              </>
            )}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            resetDemo();
            toast.success("Sample demo data has been reset.");
          }}
          className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-medium hover:bg-amber-500/20 transition-colors"
        >
          <RotateCcw className="h-3 w-3" />
          Reset demo
        </button>
      </div>
    </div>
  );
}
