"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MoodChips, MOODS, type MoodId } from "@/components/mood-chips";
import { MediaCardSkeleton, VideoCard } from "@/components/media-card";
import { fetchApiJson } from "@/lib/youtube-client";
import type { MediaItem, SearchPageResult } from "@/types/youtube";

export default function ExplorePage() {
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(null);
  const activeMoodObj = MOODS.find((m) => m.id === selectedMood);

  const trendingQuery = useQuery({
    queryKey: ["youtube", "trending", "explore"],
    queryFn: () =>
      fetchApiJson<{ items: MediaItem[] }>(
        "/api/youtube/trending?maxResults=24"
      ),
    staleTime: 1000 * 60 * 10,
  });

  const moodQuery = useQuery({
    queryKey: ["mood-search", "explore", selectedMood],
    queryFn: () =>
      fetchApiJson<SearchPageResult>(
        `/api/youtube/search?q=${encodeURIComponent(
          activeMoodObj?.query ?? ""
        )}&filter=music&maxResults=20`
      ),
    enabled: Boolean(activeMoodObj),
    staleTime: 1000 * 60 * 10,
  });

  const items = selectedMood
    ? (moodQuery.data?.items ?? []).filter(
        (i): i is MediaItem => i.kind === "video"
      )
    : trendingQuery.data?.items ?? [];

  const isLoading = selectedMood
    ? moodQuery.isLoading
    : trendingQuery.isLoading;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#EEEEEE]">
          Explore Music
        </h1>
        <p className="text-xs text-[#EEEEEE]/60">
          Pick a mood or listen to what&apos;s trending right now.
        </p>
      </div>

      <MoodChips
        selectedMood={selectedMood}
        onSelectMood={setSelectedMood}
      />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((item) => (
            <VideoCard key={item.id} item={item} queueContext={items} />
          ))}
        </div>
      )}
    </div>
  );
}
