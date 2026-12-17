"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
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
import { triggerHaptic } from "@/lib/utils";
import type { MediaItem, PlaylistSummary } from "@/types/youtube";

interface FeedRowProps {
  title: string;
  items?: MediaItem[];
  playlists?: PlaylistSummary[];
  actionHref?: string;
  actionLabel?: string;
  isPriorityRow?: boolean;
}

export function FeedRow({
  title,
  items,
  playlists,
  actionHref,
  actionLabel,
  isPriorityRow = false,
}: FeedRowProps) {
  const router = useRouter();
  const playTrack = usePlayerStore((s) => s.playTrack);
  const playNextInQueue = usePlayerStore((s) => s.playNextInQueue);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const removeFromUserQueue = usePlayerStore((s) => s.removeFromUserQueue);
  const saveToLocalPlaylist = usePlayerStore((s) => s.saveToLocalPlaylist);
  const removeFromLocalPlaylist = usePlayerStore(
    (s) => s.removeFromLocalPlaylist
  );
  const localPlaylists = usePlayerStore((s) => s.localPlaylists);
  const setExpanded = usePlayerStore((s) => s.setExpanded);

  if (!items?.length && !playlists?.length) {
    return null;
  }

  const handleShare = async (item: MediaItem) => {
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
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
      aria-label={title}
      className="space-y-3"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold tracking-tight text-[#EEEEEE]">
          {title}
        </h2>
        {actionHref && actionLabel && (
          <Link
            href={actionHref}
            className="min-h-[44px] inline-flex items-center text-xs font-semibold text-[#DC5F00] hover:underline"
          >
            {actionLabel}
          </Link>
        )}
      </div>

      {/* Horizontal scroll-snap with peek of next card */}
      <div className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 pr-10 no-scrollbar md:-mx-6 md:px-6 md:pr-12">
        {items?.map((item, idx) => (
          <div
            key={item.id}
            className="group relative w-[42vw] max-w-[176px] shrink-0 snap-start"
          >
            <button
              type="button"
              onClick={() => {
                triggerHaptic();
                playTrack(item);
                setExpanded(true);
              }}
              className="w-full rounded-lg text-left transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00]"
              aria-label={`Play ${item.title} by ${
                item.artist || item.channelTitle
              }`}
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-subtle bg-[#EEEEEE]/6">
                <Image
                  src={item.thumbnail}
                  alt={item.title}
                  fill
                  priority={isPriorityRow && idx < 4}
                  sizes="(max-width: 640px) 42vw, 176px"
                  className="object-cover transition-transform duration-200 group-hover:scale-105"
                />
                <div className="hover-only-opacity absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/40">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#CF0A0A] text-[#EEEEEE] opacity-0 transition group-hover:opacity-100">
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  </span>
                </div>
              </div>
              <p className="mt-2 line-clamp-2 pr-8 text-sm font-semibold leading-snug text-[#EEEEEE]">
                {item.title}
              </p>
              <p className="mt-0.5 truncate pr-8 text-xs text-[#EEEEEE]/60">
                {item.artist || item.channelTitle}
              </p>
            </button>

            {/* 44x44 Overflow Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center rounded-full text-[#EEEEEE]/60 hover:bg-[#EEEEEE]/10 hover:text-[#EEEEEE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00]"
                  aria-label={`More options for ${item.title}`}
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
                <DropdownMenuItem onClick={() => void handleShare(item)}>
                  <Share2 className="h-4 w-4" />
                  Share
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}

        {playlists?.map((pl) => (
          <Link
            key={pl.id}
            href={`/playlist/${pl.id}`}
            className="group w-[42vw] max-w-[176px] shrink-0 snap-start rounded-lg text-left transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00]"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-subtle bg-[#EEEEEE]/6">
              <Image
                src={pl.thumbnail}
                alt={pl.title}
                fill
                sizes="(max-width: 640px) 42vw, 176px"
                className="object-cover transition-transform duration-200 group-hover:scale-105"
              />
              <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#EEEEEE]">
                <PlaySquare className="h-3 w-3 text-[#DC5F00]" />
                {pl.itemCount > 0 ? pl.itemCount : "Mix"}
              </div>
            </div>
            <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-[#EEEEEE]">
              {pl.title}
            </p>
            <p className="mt-0.5 truncate text-xs text-[#EEEEEE]/60">
              {pl.channelTitle}
            </p>
          </Link>
        ))}
      </div>
    </motion.section>
  );
}
