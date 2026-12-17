"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Compass,
  Disc3,
  Home,
  Library,
  ListMusic,
  Search,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { AuthButton } from "@/components/auth-button";
import { InstallPwaButton } from "@/components/install-pwa-button";
import { MiniPlayer } from "@/components/player/mini-player";
import { NowPlayingSheet } from "@/components/player/now-playing-sheet";
import { usePlayerStore } from "@/store/usePlayerStore";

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
  const userQueueLength = usePlayerStore((s) => s.userQueue.length);
  const autoplayQueueLength = usePlayerStore((s) => s.autoplayQueue.length);
  const autoplay = usePlayerStore((s) => s.autoplay);
  const queueLength = userQueueLength + (autoplay ? autoplayQueueLength : 0);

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
    <div className="min-h-screen bg-black text-[#EEEEEE]">
      {/* Slim Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-subtle bg-black md:flex">
        <div className="flex h-16 items-center gap-2.5 px-5">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-none"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#CF0A0A] text-[#EEEEEE]">
              <Disc3 className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight">Musi Tube</span>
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
                  "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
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
      <div className="flex min-h-screen flex-col md:pl-56">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-subtle bg-black px-4 md:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 md:hidden"
            aria-label="Musi Tube Home"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#CF0A0A] text-[#EEEEEE]">
              <Disc3 className="h-4 w-4" />
            </div>
            <span className="font-bold tracking-tight">Musi Tube</span>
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
              className="h-9 rounded-full border-subtle surface-6 pl-9 pr-4 text-[#EEEEEE] placeholder:text-[#EEEEEE]/50"
            />
          </form>

          <div className="flex items-center gap-2">
            <InstallPwaButton />
            <AuthButton />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-36 pt-5 md:px-6 md:pb-24">
          {children}
        </main>
      </div>

      {/* Persistent Mini Player & Full-screen Now Playing Sheet */}
      <MiniPlayer />
      <NowPlayingSheet />

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="player-blur fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-subtle px-2 md:hidden"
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
              className={cn(
                "flex min-w-[60px] flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium transition-colors",
                active ? "text-[#CF0A0A]" : "text-[#EEEEEE]/60 hover:text-[#EEEEEE]"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
