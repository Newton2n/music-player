"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { MediaItem } from "@/types/youtube";

export type RepeatMode = "off" | "all" | "one";
export type PlaybackMode = "video" | "audio";

export interface LocalPlaylist {
  id: string;
  name: string;
  items: MediaItem[];
}

interface PlayerState {
  queue: MediaItem[];
  currentIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  repeat: RepeatMode;
  shuffle: boolean;
  mode: PlaybackMode;
  isExpanded: boolean;
  history: MediaItem[];
  localPlaylists: LocalPlaylist[];

  playTrack: (track: MediaItem, newQueue?: MediaItem[]) => void;
  addToQueue: (track: MediaItem) => void;
  playNextInQueue: (track: MediaItem) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;
  setCurrentIndex: (index: number) => void;
  nextTrack: () => MediaItem | null;
  prevTrack: () => MediaItem | null;
  setIsPlaying: (playing: boolean) => void;
  setProgress: (currentTime: number, duration?: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  cycleRepeat: () => void;
  toggleShuffle: () => void;
  setMode: (mode: PlaybackMode) => void;
  toggleMode: () => void;
  setExpanded: (expanded: boolean) => void;
  saveToLocalPlaylist: (playlistId: string, track: MediaItem) => void;
  createLocalPlaylist: (name: string, initialTrack?: MediaItem) => string;
  clearHistory: () => void;
}

function pushHistory(history: MediaItem[], track: MediaItem): MediaItem[] {
  const filtered = history.filter((item) => item.id !== track.id);
  return [track, ...filtered].slice(0, 50);
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      queue: [],
      currentIndex: -1,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      volume: 85,
      isMuted: false,
      repeat: "off",
      shuffle: false,
      mode: "video",
      isExpanded: false,
      history: [],
      localPlaylists: [
        { id: "favorites", name: "Saved Mix", items: [] },
      ],

      playTrack: (track, newQueue) => {
        const state = get();
        let nextQueue = newQueue ? [...newQueue] : [...state.queue];
        let nextIndex = nextQueue.findIndex((t) => t.id === track.id);

        if (nextIndex === -1) {
          if (newQueue) {
            nextQueue = [track, ...nextQueue];
            nextIndex = 0;
          } else {
            const insertAt =
              state.currentIndex >= 0 ? state.currentIndex + 1 : 0;
            nextQueue.splice(insertAt, 0, track);
            nextIndex = insertAt;
          }
        }

        set({
          queue: nextQueue,
          currentIndex: nextIndex,
          isPlaying: true,
          currentTime: 0,
          duration: track.durationSeconds ?? 0,
          history: pushHistory(state.history, track),
        });
      },

      addToQueue: (track) => {
        const state = get();
        if (state.queue.length === 0) {
          set({
            queue: [track],
            currentIndex: 0,
            isPlaying: true,
            history: pushHistory(state.history, track),
          });
          return;
        }
        set({ queue: [...state.queue, track] });
      },

      playNextInQueue: (track) => {
        const state = get();
        if (state.queue.length === 0) {
          set({
            queue: [track],
            currentIndex: 0,
            isPlaying: true,
            history: pushHistory(state.history, track),
          });
          return;
        }
        const nextQueue = [...state.queue];
        const insertAt = Math.max(0, state.currentIndex + 1);
        nextQueue.splice(insertAt, 0, track);
        set({ queue: nextQueue });
      },

      removeFromQueue: (index) => {
        const state = get();
        if (index < 0 || index >= state.queue.length) return;
        const nextQueue = state.queue.filter((_, i) => i !== index);
        let nextIndex = state.currentIndex;

        if (nextQueue.length === 0) {
          nextIndex = -1;
        } else if (index < state.currentIndex) {
          nextIndex = state.currentIndex - 1;
        } else if (index === state.currentIndex) {
          nextIndex = Math.min(state.currentIndex, nextQueue.length - 1);
        }

        set({
          queue: nextQueue,
          currentIndex: nextIndex,
          isPlaying: nextQueue.length > 0 ? state.isPlaying : false,
        });
      },

      reorderQueue: (fromIndex, toIndex) => {
        const state = get();
        if (
          fromIndex === toIndex ||
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= state.queue.length ||
          toIndex >= state.queue.length
        ) {
          return;
        }

        const nextQueue = [...state.queue];
        const [moved] = nextQueue.splice(fromIndex, 1);
        nextQueue.splice(toIndex, 0, moved);

        let nextIndex = state.currentIndex;
        if (state.currentIndex === fromIndex) {
          nextIndex = toIndex;
        } else if (
          fromIndex < state.currentIndex &&
          toIndex >= state.currentIndex
        ) {
          nextIndex = state.currentIndex - 1;
        } else if (
          fromIndex > state.currentIndex &&
          toIndex <= state.currentIndex
        ) {
          nextIndex = state.currentIndex + 1;
        }

        set({ queue: nextQueue, currentIndex: nextIndex });
      },

      clearQueue: () => {
        set({
          queue: [],
          currentIndex: -1,
          isPlaying: false,
          currentTime: 0,
          duration: 0,
          isExpanded: false,
        });
      },

      setCurrentIndex: (index) => {
        const state = get();
        if (index < 0 || index >= state.queue.length) return;
        const track = state.queue[index];
        set({
          currentIndex: index,
          isPlaying: true,
          currentTime: 0,
          duration: track.durationSeconds ?? 0,
          history: pushHistory(state.history, track),
        });
      },

      nextTrack: () => {
        const state = get();
        if (state.queue.length === 0) return null;

        let nextIndex = state.currentIndex;
        if (state.shuffle && state.queue.length > 1) {
          do {
            nextIndex = Math.floor(Math.random() * state.queue.length);
          } while (nextIndex === state.currentIndex);
        } else if (state.currentIndex + 1 < state.queue.length) {
          nextIndex = state.currentIndex + 1;
        } else if (state.repeat === "all") {
          nextIndex = 0;
        } else {
          set({ isPlaying: false });
          return null;
        }

        const track = state.queue[nextIndex];
        set({
          currentIndex: nextIndex,
          isPlaying: true,
          currentTime: 0,
          duration: track.durationSeconds ?? 0,
          history: pushHistory(state.history, track),
        });
        return track;
      },

      prevTrack: () => {
        const state = get();
        if (state.queue.length === 0) return null;

        let prevIndex = state.currentIndex - 1;
        if (prevIndex < 0) {
          prevIndex = state.repeat === "all" ? state.queue.length - 1 : 0;
        }

        const track = state.queue[prevIndex];
        set({
          currentIndex: prevIndex,
          isPlaying: true,
          currentTime: 0,
          duration: track.durationSeconds ?? 0,
          history: pushHistory(state.history, track),
        });
        return track;
      },

      setIsPlaying: (isPlaying) => set({ isPlaying }),

      setProgress: (currentTime, duration) =>
        set((state) => ({
          currentTime,
          duration: duration !== undefined ? duration : state.duration,
        })),

      setVolume: (volume) =>
        set({ volume: Math.max(0, Math.min(100, volume)), isMuted: volume === 0 }),

      toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),

      cycleRepeat: () =>
        set((state) => ({
          repeat:
            state.repeat === "off"
              ? "all"
              : state.repeat === "all"
              ? "one"
              : "off",
        })),

      toggleShuffle: () => set((state) => ({ shuffle: !state.shuffle })),

      setMode: (mode) => set({ mode }),

      toggleMode: () =>
        set((state) => ({ mode: state.mode === "video" ? "audio" : "video" })),

      setExpanded: (isExpanded) => set({ isExpanded }),

      saveToLocalPlaylist: (playlistId, track) =>
        set((state) => ({
          localPlaylists: state.localPlaylists.map((pl) => {
            if (pl.id !== playlistId) return pl;
            if (pl.items.some((item) => item.id === track.id)) return pl;
            return { ...pl, items: [track, ...pl.items] };
          }),
        })),

      createLocalPlaylist: (name, initialTrack) => {
        const id = `pl-${Date.now()}`;
        set((state) => ({
          localPlaylists: [
            ...state.localPlaylists,
            { id, name, items: initialTrack ? [initialTrack] : [] },
          ],
        }));
        return id;
      },

      clearHistory: () => set({ history: [] }),
    }),
    {
      name: "musi-tube-player-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        queue: state.queue,
        currentIndex: state.currentIndex,
        volume: state.volume,
        isMuted: state.isMuted,
        repeat: state.repeat,
        shuffle: state.shuffle,
        mode: state.mode,
        history: state.history,
        localPlaylists: state.localPlaylists,
      }),
    }
  )
);
