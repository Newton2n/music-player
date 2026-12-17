"use client";

import dynamic from "next/dynamic";
import { signIn, signOut, useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Disc3,
  LogIn,
  LogOut,
  Settings as SettingsIcon,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlayerStore } from "@/store/usePlayerStore";
import { useHydrated } from "@/hooks/useHydrated";
import { triggerHaptic } from "@/lib/utils";

const ConnectYouTubeCard = dynamic(
  () =>
    import("@/components/connect-youtube-card").then(
      (mod) => mod.ConnectYouTubeCard
    ),
  {
    ssr: false,
    loading: () => (
      <Skeleton className="h-28 w-full rounded-lg bg-[#EEEEEE]/10" />
    ),
  }
);

function SettingToggle({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div>
        <p className="text-sm font-semibold text-[#EEEEEE]">{label}</p>
        <p className="text-xs text-[#EEEEEE]/60">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => {
          triggerHaptic();
          onToggle();
        }}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00] ${
          checked
            ? "border-[#CF0A0A] bg-[#CF0A0A]"
            : "border-subtle bg-[#EEEEEE]/15"
        }`}
      >
        <span
          className={`pointer-events-none block h-5 w-5 rounded-full bg-[#EEEEEE] transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

function SettingToggleSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4 py-2" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-4 w-24 bg-[#EEEEEE]/10" />
        <Skeleton className="h-3 w-56 bg-[#EEEEEE]/6" />
      </div>
      <Skeleton className="h-7 w-12 shrink-0 rounded-full bg-[#EEEEEE]/10" />
    </div>
  );
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const hydrated = useHydrated();
  const queryClient = useQueryClient();

  const autoplay = usePlayerStore((s) => s.autoplay);
  const toggleAutoplay = usePlayerStore((s) => s.toggleAutoplay);
  const defaultAudioOnly = usePlayerStore((s) => s.defaultAudioOnly);
  const setDefaultAudioOnly = usePlayerStore((s) => s.setDefaultAudioOnly);
  const clearHistory = usePlayerStore((s) => s.clearHistory);
  const clearQueue = usePlayerStore((s) => s.clearQueue);
  const clearRecentSearches = usePlayerStore((s) => s.clearRecentSearches);

  const handleClearCacheAndHistory = async () => {
    triggerHaptic();
    clearHistory();
    clearQueue();
    clearRecentSearches();
    queryClient.clear();
    if (typeof window !== "undefined" && "caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    toast.success("Cache and history cleared");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex items-center gap-2.5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#CF0A0A]/15 text-[#CF0A0A]">
          <SettingsIcon className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#EEEEEE]">
            Settings
          </h1>
          <p className="text-xs text-[#EEEEEE]/60">
            Account, playback preferences, and storage.
          </p>
        </div>
      </div>

      {/* Account & Personalization */}
      <section className="space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#EEEEEE]/60">
          Account &amp; Personalization
        </h2>

        <div className="flex flex-col gap-3 rounded-lg border border-subtle surface-6 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EEEEEE]/10 text-[#EEEEEE]">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#EEEEEE]">
                App Account (Google)
              </h3>
              <p className="text-xs text-[#EEEEEE]/60">
                {session?.user?.email
                  ? `Signed in as ${session.user.name ?? session.user.email}`
                  : "Sign in with Google for app identity and YouTube library access."}
              </p>
            </div>
          </div>

          {session?.user ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => signOut()}
              className="h-11 rounded-full border-subtle text-[#CF0A0A] hover:text-[#CF0A0A]"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          ) : (
            <Button
              onClick={() => signIn("google")}
              size="sm"
              className="h-11 rounded-full bg-[#EEEEEE] text-black hover:bg-[#EEEEEE]/90"
            >
              <LogIn className="h-4 w-4" />
              Sign in with Google
            </Button>
          )}
        </div>

        <ConnectYouTubeCard />
      </section>

      {/* Playback */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#EEEEEE]/60">
          Playback
        </h2>
        <div className="divide-y divide-[#EEEEEE]/10 rounded-lg border border-subtle surface-6 px-5 py-3">
          {!hydrated ? (
            <>
              <SettingToggleSkeleton />
              <SettingToggleSkeleton />
            </>
          ) : (
            <>
              <SettingToggle
                label="Autoplay"
                description="Keep playing recommended songs when your queue ends."
                checked={autoplay}
                onToggle={toggleAutoplay}
              />
              <SettingToggle
                label="Audio-only default"
                description="Start new tracks in Song mode instead of Video mode."
                checked={defaultAudioOnly}
                onToggle={() => setDefaultAudioOnly(!defaultAudioOnly)}
              />
            </>
          )}
        </div>
      </section>

      {/* Storage & Data */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#EEEEEE]/60">
          Storage &amp; Data
        </h2>
        <div className="flex flex-col gap-3 rounded-lg border border-subtle surface-6 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#EEEEEE]">
              Clear cache and history
            </h3>
            <p className="text-xs text-[#EEEEEE]/60">
              Removes listening history, recent searches, queue, and cached app
              data.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleClearCacheAndHistory()}
            disabled={!hydrated}
            className="h-11 shrink-0 rounded-full border-subtle text-[#CF0A0A] hover:text-[#CF0A0A]"
          >
            <Trash2 className="h-4 w-4" />
            Clear data
          </Button>
        </div>
      </section>

      {/* About */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#EEEEEE]/60">
          About
        </h2>
        <div className="flex items-start gap-3 rounded-lg border border-subtle surface-6 p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#CF0A0A]/15 text-[#CF0A0A]">
            <Disc3 className="h-5 w-5" />
          </div>
          <div className="space-y-1 text-xs text-[#EEEEEE]/70">
            <p className="text-sm font-bold text-[#EEEEEE]">Melody Online</p>
            <p>
              Your music, online. Built as an audio-first PWA using the official
              YouTube IFrame Player API and Media Session controls.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
