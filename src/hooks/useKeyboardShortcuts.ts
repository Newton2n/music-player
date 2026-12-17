"use client";

import { useEffect } from "react";
import { usePlayerStore } from "@/store/usePlayerStore";

interface UseKeyboardShortcutsProps {
  seekBy: (delta: number) => void;
}

export function useKeyboardShortcuts({ seekBy }: UseKeyboardShortcutsProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const state = usePlayerStore.getState();
      if (state.queue.length === 0) return;

      switch (e.code) {
        case "Space":
          e.preventDefault();
          state.setIsPlaying(!state.isPlaying);
          break;
        case "KeyJ":
          e.preventDefault();
          seekBy(-10);
          break;
        case "KeyL":
          e.preventDefault();
          seekBy(10);
          break;
        case "KeyN":
          e.preventDefault();
          state.nextTrack();
          break;
        case "KeyP":
          e.preventDefault();
          state.prevTrack();
          break;
        case "KeyM":
          e.preventDefault();
          state.toggleMute();
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [seekBy]);
}
