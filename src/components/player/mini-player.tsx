"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronUp,
  Headphones,
  Pause,
  Play,
  SkipForward,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlayerStore } from "@/store/usePlayerStore";
import { formatDuration } from "@/lib/utils";

export function MiniPlayer() {
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const mode = usePlayerStore((s) => s.mode);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const toggleMode = usePlayerStore((s) => s.toggleMode);
  const setExpanded = usePlayerStore((s) => s.setExpanded);

  const currentTrack = currentIndex >= 0 ? queue[currentIndex] : null;
  const progressPct =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <AnimatePresence>
      {currentTrack && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 32 }}
          className="fixed bottom-16 left-2 right-2 z-30 md:bottom-3 md:left-[17rem] md:right-4"
        >
          <div className="glass-surface relative overflow-hidden rounded-2xl border border-border/80 shadow-lg">
            {/* Top progress bar */}
            <div className="h-1 w-full bg-secondary/80">
              <div
                className="h-full bg-primary transition-[width] duration-300 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex items-center gap-3 px-3 py-2.5">
              {/* Clickable track info -> opens Now Playing sheet */}
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
                aria-label="Expand Now Playing"
              >
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-secondary">
                  <Image
                    src={currentTrack.thumbnail}
                    alt={currentTrack.title}
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {currentTrack.title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {currentTrack.channelTitle}
                    {duration > 0
                      ? ` • ${formatDuration(currentTime)} / ${formatDuration(duration)}`
                      : ""}
                  </p>
                </div>
              </button>

              {/* Controls */}
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleMode}
                  className="hidden h-9 w-9 rounded-full sm:inline-flex"
                  aria-label={
                    mode === "audio"
                      ? "Switch to video mode"
                      : "Switch to audio-only mode"
                  }
                  title={mode === "audio" ? "Audio-only mode" : "Video mode"}
                >
                  {mode === "audio" ? (
                    <Headphones className="h-4 w-4 text-primary" />
                  ) : (
                    <Video className="h-4 w-4" />
                  )}
                </Button>

                <Button
                  variant="default"
                  size="icon"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="h-9 w-9 rounded-full"
                  aria-label={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  )}
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => nextTrack()}
                  className="h-9 w-9 rounded-full"
                  aria-label="Next track"
                >
                  <SkipForward className="h-4 w-4" />
                </Button>

                <Link
                  href={`/watch/${currentTrack.id}`}
                  className="hidden rounded-full p-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground lg:inline-flex"
                  aria-label="Open watch page"
                  title="Open watch page"
                >
                  <ChevronUp className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
