"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { usePlayerStore } from "@/store/usePlayerStore";

export interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  loadVideoById: (videoId: string, startSeconds?: number) => void;
  cueVideoById: (videoId: string, startSeconds?: number) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    elementId: string | HTMLElement,
    options: {
      videoId?: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: {
          target: YTPlayerInstance;
          data: number;
        }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiLoadPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Window unavailable"));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  apiLoadPromise = new Promise<YTNamespace>((resolve) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      if (window.YT) {
        resolve(window.YT);
      }
    };

    if (!document.getElementById("youtube-iframe-api")) {
      const script = document.createElement("script");
      script.id = "youtube-iframe-api";
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return apiLoadPromise;
}

export function useYouTubePlayer(
  containerRef: React.RefObject<HTMLDivElement | null>
) {
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const loadedVideoIdRef = useRef<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const currentTrack = usePlayerStore((s) => s.current);
  const autoplay = usePlayerStore((s) => s.autoplay);
  const autoplayQueueLength = usePlayerStore((s) => s.autoplayQueue.length);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const repeat = usePlayerStore((s) => s.repeat);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const setIsBuffering = usePlayerStore((s) => s.setIsBuffering);
  const setProgress = usePlayerStore((s) => s.setProgress);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prefetchAutoplay = usePlayerStore((s) => s.prefetchAutoplay);

  const currentTrackId = currentTrack?.id ?? null;
  const repeatRef = useRef(repeat);
  repeatRef.current = repeat;

  const nextTrackRef = useRef(nextTrack);
  nextTrackRef.current = nextTrack;

  // Prefetch autoplay recommendations whenever current track is set and queue is low
  useEffect(() => {
    if (currentTrackId && autoplay && autoplayQueueLength < 3) {
      void prefetchAutoplay(currentTrackId);
    }
  }, [currentTrackId, autoplay, autoplayQueueLength, prefetchAutoplay]);

  // Initialize the single persistent YT.Player once we have a track ID
  useEffect(() => {
    if (!currentTrackId || playerRef.current) return;
    let cancelled = false;

    loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !containerRef.current || playerRef.current) return;

      const playerTarget = document.createElement("div");
      playerTarget.id = "melody-online-yt-iframe";
      containerRef.current.innerHTML = "";
      containerRef.current.appendChild(playerTarget);

      loadedVideoIdRef.current = currentTrackId;

      playerRef.current = new YT.Player(playerTarget, {
        width: "100%",
        height: "100%",
        videoId: currentTrackId,
        playerVars: {
          autoplay: usePlayerStore.getState().isPlaying ? 1 : 0,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            setIsReady(true);
            const state = usePlayerStore.getState();
            event.target.setVolume(state.volume);
            if (state.isMuted) {
              event.target.mute();
            } else {
              event.target.unMute();
            }
            if (state.isPlaying) {
              event.target.playVideo();
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            const YTState = window.YT?.PlayerState;
            if (!YTState) return;

            if (event.data === YTState.PLAYING) {
              setIsPlaying(true);
              setIsBuffering(false);
              const dur = event.target.getDuration();
              if (dur > 0) {
                setProgress(event.target.getCurrentTime(), dur);
              }
            } else if (event.data === YTState.BUFFERING) {
              setIsBuffering(true);
            } else if (event.data === YTState.PAUSED) {
              setIsPlaying(false);
              setIsBuffering(false);
            } else if (event.data === YTState.ENDED) {
              setIsBuffering(false);
              if (repeatRef.current === "one") {
                event.target.seekTo(0, true);
                event.target.playVideo();
              } else {
                nextTrackRef.current();
              }
            }
          },
          onError: (event) => {
            const code = event.data;
            if (code === 101 || code === 150) {
              toast.error("Playback restricted by video owner", {
                description:
                  "This video cannot be played in embedded players. Skipping...",
              });
            } else if (code === 100) {
              toast.error("Video unavailable", {
                description: "This video was removed or is private. Skipping...",
              });
            } else {
              toast.error(`YouTube player error (${code})`);
            }
            nextTrackRef.current();
          },
        },
      });
    });

    return () => {
      cancelled = true;
    };
    // Intentionally only trigger initialization when currentTrackId becomes available
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrackId]);

  // Destroy player only when the root provider unmounts
  useEffect(() => {
    return () => {
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore cleanup errors
        }
        playerRef.current = null;
      }
    };
  }, []);

  // Load track when currentTrack changes (single video only via loadVideoById)
  useEffect(() => {
    const player = playerRef.current;
    if (!isReady || !player || !currentTrack) return;

    if (loadedVideoIdRef.current !== currentTrack.id) {
      loadedVideoIdRef.current = currentTrack.id;
      if (isPlaying) {
        player.loadVideoById(currentTrack.id, 0);
      } else {
        player.cueVideoById(currentTrack.id, 0);
      }
    }
  }, [currentTrack, isPlaying, isReady]);

  // Sync play/pause only when state actually diverges
  useEffect(() => {
    const player = playerRef.current;
    if (!isReady || !player || !currentTrack) return;
    if (loadedVideoIdRef.current !== currentTrack.id) return;

    const ytState = player.getPlayerState?.();
    const YTState = window.YT?.PlayerState;
    if (!YTState) return;

    if (isPlaying && (ytState === YTState.PAUSED || ytState === YTState.CUED)) {
      player.playVideo();
    } else if (!isPlaying && ytState === YTState.PLAYING) {
      player.pauseVideo();
    }
  }, [isPlaying, isReady, currentTrack]);

  // Sync volume & mute
  useEffect(() => {
    const player = playerRef.current;
    if (!isReady || !player) return;
    player.setVolume(volume);
    if (isMuted) {
      player.mute();
    } else {
      player.unMute();
    }
  }, [volume, isMuted, isReady]);

  // Poll progress while playing
  useEffect(() => {
    if (!isReady || !isPlaying) return;
    const interval = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      const cur = player.getCurrentTime?.() ?? 0;
      const dur = player.getDuration?.() ?? 0;
      if (dur > 0) {
        setProgress(cur, dur);
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [isReady, isPlaying, setProgress]);

  const seekTo = useCallback(
    (seconds: number) => {
      const player = playerRef.current;
      if (!player || !isReady) return;
      const clamped = Math.max(0, seconds);
      player.seekTo(clamped, true);
      setProgress(clamped);
    },
    [isReady, setProgress]
  );

  const seekBy = useCallback(
    (delta: number) => {
      const player = playerRef.current;
      if (!player || !isReady) return;
      const current = player.getCurrentTime?.() ?? 0;
      const dur = player.getDuration?.() ?? 0;
      const target = Math.max(0, Math.min(dur || Infinity, current + delta));
      player.seekTo(target, true);
      setProgress(target);
    },
    [isReady, setProgress]
  );

  return {
    isReady,
    seekTo,
    seekBy,
    currentTrack,
  };
}
