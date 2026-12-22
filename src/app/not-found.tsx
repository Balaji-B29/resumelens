import Link from "next/link";
import { ArrowLeft, FileSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResumeLensLogo } from "@/components/shared/logo";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-6 py-16 text-center">
      <ResumeLensLogo className="mb-10" />
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface shadow-card mb-6">
        <FileSearch className="h-6 w-6 text-primary" />
      </div>
      <p className="text-sm font-medium text-primary mb-2">404</p>
      <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3">
        Page not found
      </h1>
      <p className="max-w-md text-sm text-muted-foreground mb-8 leading-relaxed">
        We couldn&apos;t find the page you were looking for. It may have been moved or deleted.
      </p>
      <div className="flex items-center gap-3">
        <Button asChild variant="outline">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back Home
          </Link>
        </Button>
        <Button asChild>
          <Link href="/dashboard">Go to Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
