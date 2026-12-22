import React from "react";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

export function ResumeLensLogo({
  className,
  showWordmark = true,
  size = "md",
}: LogoProps) {
  const iconSize = size === "sm" ? 26 : size === "lg" ? 36 : 30;
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Document card */}
        <rect
          x="4"
          y="3"
          width="21"
          height="27"
          rx="4.5"
          fill="rgba(255,255,255,0.14)"
          stroke="#ffffff"
          strokeWidth="2.2"
        />
        {/* Clean text lines */}
        <line
          x1="9"
          y1="10"
          x2="18"
          y2="10"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="9"
          y1="15"
          x2="20"
          y2="15"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="9"
          y1="20"
          x2="14.5"
          y2="20"
          stroke="rgba(255,255,255,0.58)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Lens ring overlapping corner */}
        <circle
          cx="23.5"
          cy="22.5"
          r="6.2"
          fill="rgba(122,45,76,0.78)"
          stroke="#ffe0c2"
          strokeWidth="2.4"
        />
        <circle
          cx="23.5"
          cy="22.5"
          r="2.4"
          fill="#f59e0b"
        />
        <path
          d="M28.2 27.2L32.2 31.2"
          stroke="#ffe0c2"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            "font-bold tracking-tight text-foreground leading-none",
            textSize
          )}
        >
          Resume<span className="text-primary">Lens</span>
        </span>
      )}
    </span>
  );
}
