"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ListPlus,
  MoreVertical,
  Play,
  PlaySquare,
  SkipForward,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePlayerStore } from "@/store/usePlayerStore";
import { formatDuration } from "@/lib/utils";
import type { MediaItem, PlaylistSummary } from "@/types/youtube";

interface VideoCardProps {
  item: MediaItem;
  queueContext?: MediaItem[];
}

export function VideoCard({ item, queueContext }: VideoCardProps) {
  const playTrack = usePlayerStore((s) => s.playTrack);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const playNextInQueue = usePlayerStore((s) => s.playNextInQueue);
  const setExpanded = usePlayerStore((s) => s.setExpanded);

  const handlePlay = () => {
    playTrack(item, queueContext);
    setExpanded(true);
  };

  return (
    <div className="group flex flex-col rounded-lg border border-subtle surface-6 p-2.5 transition-colors hover:border-[#DC5F00]/50">
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#EEEEEE]/6">
        <button
          type="button"
          onClick={handlePlay}
          className="relative h-full w-full text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Play ${item.title}`}
        >
          <Image
            src={item.thumbnail}
            alt={item.title}
            fill
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 18vw"
            className="object-cover transition-transform duration-200 group-hover:scale-105"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/40">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#CF0A0A] text-[#EEEEEE] opacity-0 transition group-hover:opacity-100">
              <Play className="h-5 w-5 fill-current ml-0.5" />
            </span>
          </div>
        </button>
        {item.durationSeconds ? (
          <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#EEEEEE]">
            {formatDuration(item.durationSeconds)}
          </span>
        ) : null}
      </div>

      <div className="mt-2.5 flex items-start justify-between gap-1.5">
        <Link
          href={`/watch/${item.id}`}
          onClick={() => playTrack(item, queueContext)}
          className="min-w-0 flex-1 focus-visible:outline-hidden"
        >
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#EEEEEE] group-hover:text-[#DC5F00]">
            {item.title}
          </h3>
          <p className="mt-0.5 truncate text-xs text-[#EEEEEE]/60">
            {item.artist || item.channelTitle}
          </p>
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 rounded-full text-[#EEEEEE]/60 hover:bg-[#EEEEEE]/10 hover:text-[#EEEEEE]"
              aria-label={`More actions for ${item.title}`}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handlePlay}>
              <Play className="h-4 w-4" />
              Play now
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                playNextInQueue(item);
                toast.success("Playing next", { description: item.title });
              }}
            >
              <SkipForward className="h-4 w-4" />
              Play next
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                addToQueue(item);
                toast.success("Added to queue", { description: item.title });
              }}
            >
              <ListPlus className="h-4 w-4" />
              Add to queue
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export function PlaylistCard({ playlist }: { playlist: PlaylistSummary }) {
  return (
    <Link
      href={`/playlist/${playlist.id}`}
      className="group flex flex-col rounded-lg border border-subtle surface-6 p-2.5 transition-colors hover:border-[#DC5F00]/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#EEEEEE]/6">
        <Image
          src={playlist.thumbnail}
          alt={playlist.title}
          fill
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 18vw"
          className="object-cover transition-transform duration-200 group-hover:scale-105"
        />
        <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded bg-black/80 px-2 py-0.5 text-[11px] font-semibold text-[#EEEEEE]">
          <PlaySquare className="h-3.5 w-3.5 text-[#DC5F00]" />
          {playlist.itemCount > 0 ? `${playlist.itemCount}` : "Mix"}
        </div>
      </div>
      <div className="mt-2.5">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#EEEEEE] group-hover:text-[#DC5F00]">
          {playlist.title}
        </h3>
        <p className="mt-0.5 truncate text-xs text-[#EEEEEE]/60">
          {playlist.channelTitle}
        </p>
      </div>
    </Link>
  );
}

export function MediaCardSkeleton() {
  return (
    <div className="flex flex-col rounded-lg border border-subtle surface-6 p-2.5">
      <Skeleton className="aspect-square w-full rounded-lg bg-[#EEEEEE]/10" />
      <Skeleton className="mt-2.5 h-4 w-4/5 bg-[#EEEEEE]/10" />
      <Skeleton className="mt-1.5 h-3 w-1/2 bg-[#EEEEEE]/6" />
    </div>
  );
}
