"use client";

import Image from "next/image";
import { motion, AnimatePresence, type PanInfo } from "framer-motion";
import { Loader2, Pause, Play, SkipForward } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { usePlayerStore } from "@/store/usePlayerStore";
import { useHydrated } from "@/hooks/useHydrated";
import { triggerHaptic } from "@/lib/utils";

export function MiniPlayer() {
  const hydrated = useHydrated();
  const persistedTrack = usePlayerStore((s) => s.current);
  const currentTrack = hydrated ? persistedTrack : null;
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const setExpanded = usePlayerStore((s) => s.setExpanded);

  const progressPct =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const handleHorizontalSwipe = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -60 || info.velocity.x < -400) {
      triggerHaptic();
      nextTrack();
    } else if (info.offset.x > 60 || info.velocity.x > 400) {
      triggerHaptic();
      prevTrack();
    }
  };

  return (
    <AnimatePresence>
      {currentTrack && (
        <motion.div
          initial={{ y: 72, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 72, opacity: 0 }}
          transition={{ duration: 0.2 }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.2}
          onDragEnd={handleHorizontalSwipe}
          className="fixed bottom-[calc(56px+env(safe-area-inset-bottom))] left-0 right-0 z-30 md:bottom-0 md:left-56 xl:hidden"
        >
          <div className="player-blur relative border-t border-subtle">
            {/* Thin #CF0A0A progress line on top */}
            <div className="h-[2px] w-full bg-[#EEEEEE]/10">
              <div
                className="h-full bg-[#CF0A0A] transition-[width] duration-300 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex items-center gap-3 px-3 py-2 md:px-5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic();
                  setExpanded(true);
                }}
                className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00] active:scale-[0.99]"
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
                <IconButton
                  onClick={() => {
                    triggerHaptic();
                    setIsPlaying(!isPlaying);
                  }}
                  aria-label={isPlaying ? "Pause" : "Play"}
                  className="text-[#EEEEEE]"
                >
                  {isBuffering && isPlaying ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#CF0A0A]" />
                  ) : isPlaying ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  )}
                </IconButton>

                <IconButton
                  onClick={() => {
                    triggerHaptic();
                    nextTrack();
                  }}
                  aria-label="Next track"
                  className="text-[#EEEEEE]"
                >
                  <SkipForward className="h-5 w-5" />
                </IconButton>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
