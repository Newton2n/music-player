"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Compass,
  Home,
  Library,
  ListMusic,
  Search,
  Settings,
  WifiOff,
} from "lucide-react";
import { cn, triggerHaptic } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/Logo";
import { AuthButton } from "@/components/auth-button";
import { InstallPwaButton } from "@/components/install-pwa-button";
import { MiniPlayer } from "@/components/player/mini-player";
import { usePlayerStore } from "@/store/usePlayerStore";
import { useHydrated } from "@/hooks/useHydrated";

const NowPlayingSheet = dynamic(
  () =>
    import("@/components/player/now-playing-sheet").then(
      (mod) => mod.NowPlayingSheet
    ),
  { ssr: false }
);

const MOBILE_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/library", label: "Library", icon: Library },
  { href: "/search", label: "Search", icon: Search },
];

const DESKTOP_NAV = [
  ...MOBILE_NAV,
  { href: "/queue", label: "Queue", icon: ListMusic },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [quickQuery, setQuickQuery] = useState("");
  const [isOffline, setIsOffline] = useState(false);
  const hydrated = useHydrated();

  const persistedTrack = usePlayerStore((s) => s.current);
  const userQueueLength = usePlayerStore((s) => s.userQueue.length);
  const autoplayQueueLength = usePlayerStore((s) => s.autoplayQueue.length);
  const autoplay = usePlayerStore((s) => s.autoplay);
  const currentTrack = hydrated ? persistedTrack : null;
  const queueLength = hydrated
    ? userQueueLength + (autoplay ? autoplayQueueLength : 0)
    : 0;

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOffline(!navigator.onLine);
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (!trimmed) {
      router.push("/search");
      return;
    }
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div
      className={cn(
        "min-h-[100dvh] bg-black text-[#EEEEEE]",
        currentTrack && "xl:pr-[380px]"
      )}
    >
      {/* Screen-reader live announcement for track changes */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {currentTrack
          ? `Now playing ${currentTrack.title} by ${
              currentTrack.artist || currentTrack.channelTitle
            }`
          : ""}
      </div>

      {/* Slim Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-subtle bg-black md:flex">
        <div className="flex h-16 items-center px-5">
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00]"
            aria-label="Melody Online Home"
          >
            <Logo size={32} showWordmark />
          </Link>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 py-3">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors active:scale-[0.97]",
                  active
                    ? "surface-10 text-[#EEEEEE]"
                    : "text-[#EEEEEE]/60 hover:surface-6 hover:text-[#EEEEEE]"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn("h-4 w-4", active && "text-[#CF0A0A]")}
                  />
                  {item.label}
                </span>
                {item.href === "/queue" && queueLength > 0 && (
                  <span className="rounded-full surface-10 px-2 py-0.5 text-[11px] font-semibold text-[#EEEEEE]">
                    {queueLength}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="m-3 rounded-lg border border-subtle surface-6 p-3 text-[11px] text-[#EEEEEE]/60">
          <p className="font-semibold text-[#EEEEEE]">Shortcuts</p>
          <div className="mt-1.5 grid grid-cols-2 gap-y-1">
            <span>Space: Play</span>
            <span>M: Mute</span>
            <span>J / L: ±10s</span>
            <span>N / P: Skip</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-h-[100dvh] flex-col md:pl-56">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-subtle bg-black/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md md:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg md:hidden"
            aria-label="Melody Online Home"
          >
            <Logo size={32} showWordmark />
          </Link>

          <form
            onSubmit={handleQuickSearch}
            className="relative hidden max-w-md flex-1 sm:block"
            role="search"
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#EEEEEE]/60" />
            <Input
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Search songs, artists, albums..."
              aria-label="Quick search"
              className="h-11 rounded-full border-subtle surface-6 pl-10 pr-4 text-sm text-[#EEEEEE] placeholder:text-[#EEEEEE]/50 focus-visible:ring-[#DC5F00]"
            />
          </form>

          <div className="flex items-center gap-2">
            <InstallPwaButton />
            <AuthButton />
          </div>
        </header>

        {isOffline && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 border-b border-[#DC5F00]/40 bg-[#DC5F00]/15 px-4 py-2 text-xs font-medium text-[#EEEEEE]"
          >
            <WifiOff className="h-3.5 w-3.5 text-[#DC5F00]" />
            <span>
              You&apos;re offline. Saved playlists and history are still usable.
            </span>
          </div>
        )}

        <main
          key={pathname}
          className="animate-page-fade mx-auto w-full max-w-[1400px] flex-1 px-4 pb-[calc(140px+env(safe-area-inset-bottom))] pt-5 md:px-6 md:pb-24"
        >
          {children}
        </main>
      </div>

      {/* Persistent Mini Player & Now Playing (Sheet on mobile, Docked Right on xl) */}
      <MiniPlayer />
      <NowPlayingSheet />

      {/* Mobile Bottom Nav (56px + safe-area-inset-bottom) */}
      <nav
        aria-label="Mobile navigation"
        className="player-blur fixed inset-x-0 bottom-0 z-30 flex h-[calc(56px+env(safe-area-inset-bottom))] items-start justify-around border-t border-subtle px-2 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => triggerHaptic(8)}
              className={cn(
                "relative flex h-14 min-w-[64px] flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium transition-colors active:scale-[0.97]",
                active
                  ? "text-[#EEEEEE]"
                  : "text-[#EEEEEE]/60 hover:text-[#EEEEEE]"
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2px] w-8 rounded-full bg-[#CF0A0A]"
                />
              )}
              <Icon className={cn("h-5 w-5", active && "text-[#CF0A0A]")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
