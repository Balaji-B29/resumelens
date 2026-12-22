"use client";

import * as React from "react";
import Link from "next/link";
import {
  Copy,
  Download,
  FileSearch,
  FileText,
  LayoutGrid,
  List,
  MoreVertical,
  PenLine,
  Pencil,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useAppData } from "@/hooks/use-app-data";
import { SAMPLE_STRUCTURED_RESUME } from "@/lib/demo/sample-data";
import {
  downloadBytesAsFile,
  generateResumePdfBytes,
} from "@/lib/document-processing/pdf-export";
import { cn, formatDate, getScoreMeta, sanitizeFilename } from "@/lib/utils";
import type { ResumeRecord } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/overlays";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/menus";

export default function MyResumesPage() {
  const { resumes, deleteResumeLocal, renameResumeLocal, duplicateResumeLocal } =
    useAppData();

  const [view, setView] = React.useState<"grid" | "list">("grid");
  const [query, setQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"updated" | "score" | "name">("updated");

  const [renameTarget, setRenameTarget] = React.useState<ResumeRecord | null>(null);
  const [renameVal, setRenameVal] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<ResumeRecord | null>(null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return resumes
      .filter((r) => !q || r.title.toLowerCase().includes(q))
      .sort((a, b) => {
        if (sortBy === "score") return (b.latest_score ?? -1) - (a.latest_score ?? -1);
        if (sortBy === "name") return a.title.localeCompare(b.title);
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      });
  }, [resumes, query, sortBy]);

  const handleDownload = async (r: ResumeRecord) => {
    try {
      const content = r.structured_content ?? SAMPLE_STRUCTURED_RESUME;
      const bytes = await generateResumePdfBytes(content, r.template);
      downloadBytesAsFile(bytes, `${sanitizeFilename(r.title)}.pdf`);
      toast.success("Resume PDF downloaded.");
    } catch {
      toast.error("Could not generate PDF.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My Resumes
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage, duplicate, edit, and export your resume versions.
          </p>
        </div>
        <Button asChild>
          <Link href="/analyze">
            <Upload className="h-4 w-4" />
            Upload Resume
          </Link>
        </Button>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search resumes…"
            className="pl-9 h-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Sort resumes"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "updated" | "score" | "name")}
            className="h-9 rounded-lg border border-input bg-surface px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="updated">Sort: Last Updated</option>
            <option value="score">Sort: Highest Score</option>
            <option value="name">Sort: Name</option>
          </select>
          <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
            <Button
              variant={view === "grid" ? "secondary" : "ghost"}
              size="icon-sm"
              aria-label="Grid view"
              onClick={() => setView("grid")}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant={view === "list" ? "secondary" : "ghost"}
              size="icon-sm"
              aria-label="List view"
              onClick={() => setView("list")}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center py-14 text-center">
            <FileText className="h-8 w-8 text-muted-foreground mb-3" />
            <p className="text-base font-semibold">No resumes found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload a PDF or DOCX resume to get started.
            </p>
            <Button asChild className="mt-4">
              <Link href="/analyze">Upload Resume</Link>
            </Button>
          </CardContent>
        </Card>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => {
            const meta = getScoreMeta(r.latest_score);
            return (
              <Card key={r.id} className="group flex flex-col overflow-hidden">
                <div className="relative h-36 border-b border-border bg-muted/40 p-4 flex items-center justify-center">
                  <div className="w-28 h-full rounded-md border border-border bg-white shadow-subtle p-2.5 space-y-1.5 overflow-hidden">
                    <div className="h-2 w-14 rounded bg-slate-800/80" />
                    <div className="h-1 w-10 rounded bg-indigo-500/70" />
                    <div className="pt-1 space-y-1">
                      <div className="h-1 w-full rounded bg-slate-200" />
                      <div className="h-1 w-5/6 rounded bg-slate-200" />
                      <div className="h-1 w-full rounded bg-slate-200" />
                      <div className="h-1 w-2/3 rounded bg-slate-200" />
                    </div>
                  </div>
                  <span
                    className={cn(
                      "absolute right-3 top-3 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                      meta.bgClass,
                      meta.textClass,
                      meta.borderClass
                    )}
                  >
                    {r.latest_score != null ? `${r.latest_score}/100` : "Unscored"}
                  </span>
                </div>
                <CardContent className="p-4 flex flex-1 flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-foreground line-clamp-1">
                        {r.title}
                      </h3>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label="Resume actions">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              setRenameTarget(r);
                              setRenameVal(r.title);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                            Rename
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={async () => {
                              await duplicateResumeLocal(r.id);
                              toast.success("Resume duplicated.");
                            }}
                          >
                            <Copy className="h-4 w-4" />
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDownload(r)}>
                            <Download className="h-4 w-4" />
                            Download PDF
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => setDeleteTarget(r)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Updated {formatDate(r.updated_at)} &bull; v{r.version_number ?? 1}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Button asChild variant="outline" size="sm" className="flex-1">
                      <Link href={`/writer?resume=${r.id}`}>
                        <PenLine className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                    </Button>
                    <Button asChild size="sm" className="flex-1">
                      <Link href="/analyze">
                        <FileSearch className="h-3.5 w-3.5" />
                        Analyze
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
                  <th className="p-4">Name</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Score</th>
                  <th className="p-4">Updated</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="p-4 font-medium text-foreground">{r.title}</td>
                    <td className="p-4">
                      <Badge variant="outline" className="uppercase text-[10px]">
                        {r.file_type}
                      </Badge>
                    </td>
                    <td className="p-4 tabular-nums">
                      {r.latest_score != null ? `${r.latest_score}/100` : "—"}
                    </td>
                    <td className="p-4 text-muted-foreground">{formatDate(r.updated_at)}</td>
                    <td className="p-4 text-right space-x-1">
                      <Button asChild variant="ghost" size="icon-sm">
                        <Link href={`/writer?resume=${r.id}`} aria-label="Edit">
                          <PenLine className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => handleDownload(r)}>
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="hover:text-destructive"
                        onClick={() => setDeleteTarget(r)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Rename Dialog */}
      <Dialog open={Boolean(renameTarget)} onOpenChange={() => setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename resume</DialogTitle>
            <DialogDescription>Give this resume version a clear label.</DialogDescription>
          </DialogHeader>
          <Input value={renameVal} onChange={(e) => setRenameVal(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (!renameTarget || !renameVal.trim()) return;
                await renameResumeLocal(renameTarget.id, renameVal.trim());
                toast.success("Resume renamed.");
                setRenameTarget(null);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete resume?</DialogTitle>
            <DialogDescription>
              This permanently removes &ldquo;{deleteTarget?.title}&rdquo; and its associated analyses. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!deleteTarget) return;
                await deleteResumeLocal(deleteTarget.id);
                toast.success("Resume deleted.");
                setDeleteTarget(null);
              }}
            >
              Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
