"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MoodChips } from "@/components/mood-chips";
import { MediaCardSkeleton, VideoCard } from "@/components/media-card";
import { fetchApiJson } from "@/lib/youtube-client";
import type { MediaItem, SearchPageResult } from "@/types/youtube";

const EXPLORE_MOODS = [
  { id: "energize", label: "Energize", query: "energetic upbeat hits" },
  { id: "relax", label: "Relax", query: "chill acoustic relax" },
  { id: "workout", label: "Workout", query: "workout gym motivation" },
  { id: "focus", label: "Focus", query: "lofi ambient focus instrumental" },
  { id: "commute", label: "Commute", query: "indie pop drive" },
  { id: "party", label: "Party", query: "dance party club hits" },
  { id: "sad", label: "Sad", query: "sad emotional ballads" },
] as const;

export default function ExplorePage() {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const activeMoodObj = EXPLORE_MOODS.find((m) => m.label === selectedMood);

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
        chips={EXPLORE_MOODS.map((m) => ({
          label: m.label,
          isSelected: selectedMood === m.label,
        }))}
        selectedChip={selectedMood}
        onSelectChip={setSelectedMood}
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
            <VideoCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
