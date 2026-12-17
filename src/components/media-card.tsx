"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { formatCompactNumber, formatDuration } from "@/lib/utils";
import type { MediaItem, PlaylistSummary } from "@/types/youtube";

interface VideoCardProps {
  item: MediaItem;
  queueContext?: MediaItem[];
}

export function VideoCard({ item, queueContext }: VideoCardProps) {
  const router = useRouter();
  const playTrack = usePlayerStore((s) => s.playTrack);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const playNextInQueue = usePlayerStore((s) => s.playNextInQueue);

  const handlePlayAndWatch = () => {
    playTrack(item, queueContext);
    router.push(`/watch/${item.id}`);
  };

  return (
    <div className="group flex flex-col rounded-2xl border border-border/60 bg-card p-2.5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-secondary">
        <button
          type="button"
          onClick={handlePlayAndWatch}
          className="relative h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Play ${item.title}`}
        >
          <Image
            src={item.thumbnail}
            alt={item.title}
            fill
            sizes="(max-width: 640px) 80vw, (max-width: 1024px) 40vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/30">
            <span className="flex h-11 w-11 scale-90 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-lg transition group-hover:scale-100 group-hover:opacity-100">
              <Play className="h-5 w-5 fill-current ml-0.5" />
            </span>
          </div>
        </button>
        {item.durationSeconds ? (
          <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded-md bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-white">
            {formatDuration(item.durationSeconds)}
          </span>
        ) : null}
      </div>

      <div className="mt-2.5 flex items-start justify-between gap-2 px-0.5">
        <Link
          href={`/watch/${item.id}`}
          onClick={() => playTrack(item, queueContext)}
          className="min-w-0 flex-1 focus-visible:outline-none"
        >
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground group-hover:text-primary">
            {item.title}
          </h3>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {item.channelTitle}
            {item.viewCount
              ? ` • ${formatCompactNumber(item.viewCount)} views`
              : ""}
          </p>
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0 rounded-full text-muted-foreground"
              aria-label={`More actions for ${item.title}`}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handlePlayAndWatch}>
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
      className="group flex flex-col rounded-2xl border border-border/60 bg-card p-2.5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-secondary">
        <Image
          src={playlist.thumbnail}
          alt={playlist.title}
          fill
          sizes="(max-width: 640px) 80vw, (max-width: 1024px) 40vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-y-0 right-0 flex w-2/5 flex-col items-center justify-center bg-black/65 text-white backdrop-blur-sm">
          <PlaySquare className="h-5 w-5 text-primary" />
          <span className="mt-1 text-xs font-semibold">
            {playlist.itemCount > 0 ? `${playlist.itemCount} tracks` : "Playlist"}
          </span>
        </div>
      </div>
      <div className="mt-2.5 px-0.5">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground group-hover:text-primary">
          {playlist.title}
        </h3>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {playlist.channelTitle}
        </p>
      </div>
    </Link>
  );
}

export function MediaCardSkeleton() {
  return (
    <div className="flex flex-col rounded-2xl border border-border/40 bg-card p-2.5">
      <Skeleton className="aspect-video w-full rounded-xl" />
      <Skeleton className="mt-3 h-4 w-4/5" />
      <Skeleton className="mt-1.5 h-3 w-1/2" />
    </div>
  );
}
