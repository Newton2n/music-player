"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { usePlayerStore } from "@/store/usePlayerStore";
import { useHydrated } from "@/hooks/useHydrated";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallPwaButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const hydrated = useHydrated();
  const hasPlayedOnce = usePlayerStore((s) => s.hasPlayedOnce);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(display-mode: standalone)").matches
    ) {
      setIsInstalled(true);
      return;
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      toast.success("Melody Online installed!");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  if (!hydrated || isInstalled || !deferredPrompt || !hasPlayedOnce) {
    return null;
  }

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          onClick={handleInstall}
          className="h-11 gap-1.5 rounded-full border-subtle px-3.5 text-[#EEEEEE] hover:border-[#DC5F00]/60 active:scale-[0.97]"
          aria-label="Install Melody Online app"
        >
          <Download className="h-4 w-4 text-[#CF0A0A]" />
          <span className="hidden md:inline">Install App</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>Install Melody Online</TooltipContent>
    </Tooltip>
  );
}
