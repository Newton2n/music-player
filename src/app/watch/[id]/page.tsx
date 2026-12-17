"use client";

import Image from "next/image";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Headphones,
  ListPlus,
  Play,
  SkipForward,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { VideoCard } from "@/components/media-card";
import { usePlayerContext } from "@/components/player/player-context";
import { usePlayerStore } from "@/store/usePlayerStore";
import { fetchApiJson } from "@/lib/youtube-client";
import { formatCompactNumber } from "@/lib/utils";
import type { VideoDetailsResponse } from "@/types/youtube";

export default function WatchPage() {
  const params = useParams<{ id: string }>();
  const videoId = params.id;
  const slotRef = useRef<HTMLDivElement | null>(null);
  const [descExpanded, setDescExpanded] = useState(false);

  const { registerWatchSlot } = usePlayerContext();

  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const mode = usePlayerStore((s) => s.mode);
  const localPlaylists = usePlayerStore((s) => s.localPlaylists);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const playNextInQueue = usePlayerStore((s) => s.playNextInQueue);
  const toggleMode = usePlayerStore((s) => s.toggleMode);
  const saveToLocalPlaylist = usePlayerStore((s) => s.saveToLocalPlaylist);

  const currentTrack = currentIndex >= 0 ? queue[currentIndex] : null;

  const videoQuery = useQuery({
    queryKey: ["youtube", "video", videoId],
    queryFn: () =>
      fetchApiJson<VideoDetailsResponse>(
        `/api/youtube/video?id=${encodeURIComponent(videoId)}`
      ),
    enabled: Boolean(videoId),
  });

  // Register the watch video slot with the persistent player
  useEffect(() => {
    registerWatchSlot(slotRef.current);
    return () => registerWatchSlot(null);
  }, [registerWatchSlot]);

  // Auto-load this video into the persistent player if not already playing it
  useEffect(() => {
    const video = videoQuery.data?.video;
    if (!video) return;
    if (currentTrack?.id !== video.id) {
      playTrack(video, [video, ...(videoQuery.data?.related ?? [])]);
    }
  }, [videoQuery.data, currentTrack?.id, playTrack]);

  const video = videoQuery.data?.video;
  const related = videoQuery.data?.related ?? [];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Main Player + Metadata Column */}
      <div className="space-y-4 lg:col-span-2">
        {/* Video Slot / Audio-Only Album Art */}
        <div
          ref={slotRef}
          className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border/70 bg-black shadow-lg"
        >
          {mode === "audio" && video && (
            <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#25343F] via-[#1d2932] to-black p-6 text-center text-white">
              <div className="relative h-36 w-36 overflow-hidden rounded-2xl border border-white/15 shadow-2xl sm:h-48 sm:w-48">
                <Image
                  src={video.thumbnail}
                  alt={video.title}
                  fill
                  sizes="192px"
                  className="object-cover"
                />
              </div>
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary/20 px-3 py-1 text-xs font-semibold text-primary">
                <Headphones className="h-3.5 w-3.5" />
                Audio-Only Mode Active
              </p>
            </div>
          )}
        </div>

        {/* Title & Actions */}
        {videoQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        ) : video ? (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="text-xl font-bold leading-snug tracking-tight sm:text-2xl">
                  {video.title}
                </h1>
                <p className="mt-1 text-sm font-medium text-muted-foreground">
                  {video.channelTitle}
                  {video.viewCount
                    ? ` • ${formatCompactNumber(video.viewCount)} views`
                    : ""}
                  {video.likeCount
                    ? ` • ${formatCompactNumber(video.likeCount)} likes`
                    : ""}
                </p>
              </div>
            </div>

            {/* Action Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={mode === "audio" ? "default" : "outline"}
                size="sm"
                onClick={toggleMode}
                className="rounded-full"
              >
                {mode === "audio" ? (
                  <>
                    <Video className="h-4 w-4" />
                    Show Video
                  </>
                ) : (
                  <>
                    <Headphones className="h-4 w-4" />
                    Audio-Only
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  playTrack(video, [video, ...related]);
                  toast.success("Playing now");
                }}
                className="rounded-full"
              >
                <Play className="h-4 w-4" />
                Play
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  playNextInQueue(video);
                  toast.success("Playing next");
                }}
                className="rounded-full"
              >
                <SkipForward className="h-4 w-4" />
                Play next
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  addToQueue(video);
                  toast.success("Added to queue");
                }}
                className="rounded-full"
              >
                <ListPlus className="h-4 w-4" />
                Add to queue
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="rounded-full">
                    <BookmarkPlus className="h-4 w-4" />
                    Save to playlist
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuLabel>Local Playlists</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {localPlaylists.map((pl) => (
                    <DropdownMenuItem
                      key={pl.id}
                      onClick={() => {
                        saveToLocalPlaylist(pl.id, video);
                        toast.success(`Saved to ${pl.name}`);
                      }}
                    >
                      {pl.name} ({pl.items.length})
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Expandable Description */}
            {video.description && (
              <div className="rounded-2xl border border-border/60 bg-card p-4 text-sm">
                <p
                  className={`whitespace-pre-line text-muted-foreground ${
                    descExpanded ? "" : "line-clamp-3"
                  }`}
                >
                  {video.description}
                </p>
                <button
                  type="button"
                  onClick={() => setDescExpanded((prev) => !prev)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  {descExpanded ? (
                    <>
                      Show less <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Show more <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Related Videos Column */}
      <aside className="space-y-3">
        <h2 className="text-base font-bold tracking-tight">Up Next & Related</h2>
        {videoQuery.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {related.map((item) => (
              <VideoCard key={item.id} item={item} queueContext={related} />
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
