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
  registerSheetSlot: (el: HTMLDivElement | null) => void;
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
  const [sheetSlot, setSheetSlot] = useState<HTMLDivElement | null>(null);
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

  const registerSheetSlot = useCallback((el: HTMLDivElement | null) => {
    setSheetSlot(el);
  }, []);

  // Prefer sheetSlot when Now Playing is expanded; otherwise watchSlot
  const activeSlot = isExpanded ? sheetSlot : watchSlot;

  useEffect(() => {
    if (!activeSlot || mode !== "video" || currentIndex < 0) {
      setSlotRect(null);
      return;
    }

    const updateRect = () => {
      setSlotRect(activeSlot.getBoundingClientRect());
    };

    updateRect();
    const ro = new ResizeObserver(updateRect);
    ro.observe(activeSlot);

    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect);
    };
  }, [activeSlot, mode, currentIndex]);

  const showDockedVideo =
    Boolean(activeSlot && slotRect && slotRect.width > 0) &&
    mode === "video" &&
    currentIndex >= 0;

  const containerStyle: React.CSSProperties =
    showDockedVideo && slotRect
      ? {
          position: "fixed",
          top: slotRect.top,
          left: slotRect.left,
          width: slotRect.width,
          height: slotRect.height,
          zIndex: isExpanded ? 60 : 15,
          opacity: 1,
          pointerEvents: "auto",
          borderRadius: "0.5rem",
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
      value={{
        isReady,
        seekTo,
        seekBy,
        registerWatchSlot,
        registerSheetSlot,
      }}
    >
      {children}
      <div
        ref={playerContainerRef}
        style={containerStyle}
        aria-hidden={!showDockedVideo}
        className="bg-black [&_iframe]:h-full [&_iframe]:w-full"
      />
    </PlayerContext.Provider>
  );
}
