"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Download,
  Loader2,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { EXPERIENCE_LEVELS, PLANS } from "@/constants";
import { useAppData } from "@/hooks/use-app-data";
import { createClient } from "@/lib/supabase/client";
import type { ExperienceLevel } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/primitives";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/overlays";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/menus";

export default function SettingsPage() {
  const router = useRouter();
  const {
    demoMode,
    profile,
    plan,
    resumes,
    analyses,
    updateProfileLocal,
    deleteResumeLocal,
  } = useAppData();

  const [fullName, setFullName] = React.useState(profile?.full_name || "");
  const [targetRole, setTargetRole] = React.useState(profile?.target_role || "");
  const [industry, setIndustry] = React.useState(profile?.industry || "");
  const [experienceLevel, setExperienceLevel] = React.useState<ExperienceLevel>(
    profile?.experience_level || "mid"
  );
  const [saving, setSaving] = React.useState(false);

  const [emailAnalysis, setEmailAnalysis] = React.useState(
    profile?.preferences?.email_analysis_complete ?? true
  );
  const [emailUpdates, setEmailUpdates] = React.useState(
    profile?.preferences?.email_product_updates ?? false
  );
  const [emailBilling, setEmailBilling] = React.useState(
    profile?.preferences?.email_subscription_reminders ?? true
  );
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setTargetRole(profile.target_role || "");
      setIndustry(profile.industry || "");
      if (profile.experience_level) setExperienceLevel(profile.experience_level);
    }
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfileLocal({
        full_name: fullName.trim(),
        target_role: targetRole.trim() || null,
        industry: industry.trim() || null,
        experience_level: experienceLevel,
      });
      toast.success("Profile settings updated.");
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = async () => {
    if (demoMode) {
      const payload = {
        exportedAt: new Date().toISOString(),
        note: "Demo Mode sample export",
        profile,
        resumes,
        analyses,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "resumelens-demo-data.json";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Exported demo data JSON.");
      return;
    }

    const res = await fetch("/api/account/export");
    if (!res.ok) {
      toast.error("Failed to export account data.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resumelens-personal-data.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Personal data exported.");
  };

  const handleDeleteAllResumes = async () => {
    for (const r of resumes) {
      await deleteResumeLocal(r.id);
    }
    toast.success("All resume records removed.");
  };

  const handleDeleteAccount = async () => {
    if (demoMode) {
      toast.info("Account deletion is disabled in Demo Mode.");
      setDeleteDialogOpen(false);
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch("/api/account/delete", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "Unable to delete account.");
        return;
      }
      toast.success("Account permanently deleted.");
      router.push("/");
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Settings
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your profile, appearance, notifications, privacy controls, and billing.
        </p>
      </div>

      <Tabs defaultValue="profile" className="space-y-5">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Profile Details</CardTitle>
              <CardDescription>
                Defaults used across analyses, writing tools, and cover letters.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
                <div className="space-y-1.5">
                  <Label htmlFor="set-name">Full name</Label>
                  <Input
                    id="set-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-email">Email</Label>
                  <Input id="set-email" value={profile?.email || ""} disabled />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-role">Target job role</Label>
                    <Input
                      id="set-role"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-industry">Industry</Label>
                    <Input
                      id="set-industry"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Experience level</Label>
                  <Select
                    value={experienceLevel}
                    onValueChange={(v) => setExperienceLevel(v as ExperienceLevel)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPERIENCE_LEVELS.map((l) => (
                        <SelectItem key={l.value} value={l.value}>
                          {l.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Profile
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                ResumeLens is currently styled with the fixed Sunset Liquid Glass theme.
              </CardDescription>
            </CardHeader>
            <CardContent className="max-w-xl">
              <div className="rounded-xl border border-white/30 bg-white/15 p-4 flex items-center gap-4">
                <div
                  className="h-10 w-24 shrink-0 rounded-full border border-white/40"
                  style={{
                    background:
                      "linear-gradient(90deg, #F59E0B 0%, #F43F5E 52%, #9333EA 100%)",
                  }}
                />
                <div>
                  <p className="text-sm font-semibold text-white">Sunset Liquid Glass</p>
                  <p className="text-xs text-muted-foreground">
                    Warm terracotta, coral rose, and magenta frosted glass across all screens.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 max-w-xl">
              {[
                {
                  label: "Analysis completion",
                  desc: "Notify when a detailed report finishes processing.",
                  checked: emailAnalysis,
                  onChange: setEmailAnalysis,
                },
                {
                  label: "Product announcements",
                  desc: "Occasional updates about new templates and career tools.",
                  checked: emailUpdates,
                  onChange: setEmailUpdates,
                },
                {
                  label: "Subscription reminders",
                  desc: "Important billing and quota reset notifications.",
                  checked: emailBilling,
                  onChange: setEmailBilling,
                },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch
                    checked={item.checked}
                    onCheckedChange={(v) => {
                      item.onChange(v);
                      toast.success("Preference updated.");
                    }}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="privacy">
          <Card>
            <CardHeader>
              <CardTitle>Privacy &amp; Data Control</CardTitle>
              <CardDescription>
                Download or permanently erase your uploaded documents and history.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-xl">
              <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium">Download personal data</p>
                  <p className="text-xs text-muted-foreground">
                    Export profile, resumes, reports, cover letters, and sessions as JSON.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleExportData}>
                  <Download className="h-4 w-4" />
                  Export JSON
                </Button>
              </div>
              <div className="flex flex-col gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-destructive">Delete all resume data</p>
                  <p className="text-xs text-muted-foreground">
                    Removes all {resumes.length} stored resume record(s) and analyses.
                  </p>
                </div>
                <Button variant="destructive" size="sm" onClick={handleDeleteAllResumes}>
                  <Trash2 className="h-4 w-4" />
                  Delete All
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="account">
          <Card>
            <CardHeader>
              <CardTitle>Account Security</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 max-w-xl">
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  onClick={async () => {
                    if (demoMode) {
                      toast.info("Password changes require live Supabase Auth.");
                      return;
                    }
                    const supabase = createClient();
                    await supabase.auth.signOut();
                    router.push("/sign-in");
                  }}
                >
                  Sign Out
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/forgot-password">Change Password</Link>
                </Button>
              </div>
              <div className="pt-4 border-t border-border">
                <p className="text-sm font-semibold text-destructive mb-1">Danger Zone</p>
                <p className="text-xs text-muted-foreground mb-3">
                  Deleting your account permanently removes your profile, database records, and stored resume files.
                </p>
                <Button variant="destructive" size="sm" onClick={() => setDeleteDialogOpen(true)}>
                  Delete Account
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing">
          <Card>
            <CardHeader>
              <CardTitle>Billing Summary</CardTitle>
              <CardDescription>
                Active plan: <strong>{PLANS[plan].name}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link href="/subscription">Manage Plan &amp; Billing</Link>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              This permanently erases your account, resumes, reports, and stored PDF/DOCX files. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteAccount} disabled={deleting}>
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Delete Account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
