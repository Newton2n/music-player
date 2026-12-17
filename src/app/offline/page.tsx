"use client";

import { useEffect } from "react";
import Link from "next/link";
import { WifiOff, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  useEffect(() => {
    document.title = "Offline | Melody Online";
  }, []);

  return (
    <div className="flex min-h-[65dvh] flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#CF0A0A]/15 text-[#CF0A0A]">
        <WifiOff className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#EEEEEE]">
        You&apos;re offline
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#EEEEEE]/60">
        Melody Online needs an internet connection to stream music. Your saved
        queue and history are still available.
      </p>
      <div className="mt-6 flex gap-3">
        <Button
          onClick={() => window.location.reload()}
          className="rounded-full bg-[#CF0A0A] text-[#EEEEEE] hover:bg-[#DC5F00]"
        >
          <RefreshCw className="h-4 w-4" />
          Try again
        </Button>
        <Button
          asChild
          variant="outline"
          className="rounded-full border-subtle text-[#EEEEEE]"
        >
          <Link href="/library">Open Library</Link>
        </Button>
      </div>
    </div>
  );
}
