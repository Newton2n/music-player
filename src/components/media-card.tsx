"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookmarkPlus,
  ListPlus,
  MoreVertical,
  Play,
  PlaySquare,
  Share2,
  SkipForward,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePlayerStore } from "@/store/usePlayerStore";
import { formatDuration, triggerHaptic } from "@/lib/utils";
import type { MediaItem, PlaylistSummary } from "@/types/youtube";

interface VideoCardProps {
  item: MediaItem;
  priority?: boolean;
}

export function VideoCard({ item, priority = false }: VideoCardProps) {
  const router = useRouter();
  const playTrack = usePlayerStore((s) => s.playTrack);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const playNextInQueue = usePlayerStore((s) => s.playNextInQueue);
  const removeFromUserQueue = usePlayerStore((s) => s.removeFromUserQueue);
  const saveToLocalPlaylist = usePlayerStore((s) => s.saveToLocalPlaylist);
  const removeFromLocalPlaylist = usePlayerStore(
    (s) => s.removeFromLocalPlaylist
  );
  const localPlaylists = usePlayerStore((s) => s.localPlaylists);
  const setExpanded = usePlayerStore((s) => s.setExpanded);

  const handlePlay = () => {
    triggerHaptic();
    playTrack(item);
    setExpanded(true);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/watch/${item.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: item.title,
          text: `${item.title} — ${item.artist || item.channelTitle}`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied");
      }
    } catch {
      // User cancelled share
    }
  };

  return (
    <div className="group flex flex-col rounded-lg border border-subtle surface-6 p-2.5 transition-colors hover:border-[#DC5F00]/50">
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#EEEEEE]/6">
        <button
          type="button"
          onClick={handlePlay}
          className="relative h-full w-full text-left transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00]"
          aria-label={`Play ${item.title}`}
        >
          <Image
            src={item.thumbnail}
            alt={item.title}
            fill
            priority={priority}
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 18vw"
            className="object-cover transition-transform duration-200 group-hover:scale-105"
          />
          <div className="hover-only-opacity absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/40">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#CF0A0A] text-[#EEEEEE] opacity-0 transition group-hover:opacity-100">
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </span>
          </div>
        </button>
        {item.durationSeconds ? (
          <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#EEEEEE]">
            {formatDuration(item.durationSeconds)}
          </span>
        ) : null}
      </div>

      <div className="mt-2.5 flex items-start justify-between gap-1">
        <button
          type="button"
          onClick={handlePlay}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00] rounded"
        >
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#EEEEEE] group-hover:text-[#DC5F00]">
            {item.title}
          </h3>
          <p className="mt-0.5 truncate text-xs text-[#EEEEEE]/60">
            {item.artist || item.channelTitle}
          </p>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#EEEEEE]/60 hover:bg-[#EEEEEE]/10 hover:text-[#EEEEEE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00]"
              aria-label={`More actions for ${item.title}`}
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => {
                triggerHaptic();
                playNextInQueue(item);
                toast("Playing next", {
                  description: item.title,
                  action: {
                    label: "Undo",
                    onClick: () => removeFromUserQueue(0),
                  },
                });
              }}
            >
              <SkipForward className="h-4 w-4" />
              Play next
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                triggerHaptic();
                const prevLen = usePlayerStore.getState().userQueue.length;
                addToQueue(item);
                toast("Added to queue", {
                  description: item.title,
                  action: {
                    label: "Undo",
                    onClick: () => removeFromUserQueue(prevLen),
                  },
                });
              }}
            >
              <ListPlus className="h-4 w-4" />
              Add to queue
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <BookmarkPlus className="h-4 w-4" />
                Save to playlist
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {localPlaylists.map((pl) => (
                  <DropdownMenuItem
                    key={pl.id}
                    onClick={() => {
                      const saved = saveToLocalPlaylist(pl.id, item);
                      if (saved) {
                        toast(`Saved to ${pl.name}`, {
                          description: item.title,
                          action: {
                            label: "Undo",
                            onClick: () =>
                              removeFromLocalPlaylist(pl.id, item.id),
                          },
                        });
                      } else {
                        toast(`Already in ${pl.name}`);
                      }
                    }}
                  >
                    {pl.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem
              onClick={() =>
                router.push(
                  `/search?q=${encodeURIComponent(
                    item.artist || item.channelTitle
                  )}`
                )
              }
            >
              <User className="h-4 w-4" />
              Go to artist
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void handleShare()}>
              <Share2 className="h-4 w-4" />
              Share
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
      className="group flex flex-col rounded-lg border border-subtle surface-6 p-2.5 transition-colors hover:border-[#DC5F00]/50 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00]"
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
