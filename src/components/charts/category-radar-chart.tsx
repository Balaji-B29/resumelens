"use client";

import * as React from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { CategoryScores } from "@/types";

const SHORT_LABELS: Record<keyof CategoryScores, string> = {
  ats: "ATS",
  content: "Content",
  formatting: "Formatting",
  grammar: "Grammar",
  impact: "Impact",
  keywords: "Keywords",
};

export function CategoryRadarChart({ scores }: { scores: CategoryScores }) {
  const data = (Object.keys(SHORT_LABELS) as (keyof CategoryScores)[])
    .filter((k) => typeof scores[k] === "number")
    .map((k) => ({
      category: SHORT_LABELS[k],
      score: scores[k] as number,
    }));

  if (data.length < 3) {
    return (
      <div className="flex h-[260px] items-center justify-center text-xs text-muted-foreground">
        At least 3 category scores are needed to display the radar chart.
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="hsl(var(--border))" />
          <PolarAngleAxis
            dataKey="category"
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 100]}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--popover))",
              borderColor: "hsl(var(--border))",
              borderRadius: "10px",
              fontSize: "12px",
            }}
          />
          <Radar
            name="Score"
            dataKey="score"
            stroke="#4F46E5"
            fill="#4F46E5"
            fillOpacity={0.22}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
