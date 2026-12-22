"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Eye,
  FileSearch,
  FileText,
  FolderOpen,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  PenLine,
  Search,
  Settings,
  Sparkles,
  Target,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PLANS } from "@/constants";
import { useAppData } from "@/hooks/use-app-data";
import { createClient } from "@/lib/supabase/client";
import { cn, formatRelativeDate, getFirstName } from "@/lib/utils";
import { DemoBanner } from "@/components/shared/demo-banner";
import { ResumeLensLogo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/primitives";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/overlays";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/menus";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Workspace",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Analyze Resume", href: "/analyze", icon: FileSearch },
      { label: "My Resumes", href: "/resumes", icon: FolderOpen },
      { label: "Job Matcher", href: "/job-matcher", icon: Target },
      { label: "AI Resume Writer", href: "/writer", icon: PenLine },
    ],
  },
  {
    title: "Career Tools",
    items: [
      { label: "Cover Letters", href: "/cover-letters", icon: FileText },
      { label: "Interview Prep", href: "/interview", icon: MessageSquareText },
      { label: "Recruiter View", href: "/recruiter-view", icon: Eye, badge: "AI" },
    ],
  },
  {
    title: "Management",
    items: [
      { label: "Analysis History", href: "/history", icon: History },
      { label: "Subscription", href: "/subscription", icon: CreditCard },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function resolvePageTitle(pathname: string): { title: string; section: string } {
  if (pathname.startsWith("/reports/")) {
    return { title: "Analysis Report", section: "Workspace" };
  }
  for (const group of NAV_GROUPS) {
    const found = group.items.find(
      (i) => pathname === i.href || pathname.startsWith(`${i.href}/`)
    );
    if (found) return { title: found.label, section: group.title };
  }
  return { title: "Dashboard", section: "Workspace" };
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    demoMode,
    profile,
    plan,
    analysesUsedThisMonth,
    analysesLimit,
    notifications,
    markAllNotificationsRead,
  } = useAppData();

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [cmdOpen, setCmdOpen] = React.useState(false);
  const [cmdQuery, setCmdQuery] = React.useState("");

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const remaining = Math.max(0, analysesLimit - analysesUsedThisMonth);
  const usagePct =
    analysesLimit > 0 ? Math.min(100, (analysesUsedThisMonth / analysesLimit) * 100) : 0;
  const pageMeta = resolvePageTitle(pathname);
  const displayName = profile?.full_name || getFirstName(null, profile?.email) || "Account";
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  // Ctrl/Cmd + K command palette
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleSignOut = async () => {
    if (demoMode) {
      toast.info("You are viewing Demo Mode. Returning to the landing page.");
      router.push("/");
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    toast.success("Signed out.");
    router.push("/");
  };

  const filteredCmdItems = ALL_NAV_ITEMS.filter((i) =>
    i.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  const renderSidebarContent = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col">
        {/* Brand row */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-border px-4",
            isCollapsed ? "justify-center" : "justify-between"
          )}
        >
          <Link href="/" className="overflow-hidden" aria-label="ResumeLens Home">
            <ResumeLensLogo size="sm" showWordmark={!isCollapsed} />
          </Link>
          {isMobile && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label="Dashboard navigation"
          className="flex-1 overflow-y-auto px-3 py-4 space-y-6"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {!isCollapsed && (
                <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.title}
                </p>
              )}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));

                  const linkEl = (
                    <Link
                      href={item.href}
                      onClick={() => isMobile && setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        isCollapsed && "justify-center px-0"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!isCollapsed && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.badge && (
                            <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  );

                  return (
                    <li key={item.href}>
                      {isCollapsed ? (
                        <Tooltip>
                          <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                          <TooltipContent side="right">{item.label}</TooltipContent>
                        </Tooltip>
                      ) : (
                        linkEl
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Usage & Account */}
        <div className="shrink-0 border-t border-border p-3 space-y-3">
          {!isCollapsed && (
            <div className="rounded-xl border border-border bg-background p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">Monthly Credits</span>
                <span className="tabular-nums text-muted-foreground">
                  {remaining}/{analysesLimit} left
                </span>
              </div>
              <Progress value={usagePct} />
              {plan !== "premium" && (
                <Button asChild size="sm" className="w-full h-7 text-xs">
                  <Link href="/subscription">
                    <Sparkles className="h-3 w-3" />
                    {plan === "free" ? "Upgrade to Pro" : "Upgrade Plan"}
                  </Link>
                </Button>
              )}
            </div>
          )}

          <div
            className={cn(
              "flex items-center gap-2.5 rounded-lg p-1.5",
              isCollapsed ? "justify-center" : "justify-between"
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                {initials || "U"}
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {displayName}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {PLANS[plan].name} plan
                  </p>
                </div>
              )}
            </div>
            {!isCollapsed && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Sign out"
                onClick={handleSignOut}
                className="text-muted-foreground hover:text-destructive shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "relative hidden lg:flex flex-col border-r border-border bg-surface transition-[width] duration-200 shrink-0 sticky top-0 h-screen",
          collapsed ? "w-[72px]" : "w-[256px]"
        )}
      >
        {renderSidebarContent(false)}
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3 top-20 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground shadow-subtle hover:text-foreground transition-colors"
        >
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-[272px] border-r border-border bg-surface shadow-elevated">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <DemoBanner />

        {/* Top header */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden shrink-0"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span>{pageMeta.section}</span>
                <span>/</span>
                <span className="text-foreground font-medium truncate">
                  {pageMeta.title}
                </span>
              </div>
              <h1 className="text-base font-semibold text-foreground truncate sm:text-sm sm:leading-tight">
                {pageMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search…</span>
              <kbd className="ml-2 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="sm:hidden"
              aria-label="Search commands"
              onClick={() => setCmdOpen(true)}
            >
              <Search className="h-4 w-4" />
            </Button>

            <ThemeToggle />

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Notifications"
                  className="relative text-muted-foreground hover:text-foreground"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <div className="flex items-center justify-between px-2.5 py-1.5">
                  <span className="text-xs font-semibold">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllNotificationsRead()}
                      className="text-[11px] font-medium text-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                    No notifications yet.
                  </p>
                ) : (
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.slice(0, 6).map((n) => (
                      <div
                        key={n.id}
                        className={cn(
                          "rounded-lg px-2.5 py-2 text-xs",
                          !n.is_read && "bg-primary/5"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">{n.title}</span>
                          <span className="text-[10px] text-muted-foreground shrink-0">
                            {formatRelativeDate(n.created_at)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-muted-foreground leading-relaxed">
                          {n.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Profile dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Open profile menu"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {initials || "U"}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="text-sm font-semibold text-foreground truncate">{displayName}</p>
                  <p className="text-xs font-normal text-muted-foreground truncate">
                    {profile?.email || "Demo account"}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/settings">
                    <User className="h-4 w-4" />
                    Settings & Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/subscription">
                    <CreditCard className="h-4 w-4" />
                    Subscription ({PLANS[plan].name})
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                  {demoMode ? "Exit Demo" : "Sign Out"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Command Palette */}
      <Dialog open={cmdOpen} onOpenChange={setCmdOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden gap-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Command palette</DialogTitle>
            <DialogDescription>Jump to any page inside ResumeLens.</DialogDescription>
          </DialogHeader>
          <div className="flex items-center border-b border-border px-3">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <Input
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              placeholder="Jump to a tool or page…"
              className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none h-12 bg-transparent"
              autoFocus
            />
          </div>
          <div className="max-h-72 overflow-y-auto p-2">
            {filteredCmdItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No matching pages.
              </p>
            ) : (
              filteredCmdItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      router.push(item.href);
                      setCmdOpen(false);
                      setCmdQuery("");
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-muted transition-colors text-left"
                  >
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <span className="flex-1">{item.label}</span>
                    {item.badge && <Badge variant="default">{item.badge}</Badge>}
                  </button>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
