"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { EXPERIENCE_LEVELS } from "@/constants";
import { useAppData } from "@/hooks/use-app-data";
import type { ExperienceLevel } from "@/types";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/menus";

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, updateProfileLocal } = useAppData();

  const [fullName, setFullName] = React.useState(profile?.full_name || "");
  const [experienceLevel, setExperienceLevel] = React.useState<ExperienceLevel>(
    profile?.experience_level || "mid"
  );
  const [targetRole, setTargetRole] = React.useState(profile?.target_role || "");
  const [industry, setIndustry] = React.useState(profile?.industry || "");
  const [careerGoal, setCareerGoal] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error("Please enter your full name.");
      return;
    }
    setSaving(true);
    try {
      await updateProfileLocal({
        full_name: fullName.trim(),
        experience_level: experienceLevel,
        target_role: targetRole.trim() || null,
        industry: industry.trim() || null,
        onboarding_completed: true,
      });
      toast.success("Preferences saved!");
      router.push("/dashboard");
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    await updateProfileLocal({ onboarding_completed: true });
    router.push("/dashboard");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1.5">
          Personalize your workspace
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Tell us about your goals
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          This helps tailor feedback defaults and templates. You can update this anytime in Settings.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="ob-name">Full name</Label>
          <Input
            id="ob-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Morgan"
            required
          />
        </div>

        <div className="space-y-2">
          <Label>Experience level</Label>
          <Select
            value={experienceLevel}
            onValueChange={(v) => setExperienceLevel(v as ExperienceLevel)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select experience level" />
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ob-role">Target job role</Label>
            <Input
              id="ob-role"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Product Manager"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ob-industry">Industry</Label>
            <Input
              id="ob-industry"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="Technology, Finance..."
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ob-goal">Primary career goal (optional)</Label>
          <Textarea
            id="ob-goal"
            rows={2}
            value={careerGoal}
            onChange={(e) => setCareerGoal(e.target.value)}
            placeholder="e.g., Transition from support engineering to frontend development."
          />
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Continue to Dashboard
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={handleSkip}>
            Skip for now
          </Button>
        </div>
      </form>
    </div>
  );
}
