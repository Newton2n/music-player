"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Link2, Loader2, Music2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { MoodChips } from "@/components/mood-chips";
import { FeedRow } from "@/components/feed-row";
import { fetchApiJson } from "@/lib/youtube-client";
import type { HomeFeedResponse } from "@/types/youtube";

function getClientRegion(): string {
  if (typeof navigator === "undefined") return "US";
  const parts = navigator.language.split("-");
  if (parts.length === 2 && /^[A-Z]{2}$/i.test(parts[1])) {
    return parts[1].toUpperCase();
  }
  return "US";
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function FeedRowSkeleton() {
  return (
    <section className="space-y-3">
      <Skeleton className="h-6 w-44 bg-[#EEEEEE]/10" />
      <div className="-mx-4 flex gap-3.5 overflow-x-auto px-4 pb-2 no-scrollbar md:-mx-6 md:px-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="w-[42vw] max-w-[176px] shrink-0 space-y-2"
          >
            <Skeleton className="aspect-square w-full rounded-lg bg-[#EEEEEE]/10" />
            <Skeleton className="h-3.5 w-4/5 bg-[#EEEEEE]/10" />
            <Skeleton className="h-3 w-1/2 bg-[#EEEEEE]/6" />
          </div>
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [selectedChip, setSelectedChip] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const fallbackToastShownRef = useRef(false);
  // Start with deterministic values that are identical on the server and
  // client, then resolve browser locale/time-zone dependent values after mount.
  const [regionCode, setRegionCode] = useState("US");
  const [greeting, setGreeting] = useState("Welcome back");

  useEffect(() => {
    setRegionCode(getClientRegion());
    setGreeting(getGreeting());
  }, []);

  const homeQuery = useInfiniteQuery({
    queryKey: [
      "home-feed",
      selectedChip ?? "default",
      regionCode,
      session?.user?.id ?? "guest",
    ],
    queryFn: ({ pageParam = 0 }) => {
      const params = new URLSearchParams({
        region: regionCode,
        continuation: String(pageParam),
      });
      if (selectedChip) {
        params.set("chip", selectedChip);
      }
      return fetchApiJson<HomeFeedResponse>(`/api/home?${params.toString()}`, {
        silentError: true,
      });
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.hasContinuation ? lastPage.continuationIndex + 1 : undefined,
    staleTime: 1000 * 60 * 5,
  });

  const firstPage = homeQuery.data?.pages[0];

  useEffect(() => {
    if (
      firstPage?.source === "official" &&
      firstPage.fallbackReason &&
      !fallbackToastShownRef.current
    ) {
      fallbackToastShownRef.current = true;
      toast.warning("Showing trending music", {
        description: firstPage.fallbackReason,
      });
    }
  }, [firstPage?.source, firstPage?.fallbackReason]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          homeQuery.hasNextPage &&
          !homeQuery.isFetchingNextPage
        ) {
          void homeQuery.fetchNextPage();
        }
      },
      { rootMargin: "240px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    homeQuery.hasNextPage,
    homeQuery.isFetchingNextPage,
    homeQuery.fetchNextPage,
  ]);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    fallbackToastShownRef.current = false;
    try {
      const params = new URLSearchParams({
        region: regionCode,
        continuation: "0",
        refresh: "1",
      });
      if (selectedChip) {
        params.set("chip", selectedChip);
      }
      const fresh = await fetchApiJson<HomeFeedResponse>(
        `/api/home?${params.toString()}`,
        { silentError: true }
      );
      queryClient.setQueryData(
        [
          "home-feed",
          selectedChip ?? "default",
          regionCode,
          session?.user?.id ?? "guest",
        ],
        { pages: [fresh], pageParams: [0] }
      );
    } catch {
      await homeQuery.refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY <= 0) {
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null || window.scrollY > 0) return;
    const delta = (e.touches[0]?.clientY ?? 0) - touchStartYRef.current;
    if (delta > 0) {
      setPullDistance(Math.min(delta, 96));
    }
  };

  const handleTouchEnd = () => {
    if (pullDistance >= 64) {
      void handleRefresh();
    }
    touchStartYRef.current = null;
    setPullDistance(0);
  };

  const chips = firstPage?.chips ?? [];
  const allSections = homeQuery.data?.pages.flatMap((p) => p.sections) ?? [];
  const isConnected = Boolean(firstPage?.isConnected);
  const firstName = session?.user?.name?.split(" ")[0];

  return (
    <div
      className="space-y-6"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Pull-to-refresh indicator */}
      {(pullDistance > 16 || isRefreshing) && (
        <div className="flex items-center justify-center gap-2 py-1 text-xs text-[#EEEEEE]/70">
          <Loader2
            className={`h-4 w-4 ${
              isRefreshing ? "animate-spin text-[#CF0A0A]" : ""
            }`}
          />
          <span>
            {isRefreshing
              ? "Refreshing feed..."
              : pullDistance >= 64
              ? "Release to refresh"
              : "Pull to refresh"}
          </span>
        </div>
      )}

      {/* Greeting Header with Avatar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {session?.user && (
            <Avatar className="h-9 w-9 border border-subtle">
              <AvatarImage
                src={session.user.image ?? undefined}
                alt={session.user.name ?? "User"}
              />
              <AvatarFallback>{firstName?.[0] ?? "M"}</AvatarFallback>
            </Avatar>
          )}
          <div>
            <h1 className="min-h-[1.75rem] text-xl font-bold tracking-tight text-[#EEEEEE] sm:min-h-[2rem] sm:text-2xl">
              {firstName ? `${greeting}, ${firstName}` : greeting}
            </h1>
          </div>
        </div>

        <IconButton
          onClick={handleRefresh}
          disabled={isRefreshing || homeQuery.isLoading}
          aria-label="Refresh home feed"
        >
          <RefreshCw
            className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
          />
        </IconButton>
      </div>

      {/* Sticky Mood Chips */}
      {chips.length > 0 && (
        <div className="sticky top-16 z-10 -mx-4 bg-black/95 px-4 py-2 backdrop-blur-md md:-mx-6 md:px-6">
          <MoodChips
            chips={chips}
            selectedChip={selectedChip}
            onSelectChip={setSelectedChip}
          />
        </div>
      )}

      {/* Connect YouTube Banner for Guests / Unconnected Users */}
      {!homeQuery.isLoading && !homeQuery.isError && !isConnected && (
        <section className="flex flex-col justify-between gap-4 rounded-lg border border-subtle surface-6 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#CF0A0A]/15 text-[#CF0A0A]">
              <Music2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#EEEEEE]">
                Connect YouTube for your personalized feed
              </h2>
              <p className="mt-0.5 text-xs text-[#EEEEEE]/60">
                Link your YouTube account in Settings for your real
                recommendations.
              </p>
            </div>
          </div>
          <Button
            asChild
            className="h-11 shrink-0 rounded-full bg-[#CF0A0A] px-5 text-[#EEEEEE] hover:bg-[#DC5F00] active:scale-[0.97]"
          >
            <Link href="/settings">
              <Link2 className="h-4 w-4" />
              Connect YouTube
            </Link>
          </Button>
        </section>
      )}

      {/* Feed Shelves */}
      {homeQuery.isLoading ? (
        <div className="space-y-8">
          <FeedRowSkeleton />
          <FeedRowSkeleton />
          <FeedRowSkeleton />
        </div>
      ) : homeQuery.isError ? (
        <ErrorState
          title="Couldn't load your feed"
          description="Check your connection and try again."
          onRetry={() => void homeQuery.refetch()}
        />
      ) : allSections.length === 0 ? (
        <EmptyState
          icon={Music2}
          title="Nothing here yet"
          description="Pull to refresh or search for something to play."
          actionLabel="Refresh"
          onAction={handleRefresh}
        />
      ) : (
        <div className="space-y-8">
          {allSections.map((section, idx) => (
            <FeedRow
              key={section.id}
              title={section.title}
              items={section.items}
              playlists={section.playlists}
              isPriorityRow={idx === 0}
            />
          ))}
        </div>
      )}

      {/* Infinite Scroll Sentinel */}
      <div ref={loadMoreRef} className="flex justify-center py-4">
        {homeQuery.isFetchingNextPage && (
          <div className="flex items-center gap-2 text-xs text-[#EEEEEE]/60">
            <Loader2 className="h-4 w-4 animate-spin text-[#CF0A0A]" />
            Loading more...
          </div>
        )}
      </div>
    </div>
  );
}
