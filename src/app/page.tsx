"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession, signIn } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { LogIn, Music2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MoodChips, MOODS, type MoodId } from "@/components/mood-chips";
import { FeedRow } from "@/components/feed-row";
import { fetchApiJson } from "@/lib/youtube-client";
import { usePlayerStore } from "@/store/usePlayerStore";
import type { FeedResponse, SearchPageResult, MediaItem } from "@/types/youtube";

function getClientRegion(): string {
  if (typeof navigator === "undefined") return "US";
  const parts = navigator.language.split("-");
  if (parts.length === 2 && /^[A-Z]{2}$/i.test(parts[1])) {
    return parts[1].toUpperCase();
  }
  return "US";
}

export default function HomePage() {
  const { data: session } = useSession();
  const isAuthenticated = Boolean(session?.accessToken);
  const history = usePlayerStore((s) => s.history);
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(null);

  const regionCode = useMemo(() => getClientRegion(), []);
  const seedIds = useMemo(
    () => history.slice(0, 5).map((h) => h.id).join(","),
    [history]
  );

  const feedQuery = useQuery({
    queryKey: ["feed", isAuthenticated, regionCode, seedIds],
    queryFn: () => {
      const params = new URLSearchParams({ region: regionCode });
      if (seedIds) params.set("seeds", seedIds);
      return fetchApiJson<FeedResponse>(`/api/feed?${params.toString()}`, {
        silentError: true,
      });
    },
    staleTime: 1000 * 60 * 10,
  });

  const activeMoodObj = MOODS.find((m) => m.id === selectedMood);

  const moodQuery = useQuery({
    queryKey: ["mood-search", selectedMood],
    queryFn: () =>
      fetchApiJson<SearchPageResult>(
        `/api/youtube/search?q=${encodeURIComponent(
          activeMoodObj?.query ?? ""
        )}&filter=music&maxResults=16`
      ),
    enabled: Boolean(activeMoodObj),
    staleTime: 1000 * 60 * 10,
  });

  useEffect(() => {
    if (feedQuery.data?.quotaExceeded) {
      toast.warning("YouTube API daily quota exceeded", {
        description: "Showing cached music results.",
      });
    }
  }, [feedQuery.data?.quotaExceeded]);

  const moodItems = (moodQuery.data?.items ?? []).filter(
    (item): item is MediaItem => item.kind === "video"
  );

  const feed = feedQuery.data;

  return (
    <div className="space-y-8">
      {/* Mood Chips Row */}
      <MoodChips
        selectedMood={selectedMood}
        onSelectMood={setSelectedMood}
      />

      {/* Active Mood Search Results */}
      {selectedMood && activeMoodObj && (
        <FeedRow
          title={`${activeMoodObj.label} Mix`}
          items={moodItems}
          isLoading={moodQuery.isLoading}
        />
      )}

      {/* Sign-in Prompt for Guest Users */}
      {!isAuthenticated && (
        <section className="flex flex-col justify-between gap-4 rounded-lg border border-subtle surface-6 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#CF0A0A]/15 text-[#CF0A0A]">
              <Music2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-[#EEEEEE]">
                Sign in for a personalized feed
              </h1>
              <p className="mt-0.5 text-xs text-[#EEEEEE]/60">
                Connect your Google account to unlock your liked songs, artist
                releases, mixes, and YouTube playlists.
              </p>
            </div>
          </div>
          <Button
            onClick={() => signIn("google")}
            className="shrink-0 rounded-full bg-[#CF0A0A] text-[#EEEEEE] hover:bg-[#CF0A0A]/90"
          >
            <LogIn className="h-4 w-4" />
            Sign in with Google
          </Button>
        </section>
      )}

      {/* Listen Again (Local History) */}
      {history.length > 0 && (
        <FeedRow
          title="Listen again"
          items={history.slice(0, 16)}
          actionHref="/library"
          actionLabel="View all"
        />
      )}

      {/* Authenticated Personalized Rows */}
      {isAuthenticated && (
        <>
          <FeedRow
            title="From your likes"
            items={feed?.likes}
            isLoading={feedQuery.isLoading}
            actionHref="/library"
            actionLabel="See all"
          />

          <FeedRow
            title="New from your artists"
            items={feed?.newFromArtists}
            isLoading={feedQuery.isLoading}
          />

          <FeedRow
            title="Mixes for you"
            items={feed?.mixesForYou}
            isLoading={feedQuery.isLoading}
          />

          <FeedRow
            title="Your playlists"
            playlists={feed?.playlists}
            isLoading={feedQuery.isLoading}
            actionHref="/library"
            actionLabel="Open Library"
          />
        </>
      )}

      {/* Regional Trending Music (Always available as discovery/fallback) */}
      <FeedRow
        title="Trending Music"
        items={feed?.trending}
        isLoading={feedQuery.isLoading}
        actionHref="/explore"
        actionLabel="Explore"
      />
    </div>
  );
}
