"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import {
  ChevronDown,
  ExternalLink,
  Headphones,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { usePlayerStore } from "@/store/usePlayerStore";
import { usePlayerContext } from "@/components/player/player-context";
import { QueueList } from "@/components/player/queue-list";
import { formatDuration } from "@/lib/utils";

export function NowPlayingSheet() {
  const [showQueue, setShowQueue] = useState(false);

  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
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
  const toggleMode = usePlayerStore((s) => s.toggleMode);
  const setExpanded = usePlayerStore((s) => s.setExpanded);

  const { seekTo } = usePlayerContext();
  const currentTrack = currentIndex >= 0 ? queue[currentIndex] : null;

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
          transition={{ type: "spring", stiffness: 320, damping: 34 }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.45 }}
          onDragEnd={handleDragEnd}
          className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-2xl"
          role="dialog"
          aria-modal="true"
          aria-label="Now Playing"
        >
          {/* Drag Handle + Header */}
          <div className="flex flex-col items-center px-4 pt-3 pb-2">
            <div
              className="mb-3 h-1.5 w-12 rounded-full bg-border"
              aria-hidden="true"
            />
            <div className="flex w-full max-w-2xl items-center justify-between">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setExpanded(false)}
                className="rounded-full"
                aria-label="Close Now Playing"
              >
                <ChevronDown className="h-5 w-5" />
              </Button>

              <div className="text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {mode === "audio" ? "Audio-Only Mode" : "Now Playing"}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant={showQueue ? "secondary" : "ghost"}
                  size="icon"
                  onClick={() => setShowQueue((prev) => !prev)}
                  className="rounded-full"
                  aria-label="Toggle queue"
                >
                  <ListMusic className="h-5 w-5" />
                </Button>
                <Link
                  href={`/watch/${currentTrack.id}`}
                  onClick={() => setExpanded(false)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-foreground transition hover:bg-secondary"
                  aria-label="Go to watch page"
                >
                  <ExternalLink className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-between overflow-y-auto px-6 pb-8 pt-2">
            {showQueue ? (
              <div className="flex-1 overflow-y-auto py-2">
                <h2 className="mb-3 text-base font-semibold">
                  Up Next ({queue.length})
                </h2>
                <QueueList />
              </div>
            ) : (
              <>
                {/* Album-art style showcase */}
                <div className="my-auto flex flex-col items-center py-4">
                  <div className="relative aspect-square w-full max-w-[300px] overflow-hidden rounded-3xl border border-border/60 bg-secondary shadow-2xl">
                    <Image
                      src={currentTrack.thumbnail}
                      alt={currentTrack.title}
                      fill
                      sizes="320px"
                      className="object-cover"
                      priority
                    />
                  </div>
                </div>

                {/* Track Info */}
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h1 className="line-clamp-2 text-xl font-bold tracking-tight text-foreground">
                        {currentTrack.title}
                      </h1>
                      <p className="truncate text-sm font-medium text-muted-foreground">
                        {currentTrack.channelTitle}
                      </p>
                    </div>
                    <Button
                      variant={mode === "audio" ? "default" : "outline"}
                      size="sm"
                      onClick={toggleMode}
                      className="shrink-0 rounded-full gap-1.5"
                      aria-label="Toggle audio-only mode"
                    >
                      {mode === "audio" ? (
                        <>
                          <Headphones className="h-4 w-4" />
                          Audio
                        </>
                      ) : (
                        <>
                          <Video className="h-4 w-4" />
                          Video
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Seek Slider */}
                <div className="mt-5 space-y-2">
                  <Slider
                    value={[Math.min(currentTime, duration || 100)]}
                    max={duration > 0 ? duration : 100}
                    step={1}
                    onValueChange={([val]) => seekTo(val)}
                    aria-label="Seek track position"
                  />
                  <div className="flex justify-between text-xs font-medium text-muted-foreground">
                    <span>{formatDuration(currentTime)}</span>
                    <span>{formatDuration(duration)}</span>
                  </div>
                </div>

                {/* Primary Transport Controls */}
                <div className="mt-4 flex items-center justify-between">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleShuffle}
                    className={`rounded-full ${
                      shuffle ? "text-primary" : "text-muted-foreground"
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
                    className="h-12 w-12 rounded-full"
                    aria-label="Previous track"
                  >
                    <SkipBack className="h-6 w-6 fill-current" />
                  </Button>

                  <Button
                    variant="default"
                    size="icon"
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="h-16 w-16 rounded-full shadow-lg"
                    aria-label={isPlaying ? "Pause" : "Play"}
                  >
                    {isPlaying ? (
                      <Pause className="h-7 w-7 fill-current" />
                    ) : (
                      <Play className="h-7 w-7 fill-current ml-1" />
                    )}
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => nextTrack()}
                    className="h-12 w-12 rounded-full"
                    aria-label="Next track"
                  >
                    <SkipForward className="h-6 w-6 fill-current" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={cycleRepeat}
                    className={`rounded-full ${
                      repeat !== "off" ? "text-primary" : "text-muted-foreground"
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

                {/* Volume Slider */}
                <div className="mt-6 flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleMute}
                    className="h-8 w-8 rounded-full"
                    aria-label={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-muted-foreground" />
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
