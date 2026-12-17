"use client";

import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Pause, Play, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlayerStore } from "@/store/usePlayerStore";

export function MiniPlayer() {
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const setExpanded = usePlayerStore((s) => s.setExpanded);

  const currentTrack = currentIndex >= 0 ? queue[currentIndex] : null;
  const progressPct =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <AnimatePresence>
      {currentTrack && (
        <motion.div
          initial={{ y: 72, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 72, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-16 left-0 right-0 z-30 md:bottom-0 md:left-56"
        >
          <div className="player-blur relative border-t border-subtle">
            {/* Thin #CF0A0A progress line on top */}
            <div className="h-[2px] w-full bg-[#EEEEEE]/10">
              <div
                className="h-full bg-[#CF0A0A] transition-[width] duration-300 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex items-center gap-3 px-3 py-2.5 md:px-5">
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
                aria-label="Open Now Playing"
              >
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#EEEEEE]/10">
                  <Image
                    src={currentTrack.thumbnail}
                    alt={currentTrack.title}
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#EEEEEE]">
                    {currentTrack.title}
                  </p>
                  <p className="truncate text-xs text-[#EEEEEE]/60">
                    {currentTrack.artist || currentTrack.channelTitle}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="h-11 w-11 rounded-full text-[#EEEEEE] hover:bg-[#EEEEEE]/10"
                  aria-label={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="h-5 w-5 fill-current ml-0.5" />
                  )}
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => nextTrack()}
                  className="h-11 w-11 rounded-full text-[#EEEEEE] hover:bg-[#EEEEEE]/10"
                  aria-label="Next track"
                >
                  <SkipForward className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
