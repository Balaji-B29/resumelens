"use client";

import * as React from "react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { AmbientBackdrop } from "@/components/shared/ambient-backdrop";
import { TooltipProvider } from "@/components/ui/menus";
import { AppDataProvider } from "@/hooks/use-app-data";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={180}>
        <AppDataProvider>
          <AmbientBackdrop />
          {children}
          <Toaster
            position="bottom-right"
            richColors
            toastOptions={{
              className:
                "!rounded-xl !border !border-white/30 !bg-[#521e38]/85 !text-white !backdrop-blur-xl !font-sans",
            }}
          />
        </AppDataProvider>
      </TooltipProvider>
    </MotionConfig>
  );
}
