"use client";

import Link from "next/link";
import { WifiOff, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/15 text-primary">
        <WifiOff className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-2xl font-bold tracking-tight">
        You are offline
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Musi Tube needs an internet connection to stream YouTube music and
        videos. Check your connection and try again.
      </p>
      <div className="mt-6 flex gap-3">
        <Button
          onClick={() => window.location.reload()}
          className="rounded-full"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/">Go Home</Link>
        </Button>
      </div>
    </div>
  );
}
