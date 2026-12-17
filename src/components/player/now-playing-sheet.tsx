"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import {
  ChevronDown,
  Heart,
  Infinity as InfinityIcon,
  ListMusic,
  Loader2,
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
import { toast } from "sonner";
import { IconButton } from "@/components/ui/icon-button";
import { Slider } from "@/components/ui/slider";
import { usePlayerStore } from "@/store/usePlayerStore";
import { usePlayerContext } from "@/components/player/player-context";
import { QueueList } from "@/components/player/queue-list";
import { formatDuration, triggerHaptic } from "@/lib/utils";

function useArtworkTint(src: string | undefined): string {
  const [tint, setTint] = useState("rgba(207, 10, 10, 0.2)");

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
            )}, ${Math.round(b / count)}, 0.26)`
          );
        }
      } catch {
        setTint("rgba(207, 10, 10, 0.2)");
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
  const [isDesktopXl, setIsDesktopXl] = useState(false);
  const [isTitleOverflowing, setIsTitleOverflowing] = useState(false);
  const videoSlotRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  const currentTrack = usePlayerStore((s) => s.current);
  const userQueueCount = usePlayerStore((s) => s.userQueue.length);
  const autoplayQueueCount = usePlayerStore((s) => s.autoplayQueue.length);
  const autoplay = usePlayerStore((s) => s.autoplay);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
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
  const toggleAutoplay = usePlayerStore((s) => s.toggleAutoplay);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const setMode = usePlayerStore((s) => s.setMode);
  const setExpanded = usePlayerStore((s) => s.setExpanded);

  const { seekTo, registerSheetSlot } = usePlayerContext();
  const tintColor = useArtworkTint(currentTrack?.thumbnail);
  const totalUpNext = userQueueCount + (autoplay ? autoplayQueueCount : 0);
  const isLiked = currentTrack ? likedIds.includes(currentTrack.id) : false;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1280px)");
    const update = () => setIsDesktopXl(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const isVisible = Boolean(currentTrack && (isExpanded || isDesktopXl));

  useEffect(() => {
    if (isVisible && mode === "video" && !showQueue) {
      registerSheetSlot(videoSlotRef.current);
    } else {
      registerSheetSlot(null);
    }
    return () => registerSheetSlot(null);
  }, [isVisible, mode, showQueue, registerSheetSlot]);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    setIsTitleOverflowing(el.scrollWidth > el.clientWidth + 4);
  }, [currentTrack?.title, isVisible]);

  // Escape closes mobile/tablet sheet & basic focus trap
  useEffect(() => {
    if (!isExpanded || isDesktopXl) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpanded(false);
        return;
      }
      if (e.key === "Tab" && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isExpanded, isDesktopXl, setExpanded]);

  const handleSheetDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (!isDesktopXl && (info.offset.y > 120 || info.velocity.y > 500)) {
      setExpanded(false);
    }
  };

  const handleArtworkSwipe = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -70 || info.velocity.x < -450) {
      triggerHaptic();
      nextTrack();
    } else if (info.offset.x > 70 || info.velocity.x > 450) {
      triggerHaptic();
      prevTrack();
    }
  };

  const handleLikeToggle = () => {
    if (!currentTrack) return;
    triggerHaptic();
    const nowLiked = toggleLike(currentTrack);
    toast(nowLiked ? "Added to Liked songs" : "Removed from Liked songs", {
      description: currentTrack.title,
      action: {
        label: "Undo",
        onClick: () => toggleLike(currentTrack),
      },
    });
  };

  return (
    <AnimatePresence>
      {isVisible && currentTrack && (
        <motion.div
          ref={sheetRef}
          initial={isDesktopXl ? { opacity: 0 } : { y: "100%" }}
          animate={isDesktopXl ? { opacity: 1 } : { y: 0 }}
          exit={isDesktopXl ? { opacity: 0 } : { y: "100%" }}
          transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
          drag={isDesktopXl ? false : "y"}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.35 }}
          onDragEnd={handleSheetDragEnd}
          style={{
            background: `linear-gradient(180deg, ${tintColor} 0%, #000000 58%)`,
          }}
          className={
            isDesktopXl
              ? "fixed inset-y-0 right-0 z-30 flex h-[100dvh] w-[380px] flex-col border-l border-subtle bg-black text-[#EEEEEE]"
              : "fixed inset-0 z-50 flex h-[100dvh] flex-col rounded-t-3xl bg-black pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-[#EEEEEE]"
          }
          role={isDesktopXl ? "complementary" : "dialog"}
          aria-modal={!isDesktopXl}
          aria-label="Now Playing"
        >
          {/* Top Bar */}
          <div className="flex flex-col items-center px-4 pb-2 pt-3">
            {!isDesktopXl && (
              <div
                className="mb-3 h-1 w-10 rounded-full bg-[#EEEEEE]/20"
                aria-hidden="true"
              />
            )}
            <div className="flex w-full max-w-xl items-center justify-between">
              {!isDesktopXl ? (
                <IconButton
                  onClick={() => setExpanded(false)}
                  aria-label="Minimize Now Playing"
                >
                  <ChevronDown className="h-5 w-5" />
                </IconButton>
              ) : (
                <span className="px-2 text-xs font-bold uppercase tracking-wider text-[#EEEEEE]/60">
                  Now Playing
                </span>
              )}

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
                  onClick={() => {
                    triggerHaptic();
                    setMode("audio");
                  }}
                  className={`min-h-[36px] rounded-full px-4 text-xs font-semibold transition ${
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
                  onClick={() => {
                    triggerHaptic();
                    setMode("video");
                  }}
                  className={`min-h-[36px] rounded-full px-4 text-xs font-semibold transition ${
                    mode === "video"
                      ? "bg-[#EEEEEE] text-black"
                      : "text-[#EEEEEE]/60 hover:text-[#EEEEEE]"
                  }`}
                >
                  Video
                </button>
              </div>

              <IconButton
                onClick={() => {
                  triggerHaptic();
                  setShowQueue((prev) => !prev);
                }}
                active={showQueue}
                aria-pressed={showQueue}
                aria-label="Toggle Up Next queue"
              >
                <ListMusic className="h-5 w-5" />
              </IconButton>
            </div>
          </div>

          {/* Main Area */}
          <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-between overflow-y-auto px-6 pb-6 pt-2">
            {showQueue ? (
              <div className="flex-1 overflow-y-auto py-2">
                <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#EEEEEE]/60">
                  Up Next ({totalUpNext})
                </h2>
                <QueueList />
              </div>
            ) : (
              <>
                {/* Large Artwork (swipe left/right for next/prev) or Live Video Slot */}
                <div className="my-auto flex flex-col items-center py-3">
                  {mode === "video" ? (
                    <div
                      ref={videoSlotRef}
                      className="aspect-video w-full overflow-hidden rounded-lg border border-subtle bg-black"
                    />
                  ) : (
                    <motion.div
                      drag="x"
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.25}
                      onDragEnd={handleArtworkSwipe}
                      className="relative aspect-square w-[min(80vw,400px)] max-w-full cursor-grab overflow-hidden rounded-lg border border-subtle bg-[#EEEEEE]/6 active:cursor-grabbing xl:w-[min(100%,300px)]"
                    >
                      <Image
                        src={currentTrack.thumbnail}
                        alt={currentTrack.title}
                        fill
                        sizes="(min-width: 1280px) 300px, 400px"
                        className="pointer-events-none object-cover"
                        priority
                      />
                    </motion.div>
                  )}
                </div>

                {/* Track Title & Artist + Like Button */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <h1
                      ref={titleRef}
                      className={`text-xl font-bold tracking-tight text-[#EEEEEE] ${
                        isTitleOverflowing ? "animate-marquee" : "truncate"
                      }`}
                    >
                      {currentTrack.title}
                    </h1>
                    <p className="mt-0.5 truncate text-sm text-[#EEEEEE]/60">
                      {currentTrack.artist || currentTrack.channelTitle}
                    </p>
                  </div>

                  <IconButton
                    onClick={handleLikeToggle}
                    aria-label={isLiked ? "Unlike track" : "Like track"}
                    aria-pressed={isLiked}
                    className={
                      isLiked
                        ? "text-[#CF0A0A] hover:text-[#CF0A0A]"
                        : "text-[#EEEEEE]/60"
                    }
                  >
                    <Heart
                      className={`h-5 w-5 ${isLiked ? "fill-[#CF0A0A]" : ""}`}
                    />
                  </IconButton>
                </div>

                {/* Seek Bar (44px touch area) */}
                <div className="mt-3 space-y-1">
                  <Slider
                    value={[Math.min(currentTime, duration || 100)]}
                    max={duration > 0 ? duration : 100}
                    step={1}
                    valueText={`${formatDuration(currentTime)} of ${formatDuration(
                      duration
                    )}`}
                    onValueChange={([val]) => seekTo(val)}
                    aria-label="Seek track position"
                  />
                  <div className="flex justify-between text-xs text-[#EEEEEE]/60">
                    <span>{formatDuration(currentTime)}</span>
                    <span>{formatDuration(duration)}</span>
                  </div>
                </div>

                {/* Primary & Secondary Controls */}
                <div className="mt-3 flex items-center justify-between">
                  <IconButton
                    onClick={() => {
                      triggerHaptic();
                      toggleShuffle();
                    }}
                    active={shuffle}
                    aria-pressed={shuffle}
                    aria-label="Toggle shuffle"
                  >
                    <Shuffle className="h-5 w-5" />
                  </IconButton>

                  <IconButton
                    onClick={() => {
                      triggerHaptic();
                      if (currentTime > 3) {
                        seekTo(0);
                      } else {
                        prevTrack();
                      }
                    }}
                    aria-label="Previous track"
                    className="h-12 w-12 text-[#EEEEEE]"
                  >
                    <SkipBack className="h-6 w-6 fill-current" />
                  </IconButton>

                  {/* 72px Primary Play/Pause CTA */}
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      setIsPlaying(!isPlaying);
                    }}
                    aria-label={isPlaying ? "Pause" : "Play"}
                    className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-[#CF0A0A] text-[#EEEEEE] transition-transform duration-150 hover:bg-[#DC5F00] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00]"
                  >
                    {isBuffering && isPlaying ? (
                      <Loader2 className="h-8 w-8 animate-spin" />
                    ) : isPlaying ? (
                      <Pause className="h-8 w-8 fill-current" />
                    ) : (
                      <Play className="ml-1 h-8 w-8 fill-current" />
                    )}
                  </button>

                  <IconButton
                    onClick={() => {
                      triggerHaptic();
                      nextTrack();
                    }}
                    aria-label="Next track"
                    className="h-12 w-12 text-[#EEEEEE]"
                  >
                    <SkipForward className="h-6 w-6 fill-current" />
                  </IconButton>

                  <IconButton
                    onClick={() => {
                      triggerHaptic();
                      cycleRepeat();
                    }}
                    active={repeat !== "off"}
                    aria-pressed={repeat !== "off"}
                    aria-label={`Repeat mode: ${repeat}`}
                  >
                    {repeat === "one" ? (
                      <Repeat1 className="h-5 w-5" />
                    ) : (
                      <Repeat className="h-5 w-5" />
                    )}
                  </IconButton>
                </div>

                {/* Volume + Autoplay Toggle Row */}
                <div className="mt-4 flex items-center gap-3">
                  <IconButton
                    onClick={toggleMute}
                    aria-label={isMuted ? "Unmute" : "Mute"}
                    aria-pressed={isMuted}
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </IconButton>
                  <Slider
                    value={[isMuted ? 0 : volume]}
                    max={100}
                    step={1}
                    valueText={`${isMuted ? 0 : volume}% volume`}
                    onValueChange={([val]) => setVolume(val)}
                    aria-label="Volume"
                  />
                  <IconButton
                    onClick={() => {
                      triggerHaptic();
                      toggleAutoplay();
                      toast(autoplay ? "Autoplay off" : "Autoplay on");
                    }}
                    active={autoplay}
                    aria-pressed={autoplay}
                    aria-label="Toggle Autoplay"
                  >
                    <InfinityIcon className="h-4 w-4" />
                  </IconButton>
                </div>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
