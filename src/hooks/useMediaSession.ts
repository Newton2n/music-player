"use client";

import { useEffect, useRef } from "react";
import { usePlayerStore } from "@/store/usePlayerStore";

// Valid 1-second silent WAV (8kHz mono 8-bit PCM) data URI for mobile Media Session keep-alive
const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

interface UseMediaSessionProps {
  seekTo: (seconds: number) => void;
  seekBy: (delta: number) => void;
}

export function useMediaSession({ seekTo, seekBy }: UseMediaSessionProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTrack = usePlayerStore((s) => s.current);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);

  // Create silent looping <audio> keep-alive element
  useEffect(() => {
    if (typeof window === "undefined") return;
    const audio = new Audio(SILENT_WAV_DATA_URI);
    audio.loop = true;
    audio.volume = 0.01;
    audio.setAttribute("playsinline", "true");
    audioRef.current = audio;

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  // Sync silent audio playback with player state to keep lock-screen session alive
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying && currentTrack) {
      audio.play().catch(() => {
        // Autoplay restriction before user interaction is expected
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, currentTrack]);

  // Update Media Session metadata (96px - 512px artwork) on every track change
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
      return;
    }

    if (!currentTrack) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = "none";
      return;
    }

    const baseThumb =
      currentTrack.thumbnails.maxres ??
      currentTrack.thumbnails.high ??
      currentTrack.thumbnails.medium ??
      currentTrack.thumbnail;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist || currentTrack.channelTitle,
      album: "Melody Online",
      artwork: [
        {
          src: currentTrack.thumbnails.default ?? baseThumb,
          sizes: "96x96",
          type: "image/jpeg",
        },
        {
          src: currentTrack.thumbnails.medium ?? baseThumb,
          sizes: "128x128",
          type: "image/jpeg",
        },
        {
          src: currentTrack.thumbnails.medium ?? baseThumb,
          sizes: "192x192",
          type: "image/jpeg",
        },
        {
          src: currentTrack.thumbnails.high ?? baseThumb,
          sizes: "256x256",
          type: "image/jpeg",
        },
        {
          src: currentTrack.thumbnails.standard ?? baseThumb,
          sizes: "384x384",
          type: "image/jpeg",
        },
        { src: baseThumb, sizes: "512x512", type: "image/jpeg" },
      ],
    });
  }, [currentTrack]);

  // Update playbackState
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
      return;
    }
    navigator.mediaSession.playbackState = !currentTrack
      ? "none"
      : isPlaying
      ? "playing"
      : "paused";
  }, [isPlaying, currentTrack]);

  // Update positionState
  useEffect(() => {
    if (
      typeof navigator === "undefined" ||
      !("mediaSession" in navigator) ||
      typeof navigator.mediaSession.setPositionState !== "function"
    ) {
      return;
    }

    if (!currentTrack || !Number.isFinite(duration) || duration <= 0) {
      return;
    }

    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: 1,
        position: Math.min(Math.max(0, currentTime), duration),
      });
    } catch {
      // Some browsers throw if duration/position momentarily mismatch
    }
  }, [currentTime, duration, currentTrack]);

  // Register Media Session action handlers
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
      return;
    }

    const ms = navigator.mediaSession;
    const handlers: Array<
      [MediaSessionAction, MediaSessionActionHandler | null]
    > = [
      ["play", () => setIsPlaying(true)],
      ["pause", () => setIsPlaying(false)],
      [
        "previoustrack",
        () => {
          const state = usePlayerStore.getState();
          if (state.currentTime > 3) {
            seekTo(0);
          } else {
            prevTrack();
          }
        },
      ],
      ["nexttrack", () => nextTrack()],
      ["seekbackward", (details) => seekBy(-(details.seekOffset ?? 10))],
      ["seekforward", (details) => seekBy(details.seekOffset ?? 10)],
      [
        "seekto",
        (details) => {
          if (typeof details.seekTime === "number") {
            seekTo(details.seekTime);
          }
        },
      ],
    ];

    for (const [action, handler] of handlers) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Unsupported action in this browser
      }
    }

    return () => {
      for (const [action] of handlers) {
        try {
          ms.setActionHandler(action, null);
        } catch {
          // Ignore
        }
      }
    };
  }, [setIsPlaying, nextTrack, prevTrack, seekTo, seekBy]);
}
