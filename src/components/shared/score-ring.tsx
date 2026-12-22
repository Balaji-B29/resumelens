"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn, getScoreMeta } from "@/lib/utils";

interface ScoreRingProps {
  score: number | null | undefined;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  className?: string;
  showBadge?: boolean;
}

export function ScoreRing({
  score,
  size = 148,
  strokeWidth = 10,
  label,
  sublabel,
  className,
  showBadge = true,
}: ScoreRingProps) {
  const meta = getScoreMeta(score);
  const value = typeof score === "number" ? Math.max(0, Math.min(100, score)) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (value / 100) * circumference;

  return (
    <div className={cn("inline-flex flex-col items-center gap-2", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`Score ${score ?? "unavailable"} out of 100`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={meta.hex}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: score === null || score === undefined ? circumference : dashOffset }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className="font-bold tracking-tight text-foreground tabular-nums leading-none"
            style={{ fontSize: Math.round(size * 0.24) }}
          >
            {score !== null && score !== undefined ? Math.round(score) : "—"}
          </span>
          <span className="mt-1 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            {label ?? "of 100"}
          </span>
        </div>
      </div>
      {(showBadge || sublabel) && (
        <div className="flex flex-col items-center gap-0.5 text-center">
          {showBadge && (
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                meta.bgClass,
                meta.textClass,
                meta.borderClass
              )}
            >
              {meta.label}
            </span>
          )}
          {sublabel && (
            <span className="text-xs text-muted-foreground">{sublabel}</span>
          )}
        </div>
      )}
    </div>
  );
}
