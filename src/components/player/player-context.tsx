"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useYouTubePlayer } from "@/hooks/useYouTubePlayer";
import { useMediaSession } from "@/hooks/useMediaSession";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { usePlayerStore } from "@/store/usePlayerStore";

interface PlayerContextValue {
  isReady: boolean;
  seekTo: (seconds: number) => void;
  seekBy: (delta: number) => void;
  registerWatchSlot: (el: HTMLDivElement | null) => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayerContext(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error("usePlayerContext must be used within PlayerProvider");
  }
  return ctx;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const [watchSlot, setWatchSlot] = useState<HTMLDivElement | null>(null);
  const [slotRect, setSlotRect] = useState<DOMRect | null>(null);

  const mode = usePlayerStore((s) => s.mode);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isExpanded = usePlayerStore((s) => s.isExpanded);

  const { isReady, seekTo, seekBy } = useYouTubePlayer(playerContainerRef);
  useMediaSession({ seekTo, seekBy });
  useKeyboardShortcuts({ seekBy });

  const registerWatchSlot = useCallback((el: HTMLDivElement | null) => {
    setWatchSlot(el);
  }, []);

  useEffect(() => {
    if (!watchSlot) {
      setSlotRect(null);
      return;
    }

    const updateRect = () => {
      setSlotRect(watchSlot.getBoundingClientRect());
    };

    updateRect();
    const ro = new ResizeObserver(updateRect);
    ro.observe(watchSlot);

    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect);
    };
  }, [watchSlot]);

  const showDockedVideo =
    Boolean(watchSlot && slotRect) &&
    mode === "video" &&
    currentIndex >= 0 &&
    !isExpanded;

  const containerStyle: React.CSSProperties = showDockedVideo && slotRect
    ? {
        position: "fixed",
        top: slotRect.top,
        left: slotRect.left,
        width: slotRect.width,
        height: slotRect.height,
        zIndex: 15,
        opacity: 1,
        pointerEvents: "auto",
        borderRadius: "1rem",
        overflow: "hidden",
      }
    : {
        position: "fixed",
        bottom: 0,
        right: 0,
        width: 320,
        height: 180,
        zIndex: 0,
        opacity: 0.01,
        pointerEvents: "none",
        overflow: "hidden",
      };

  return (
    <PlayerContext.Provider
      value={{ isReady, seekTo, seekBy, registerWatchSlot }}
    >
      {children}
      {/* Single persistent YouTube IFrame container mounted outside page transitions */}
      <div
        ref={playerContainerRef}
        style={containerStyle}
        aria-hidden={!showDockedVideo}
        className="bg-black shadow-xl [&_iframe]:h-full [&_iframe]:w-full"
      />
    </PlayerContext.Provider>
  );
}
