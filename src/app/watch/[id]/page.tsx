"use client";

import Image from "next/image";
import { useParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookmarkPlus, ListPlus, Play, SkipForward } from "lucide-react";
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
import type { VideoDetailsResponse } from "@/types/youtube";

export default function WatchPage() {
  const params = useParams<{ id: string }>();
  const videoId = params.id;
  const slotRef = useRef<HTMLDivElement | null>(null);

  const { registerWatchSlot } = usePlayerContext();

  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const mode = usePlayerStore((s) => s.mode);
  const localPlaylists = usePlayerStore((s) => s.localPlaylists);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const playNextInQueue = usePlayerStore((s) => s.playNextInQueue);
  const setMode = usePlayerStore((s) => s.setMode);
  const saveToLocalPlaylist = usePlayerStore((s) => s.saveToLocalPlaylist);

  const currentTrack = currentIndex >= 0 ? queue[currentIndex] : null;

  const videoQuery = useQuery({
    queryKey: ["youtube", "video", videoId],
    queryFn: () =>
      fetchApiJson<VideoDetailsResponse>(
        `/api/youtube/video?id=${encodeURIComponent(videoId)}`
      ),
    enabled: Boolean(videoId),
    staleTime: 1000 * 60 * 10,
  });

  useEffect(() => {
    registerWatchSlot(slotRef.current);
    return () => registerWatchSlot(null);
  }, [registerWatchSlot]);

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
      <div className="space-y-4 lg:col-span-2">
        {/* Song | Video Toggle */}
        <div className="flex items-center justify-between">
          <div
            role="tablist"
            aria-label="Playback mode"
            className="inline-flex rounded-full border border-subtle surface-6 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "audio"}
              onClick={() => setMode("audio")}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                mode === "audio"
                  ? "bg-[#EEEEEE] text-black"
                  : "text-[#EEEEEE]/60 hover:text-[#EEEEEE]"
              }`}
            >
              Song
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "video"}
              onClick={() => setMode("video")}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                mode === "video"
                  ? "bg-[#EEEEEE] text-black"
                  : "text-[#EEEEEE]/60 hover:text-[#EEEEEE]"
              }`}
            >
              Video
            </button>
          </div>
        </div>

        {/* Video Slot or Audio Album Art */}
        <div
          ref={slotRef}
          className="relative aspect-video w-full overflow-hidden rounded-lg border border-subtle bg-black"
        >
          {mode === "audio" && video && (
            <div className="flex h-full w-full items-center justify-center surface-6 p-6">
              <div className="relative aspect-square h-full max-h-[260px] overflow-hidden rounded-lg border border-subtle">
                <Image
                  src={video.thumbnail}
                  alt={video.title}
                  fill
                  sizes="260px"
                  className="object-cover"
                />
              </div>
            </div>
          )}
        </div>

        {videoQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-7 w-3/4 bg-[#EEEEEE]/10" />
            <Skeleton className="h-4 w-1/3 bg-[#EEEEEE]/6" />
          </div>
        ) : video ? (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#EEEEEE] sm:text-2xl">
                {video.title}
              </h1>
              <p className="mt-1 text-sm text-[#EEEEEE]/60">
                {video.artist || video.channelTitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={() => {
                  playTrack(video, [video, ...related]);
                  toast.success("Playing now");
                }}
                className="rounded-full bg-[#CF0A0A] text-[#EEEEEE] hover:bg-[#CF0A0A]/90"
              >
                <Play className="h-4 w-4 fill-current" />
                Play
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  playNextInQueue(video);
                  toast.success("Playing next");
                }}
                className="rounded-full border-subtle surface-6 text-[#EEEEEE]"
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
                className="rounded-full border-subtle surface-6 text-[#EEEEEE]"
              >
                <ListPlus className="h-4 w-4" />
                Add to queue
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full border-subtle surface-6 text-[#EEEEEE]"
                  >
                    <BookmarkPlus className="h-4 w-4" />
                    Save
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
          </div>
        ) : null}
      </div>

      {/* Related Music */}
      <aside className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-[#EEEEEE]">
          Up Next
        </h2>
        {videoQuery.isLoading ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg bg-[#EEEEEE]/10" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-2">
            {related.map((item) => (
              <VideoCard key={item.id} item={item} queueContext={related} />
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
