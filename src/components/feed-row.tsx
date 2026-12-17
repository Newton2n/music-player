"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Play, PlaySquare } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlayerStore } from "@/store/usePlayerStore";
import type { MediaItem, PlaylistSummary } from "@/types/youtube";

interface FeedRowProps {
  title: string;
  items?: MediaItem[];
  playlists?: PlaylistSummary[];
  isLoading?: boolean;
  actionHref?: string;
  actionLabel?: string;
}

export function FeedRow({
  title,
  items,
  playlists,
  isLoading,
  actionHref,
  actionLabel,
}: FeedRowProps) {
  const playTrack = usePlayerStore((s) => s.playTrack);
  const setExpanded = usePlayerStore((s) => s.setExpanded);

  if (!isLoading && !items?.length && !playlists?.length) {
    return null;
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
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
            className="text-xs font-semibold text-[#DC5F00] hover:underline"
          >
            {actionLabel}
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="flex gap-3.5 overflow-x-auto pb-2 no-scrollbar">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="w-36 shrink-0 space-y-2 sm:w-44">
              <Skeleton className="aspect-square w-full rounded-lg bg-[#EEEEEE]/10" />
              <Skeleton className="h-3.5 w-4/5 bg-[#EEEEEE]/10" />
              <Skeleton className="h-3 w-1/2 bg-[#EEEEEE]/6" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 no-scrollbar">
          {items?.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playTrack(item, items);
                setExpanded(true);
              }}
              className="group w-36 shrink-0 snap-start text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-lg sm:w-44"
              aria-label={`Play ${item.title} by ${item.artist}`}
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-subtle bg-[#EEEEEE]/6">
                <Image
                  src={item.thumbnail}
                  alt={item.title}
                  fill
                  sizes="(max-width: 640px) 144px, 176px"
                  className="object-cover transition-transform duration-200 group-hover:scale-105"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/40">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#CF0A0A] text-[#EEEEEE] opacity-0 transition group-hover:opacity-100">
                    <Play className="h-5 w-5 fill-current ml-0.5" />
                  </span>
                </div>
              </div>
              <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-[#EEEEEE]">
                {item.title}
              </p>
              <p className="mt-0.5 truncate text-xs text-[#EEEEEE]/60">
                {item.artist || item.channelTitle}
              </p>
            </button>
          ))}

          {playlists?.map((pl) => (
            <Link
              key={pl.id}
              href={`/playlist/${pl.id}`}
              className="group w-36 shrink-0 snap-start text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-lg sm:w-44"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-subtle bg-[#EEEEEE]/6">
                <Image
                  src={pl.thumbnail}
                  alt={pl.title}
                  fill
                  sizes="(max-width: 640px) 144px, 176px"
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
      )}
    </motion.section>
  );
}
