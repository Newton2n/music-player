"use client";

import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Play, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MediaCardSkeleton, VideoCard } from "@/components/media-card";
import { fetchApiJson } from "@/lib/youtube-client";
import { usePlayerStore } from "@/store/usePlayerStore";
import type { MediaItem, PlaylistSummary } from "@/types/youtube";

interface PlaylistDetailsResponse {
  playlist: PlaylistSummary | null;
  items: MediaItem[];
}

export default function PlaylistPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const shuffle = usePlayerStore((s) => s.shuffle);

  const query = useQuery({
    queryKey: ["youtube", "playlist", params.id],
    queryFn: () =>
      fetchApiJson<PlaylistDetailsResponse>(
        `/api/youtube/playlist?id=${encodeURIComponent(params.id)}`
      ),
    enabled: Boolean(params.id),
  });

  const playlist = query.data?.playlist;
  const items = query.data?.items ?? [];

  const handlePlayAll = () => {
    if (items.length === 0) return;
    playTrack(items[0], items);
    router.push(`/watch/${items[0].id}`);
  };

  const handleShufflePlay = () => {
    if (items.length === 0) return;
    if (!shuffle) toggleShuffle();
    const randomIdx = Math.floor(Math.random() * items.length);
    playTrack(items[randomIdx], items);
    router.push(`/watch/${items[randomIdx].id}`);
  };

  return (
    <div className="space-y-6">
      {query.isLoading ? (
        <Skeleton className="h-44 w-full rounded-3xl" />
      ) : playlist ? (
        <div className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-5 sm:flex-row sm:items-center">
          <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl bg-secondary sm:w-64">
            <Image
              src={playlist.thumbnail}
              alt={playlist.title}
              fill
              sizes="256px"
              className="object-cover"
            />
          </div>
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Playlist
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight">
                {playlist.title}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {playlist.channelTitle} • {items.length} tracks
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={handlePlayAll}
                disabled={items.length === 0}
                className="rounded-full"
              >
                <Play className="h-4 w-4 fill-current" />
                Play All
              </Button>
              <Button
                variant="outline"
                onClick={handleShufflePlay}
                disabled={items.length === 0}
                className="rounded-full"
              >
                <Shuffle className="h-4 w-4" />
                Shuffle
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {query.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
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
