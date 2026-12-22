"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalysisRecord } from "@/types";
import { formatDate } from "@/lib/utils";

interface PerformanceChartProps {
  analyses: AnalysisRecord[];
  range: "7d" | "30d" | "90d" | "all";
}

export function PerformanceChart({ analyses, range }: PerformanceChartProps) {
  const data = React.useMemo(() => {
    const now = Date.now();
    const cutoffMs =
      range === "7d"
        ? 7 * 86400000
        : range === "30d"
        ? 30 * 86400000
        : range === "90d"
        ? 90 * 86400000
        : Infinity;

    return [...analyses]
      .filter(
        (a) =>
          typeof a.overall_score === "number" &&
          now - new Date(a.created_at).getTime() <= cutoffMs
      )
      .sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )
      .map((a) => ({
        date: formatDate(a.created_at, { month: "short", day: "numeric" }),
        score: a.overall_score as number,
        ats: a.ats_score ?? null,
        name: a.resume_title || "Resume",
      }));
  }, [analyses, range]);

  if (data.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
        No scored analyses in this time range yet.
      </div>
    );
  }

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--popover))",
              borderColor: "hsl(var(--border))",
              borderRadius: "10px",
              fontSize: "12px",
              color: "hsl(var(--popover-foreground))",
            }}
          />
          <Area
            type="monotone"
            dataKey="score"
            name="Overall Score"
            stroke="#4F46E5"
            strokeWidth={2.5}
            fill="url(#scoreFill)"
            dot={{ r: 4, fill: "#4F46E5", strokeWidth: 2, stroke: "hsl(var(--surface))" }}
            activeDot={{ r: 6 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
