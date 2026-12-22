import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_APP_URL || "https://resumelens.app";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/privacy", "/terms", "/contact"],
        disallow: [
          "/dashboard",
          "/analyze",
          "/resumes",
          "/job-matcher",
          "/writer",
          "/cover-letters",
          "/interview",
          "/recruiter-view",
          "/history",
          "/subscription",
          "/settings",
          "/onboarding",
          "/reports",
          "/api/",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
