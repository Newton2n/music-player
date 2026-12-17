"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Disc3,
  Home,
  Library,
  ListMusic,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { AuthButton } from "@/components/auth-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { InstallPwaButton } from "@/components/install-pwa-button";
import { MiniPlayer } from "@/components/player/mini-player";
import { NowPlayingSheet } from "@/components/player/now-playing-sheet";
import { usePlayerStore } from "@/store/usePlayerStore";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/library", label: "Library", icon: Library },
  { href: "/queue", label: "Queue", icon: ListMusic },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [quickQuery, setQuickQuery] = useState("");
  const queueLength = usePlayerStore((s) => s.queue.length);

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
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border/70 bg-card/70 backdrop-blur-xl md:flex">
        <div className="flex h-16 items-center gap-2.5 px-5">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Disc3 className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">Musi Tube</span>
          </Link>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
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
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.href === "/queue" && queueLength > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                      active
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-secondary text-foreground"
                    )}
                  >
                    {queueLength}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="m-3 rounded-2xl border border-border/60 bg-background/60 p-3.5 text-xs text-muted-foreground">
          <p className="font-semibold text-foreground">Shortcuts</p>
          <div className="mt-2 grid grid-cols-2 gap-y-1 text-[11px]">
            <span>Space: Play/Pause</span>
            <span>M: Mute</span>
            <span>J / L: ±10s</span>
            <span>N / P: Next/Prev</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col md:pl-64">
        {/* Sticky Top Header */}
        <header className="glass-surface sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border/60 px-4 md:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 md:hidden"
            aria-label="Musi Tube Home"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Disc3 className="h-4 w-4" />
            </div>
            <span className="font-bold tracking-tight">Musi Tube</span>
          </Link>

          <form
            onSubmit={handleQuickSearch}
            className="relative hidden max-w-md flex-1 sm:block"
            role="search"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Search music, videos, playlists..."
              aria-label="Quick search"
              className="h-9 rounded-full pl-9 pr-4"
            />
          </form>

          <div className="flex items-center gap-2">
            <InstallPwaButton />
            <ThemeToggle />
            <AuthButton />
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-36 pt-5 md:px-6 md:pb-28">
          {children}
        </main>
      </div>

      {/* Persistent Mini Player & Full-screen Now Playing Sheet */}
      <MiniPlayer />
      <NowPlayingSheet />

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="glass-surface fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-border/70 px-2 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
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
                "flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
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
