"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import {
  ChevronDown,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { usePlayerStore } from "@/store/usePlayerStore";
import { usePlayerContext } from "@/components/player/player-context";
import { QueueList } from "@/components/player/queue-list";
import { formatDuration } from "@/lib/utils";

function useArtworkTint(src: string | undefined): string {
  const [tint, setTint] = useState("rgba(207, 10, 10, 0.22)");

  useEffect(() => {
    if (!src || typeof window === "undefined") return;
    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.src = src;

    img.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 16, 16);
        const { data } = ctx.getImageData(0, 0, 16, 16);
        let r = 0,
          g = 0,
          b = 0,
          count = 0;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count++;
        }
        if (count > 0) {
          setTint(
            `rgba(${Math.round(r / count)}, ${Math.round(
              g / count
            )}, ${Math.round(b / count)}, 0.28)`
          );
        }
      } catch {
        setTint("rgba(207, 10, 10, 0.22)");
      }
    };

    return () => {
      cancelled = true;
    };
  }, [src]);

  return tint;
}

export function NowPlayingSheet() {
  const [showQueue, setShowQueue] = useState(false);
  const videoSlotRef = useRef<HTMLDivElement | null>(null);

  const currentTrack = usePlayerStore((s) => s.current);
  const userQueueCount = usePlayerStore((s) => s.userQueue.length);
  const autoplayQueueCount = usePlayerStore((s) => s.autoplayQueue.length);
  const autoplay = usePlayerStore((s) => s.autoplay);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const repeat = usePlayerStore((s) => s.repeat);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const mode = usePlayerStore((s) => s.mode);
  const isExpanded = usePlayerStore((s) => s.isExpanded);

  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const setMode = usePlayerStore((s) => s.setMode);
  const setExpanded = usePlayerStore((s) => s.setExpanded);

  const { seekTo, registerSheetSlot } = usePlayerContext();
  const tintColor = useArtworkTint(currentTrack?.thumbnail);
  const totalUpNext = userQueueCount + (autoplay ? autoplayQueueCount : 0);

  useEffect(() => {
    if (isExpanded && mode === "video" && !showQueue) {
      registerSheetSlot(videoSlotRef.current);
    } else {
      registerSheetSlot(null);
    }
    return () => registerSheetSlot(null);
  }, [isExpanded, mode, showQueue, registerSheetSlot]);

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 120 || info.velocity.y > 500) {
      setExpanded(false);
    }
  };

  return (
    <AnimatePresence>
      {isExpanded && currentTrack && (
        <motion.div
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.35 }}
          onDragEnd={handleDragEnd}
          style={{
            background: `linear-gradient(180deg, ${tintColor} 0%, #000000 58%)`,
          }}
          className="fixed inset-0 z-50 flex flex-col bg-black text-[#EEEEEE]"
          role="dialog"
          aria-modal="true"
          aria-label="Now Playing"
        >
          {/* Top Bar with Song | Video Toggle */}
          <div className="flex flex-col items-center px-4 pb-2 pt-3">
            <div
              className="mb-3 h-1 w-10 rounded-full bg-[#EEEEEE]/20"
              aria-hidden="true"
            />
            <div className="flex w-full max-w-xl items-center justify-between">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setExpanded(false)}
                className="h-11 w-11 rounded-full text-[#EEEEEE] hover:bg-[#EEEEEE]/10"
                aria-label="Close Now Playing"
              >
                <ChevronDown className="h-5 w-5" />
              </Button>

              {/* Song | Video Segmented Toggle */}
              <div
                role="tablist"
                aria-label="Playback mode"
                className="inline-flex rounded-full border border-subtle bg-black/60 p-0.5"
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

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowQueue((prev) => !prev)}
                className={`h-11 w-11 rounded-full hover:bg-[#EEEEEE]/10 ${
                  showQueue ? "text-[#CF0A0A]" : "text-[#EEEEEE]"
                }`}
                aria-label="Toggle queue"
              >
                <ListMusic className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Main Area */}
          <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-between overflow-y-auto px-6 pb-8 pt-2">
            {showQueue ? (
              <div className="flex-1 overflow-y-auto py-2">
                <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#EEEEEE]/60">
                  Up Next ({totalUpNext})
                </h2>
                <QueueList />
              </div>
            ) : (
              <>
                {/* Large Artwork or Live Video Slot */}
                <div className="my-auto flex flex-col items-center py-4">
                  {mode === "video" ? (
                    <div
                      ref={videoSlotRef}
                      className="aspect-video w-full overflow-hidden rounded-lg border border-subtle bg-black"
                    />
                  ) : (
                    <div className="relative aspect-square w-full max-w-[320px] overflow-hidden rounded-lg border border-subtle bg-[#EEEEEE]/6">
                      <Image
                        src={currentTrack.thumbnail}
                        alt={currentTrack.title}
                        fill
                        sizes="320px"
                        className="object-cover"
                        priority
                      />
                    </div>
                  )}
                </div>

                {/* Track Title & Artist */}
                <div className="space-y-1">
                  <h1 className="line-clamp-2 text-xl font-bold tracking-tight text-[#EEEEEE]">
                    {currentTrack.title}
                  </h1>
                  <p className="truncate text-sm text-[#EEEEEE]/60">
                    {currentTrack.artist || currentTrack.channelTitle}
                  </p>
                </div>

                {/* Seek Slider (#CF0A0A) */}
                <div className="mt-5 space-y-2">
                  <Slider
                    value={[Math.min(currentTime, duration || 100)]}
                    max={duration > 0 ? duration : 100}
                    step={1}
                    onValueChange={([val]) => seekTo(val)}
                    aria-label="Seek track position"
                  />
                  <div className="flex justify-between text-xs text-[#EEEEEE]/60">
                    <span>{formatDuration(currentTime)}</span>
                    <span>{formatDuration(duration)}</span>
                  </div>
                </div>

                {/* Transport Controls */}
                <div className="mt-4 flex items-center justify-between">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleShuffle}
                    className={`h-11 w-11 rounded-full hover:bg-[#EEEEEE]/10 ${
                      shuffle ? "text-[#DC5F00]" : "text-[#EEEEEE]/60"
                    }`}
                    aria-label="Toggle shuffle"
                  >
                    <Shuffle className="h-5 w-5" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      if (currentTime > 3) {
                        seekTo(0);
                      } else {
                        prevTrack();
                      }
                    }}
                    className="h-12 w-12 rounded-full text-[#EEEEEE] hover:bg-[#EEEEEE]/10"
                    aria-label="Previous track"
                  >
                    <SkipBack className="h-6 w-6 fill-current" />
                  </Button>

                  <Button
                    size="icon"
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="h-16 w-16 rounded-full bg-[#CF0A0A] text-[#EEEEEE] hover:bg-[#CF0A0A]/90"
                    aria-label={isPlaying ? "Pause" : "Play"}
                  >
                    {isPlaying ? (
                      <Pause className="h-7 w-7 fill-current" />
                    ) : (
                      <Play className="ml-1 h-7 w-7 fill-current" />
                    )}
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => nextTrack()}
                    className="h-12 w-12 rounded-full text-[#EEEEEE] hover:bg-[#EEEEEE]/10"
                    aria-label="Next track"
                  >
                    <SkipForward className="h-6 w-6 fill-current" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={cycleRepeat}
                    className={`h-11 w-11 rounded-full hover:bg-[#EEEEEE]/10 ${
                      repeat !== "off" ? "text-[#DC5F00]" : "text-[#EEEEEE]/60"
                    }`}
                    aria-label={`Repeat mode: ${repeat}`}
                  >
                    {repeat === "one" ? (
                      <Repeat1 className="h-5 w-5" />
                    ) : (
                      <Repeat className="h-5 w-5" />
                    )}
                  </Button>
                </div>

                {/* Volume */}
                <div className="mt-5 flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleMute}
                    className="h-9 w-9 rounded-full text-[#EEEEEE]/60 hover:text-[#EEEEEE]"
                    aria-label={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </Button>
                  <Slider
                    value={[isMuted ? 0 : volume]}
                    max={100}
                    step={1}
                    onValueChange={([val]) => setVolume(val)}
                    aria-label="Volume"
                  />
                </div>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
