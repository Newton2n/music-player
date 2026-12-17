"use client";

import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import type { Track, UpNextResponse } from "@/types/youtube";

export type RepeatMode = "off" | "all" | "one";
export type PlaybackMode = "video" | "audio";

export interface LocalPlaylist {
  id: string;
  name: string;
  items: Track[];
}

const MAX_HISTORY = 100;
const MAX_PLAYED_IDS = 100;
const MAX_RECENT_SEARCHES = 10;
const AUTOPLAY_LOW_WATERMARK = 3;

export const STORAGE_KEY = "melody-online-player-v1";
const LEGACY_STORAGE_KEYS = ["musi-tube-player-v2", "musi-tube-player-v1"];

export function migrateLegacyStorage() {
  if (typeof window === "undefined") return;
  try {
    if (!localStorage.getItem(STORAGE_KEY)) {
      for (const oldKey of LEGACY_STORAGE_KEYS) {
        const legacyValue = localStorage.getItem(oldKey);
        if (legacyValue) {
          localStorage.setItem(STORAGE_KEY, legacyValue);
          break;
        }
      }
    }
    for (const oldKey of LEGACY_STORAGE_KEYS) {
      localStorage.removeItem(oldKey);
    }
    if ("indexedDB" in window && typeof indexedDB.databases === "function") {
      void indexedDB.databases().then((dbs) => {
        for (const db of dbs) {
          if (db.name && /musi[-_]?tube/i.test(db.name)) {
            indexedDB.deleteDatabase(db.name);
          }
        }
      });
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

function pushHistory(history: Track[], track: Track): Track[] {
  const filtered = history.filter((item) => item.id !== track.id);
  return [track, ...filtered].slice(0, MAX_HISTORY);
}

function pushPlayedId(playedIds: string[], id: string): string[] {
  const filtered = playedIds.filter((existing) => existing !== id);
  return [...filtered, id].slice(-MAX_PLAYED_IDS);
}

interface PlayerState {
  current: Track | null;
  history: Track[];
  userQueue: Track[];
  autoplayQueue: Track[];
  playedIds: string[];
  likedIds: string[];
  recentSearches: string[];
  autoplay: boolean;
  isFetchingAutoplay: boolean;
  hasPlayedOnce: boolean;

  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  repeat: RepeatMode;
  shuffle: boolean;
  mode: PlaybackMode;
  defaultAudioOnly: boolean;
  isExpanded: boolean;
  localPlaylists: LocalPlaylist[];

  playTrack: (track: Track) => void;
  playPlaylist: (tracks: Track[], startIndex?: number) => void;
  addToQueue: (track: Track) => void;
  playNextInQueue: (track: Track) => void;
  removeFromUserQueue: (index: number) => void;
  insertIntoUserQueue: (index: number, track: Track) => void;
  reorderUserQueue: (fromIndex: number, toIndex: number) => void;
  playFromUserQueue: (index: number) => void;
  playFromAutoplayQueue: (index: number) => void;
  removeFromAutoplayQueue: (index: number) => void;
  clearQueue: () => void;
  nextTrack: () => Track | null;
  prevTrack: () => Track | null;
  prefetchAutoplay: (seedVideoId?: string) => Promise<void>;
  setAutoplay: (enabled: boolean) => void;
  toggleAutoplay: () => void;
  toggleLike: (track: Track) => boolean;
  addRecentSearch: (query: string) => void;
  removeRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;

  setIsPlaying: (playing: boolean) => void;
  setIsBuffering: (buffering: boolean) => void;
  setProgress: (currentTime: number, duration?: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  cycleRepeat: () => void;
  toggleShuffle: () => void;
  setMode: (mode: PlaybackMode) => void;
  toggleMode: () => void;
  setDefaultAudioOnly: (enabled: boolean) => void;
  setExpanded: (expanded: boolean) => void;
  saveToLocalPlaylist: (playlistId: string, track: Track) => boolean;
  removeFromLocalPlaylist: (playlistId: string, trackId: string) => void;
  createLocalPlaylist: (name: string, initialTrack?: Track) => string;
  clearHistory: () => void;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      current: null,
      history: [],
      userQueue: [],
      autoplayQueue: [],
      playedIds: [],
      likedIds: [],
      recentSearches: [],
      autoplay: true,
      isFetchingAutoplay: false,
      hasPlayedOnce: false,

      isPlaying: false,
      isBuffering: false,
      currentTime: 0,
      duration: 0,
      volume: 85,
      isMuted: false,
      repeat: "off",
      shuffle: false,
      mode: "audio",
      defaultAudioOnly: true,
      isExpanded: false,
      localPlaylists: [{ id: "favorites", name: "Saved Mix", items: [] }],

      playTrack: (track) => {
        const state = get();
        const nextHistory =
          state.current && state.current.id !== track.id
            ? pushHistory(state.history, state.current)
            : state.history;
        const nextPlayedIds = pushPlayedId(state.playedIds, track.id);

        set({
          current: track,
          history: nextHistory,
          autoplayQueue: [],
          playedIds: nextPlayedIds,
          hasPlayedOnce: true,
          isPlaying: true,
          isBuffering: true,
          currentTime: 0,
          duration: track.durationSeconds ?? 0,
          mode: state.defaultAudioOnly ? "audio" : state.mode,
        });

        if (state.autoplay) {
          void get().prefetchAutoplay(track.id);
        }
      },

      playPlaylist: (tracks, startIndex = 0) => {
        if (tracks.length === 0) return;
        const clampedIndex = Math.max(0, Math.min(startIndex, tracks.length - 1));
        const selected = tracks[clampedIndex];
        const remaining = tracks.slice(clampedIndex + 1);
        const state = get();

        const nextHistory =
          state.current && state.current.id !== selected.id
            ? pushHistory(state.history, state.current)
            : state.history;
        const nextPlayedIds = pushPlayedId(state.playedIds, selected.id);

        set({
          current: selected,
          history: nextHistory,
          userQueue: remaining,
          autoplayQueue: [],
          playedIds: nextPlayedIds,
          hasPlayedOnce: true,
          isPlaying: true,
          isBuffering: true,
          currentTime: 0,
          duration: selected.durationSeconds ?? 0,
        });

        if (state.autoplay) {
          const seedId = remaining[remaining.length - 1]?.id ?? selected.id;
          void get().prefetchAutoplay(seedId);
        }
      },

      addToQueue: (track) => {
        const state = get();
        if (!state.current) {
          get().playTrack(track);
          return;
        }
        set({ userQueue: [...state.userQueue, track] });
      },

      playNextInQueue: (track) => {
        const state = get();
        if (!state.current) {
          get().playTrack(track);
          return;
        }
        set({ userQueue: [track, ...state.userQueue] });
      },

      removeFromUserQueue: (index) => {
        const state = get();
        if (index < 0 || index >= state.userQueue.length) return;
        set({
          userQueue: state.userQueue.filter((_, i) => i !== index),
        });
      },

      insertIntoUserQueue: (index, track) => {
        const state = get();
        const next = [...state.userQueue];
        const clamped = Math.max(0, Math.min(index, next.length));
        next.splice(clamped, 0, track);
        set({ userQueue: next });
      },

      reorderUserQueue: (fromIndex, toIndex) => {
        const state = get();
        if (
          fromIndex === toIndex ||
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= state.userQueue.length ||
          toIndex >= state.userQueue.length
        ) {
          return;
        }
        const nextUserQueue = [...state.userQueue];
        const [moved] = nextUserQueue.splice(fromIndex, 1);
        nextUserQueue.splice(toIndex, 0, moved);
        set({ userQueue: nextUserQueue });
      },

      playFromUserQueue: (index) => {
        const state = get();
        if (index < 0 || index >= state.userQueue.length) return;
        const selected = state.userQueue[index];
        const nextUserQueue = state.userQueue.filter((_, i) => i !== index);
        const nextHistory = state.current
          ? pushHistory(state.history, state.current)
          : state.history;

        set({
          current: selected,
          history: nextHistory,
          userQueue: nextUserQueue,
          playedIds: pushPlayedId(state.playedIds, selected.id),
          hasPlayedOnce: true,
          isPlaying: true,
          isBuffering: true,
          currentTime: 0,
          duration: selected.durationSeconds ?? 0,
        });

        if (state.autoplay && state.autoplayQueue.length < AUTOPLAY_LOW_WATERMARK) {
          void get().prefetchAutoplay(selected.id);
        }
      },

      playFromAutoplayQueue: (index) => {
        const state = get();
        if (index < 0 || index >= state.autoplayQueue.length) return;
        const selected = state.autoplayQueue[index];
        const nextAutoplay = state.autoplayQueue.slice(index + 1);
        const nextHistory = state.current
          ? pushHistory(state.history, state.current)
          : state.history;

        set({
          current: selected,
          history: nextHistory,
          autoplayQueue: nextAutoplay,
          playedIds: pushPlayedId(state.playedIds, selected.id),
          hasPlayedOnce: true,
          isPlaying: true,
          isBuffering: true,
          currentTime: 0,
          duration: selected.durationSeconds ?? 0,
        });

        if (state.autoplay && nextAutoplay.length < AUTOPLAY_LOW_WATERMARK) {
          void get().prefetchAutoplay(selected.id);
        }
      },

      removeFromAutoplayQueue: (index) => {
        const state = get();
        if (index < 0 || index >= state.autoplayQueue.length) return;
        set({
          autoplayQueue: state.autoplayQueue.filter((_, i) => i !== index),
        });
      },

      clearQueue: () => {
        set({
          userQueue: [],
          autoplayQueue: [],
        });
      },

      nextTrack: () => {
        const state = get();
        if (!state.current) return null;

        if (state.userQueue.length > 0) {
          const [nextItem, ...restUser] = state.userQueue;
          const nextHistory = pushHistory(state.history, state.current);
          set({
            current: nextItem,
            history: nextHistory,
            userQueue: restUser,
            playedIds: pushPlayedId(state.playedIds, nextItem.id),
            isPlaying: true,
            isBuffering: true,
            currentTime: 0,
            duration: nextItem.durationSeconds ?? 0,
          });

          if (
            state.autoplay &&
            state.autoplayQueue.length < AUTOPLAY_LOW_WATERMARK
          ) {
            void get().prefetchAutoplay(nextItem.id);
          }
          return nextItem;
        }

        if (state.autoplay && state.autoplayQueue.length > 0) {
          let pickIndex = 0;
          if (state.shuffle && state.autoplayQueue.length > 1) {
            pickIndex = Math.floor(Math.random() * state.autoplayQueue.length);
          }
          const nextItem = state.autoplayQueue[pickIndex];
          const restAutoplay = state.autoplayQueue.filter(
            (_, idx) => idx !== pickIndex
          );
          const nextHistory = pushHistory(state.history, state.current);

          set({
            current: nextItem,
            history: nextHistory,
            autoplayQueue: restAutoplay,
            playedIds: pushPlayedId(state.playedIds, nextItem.id),
            isPlaying: true,
            isBuffering: true,
            currentTime: 0,
            duration: nextItem.durationSeconds ?? 0,
          });

          if (restAutoplay.length < AUTOPLAY_LOW_WATERMARK) {
            void get().prefetchAutoplay(nextItem.id);
          }
          return nextItem;
        }

        if (state.repeat === "all") {
          set({ isPlaying: true, currentTime: 0 });
          return state.current;
        }

        set({ isPlaying: false, isBuffering: false });
        return null;
      },

      prevTrack: () => {
        const state = get();
        if (!state.current) return null;

        if (state.history.length === 0) {
          set({ currentTime: 0, isPlaying: true });
          return state.current;
        }

        const [previous, ...restHistory] = state.history;
        const nextUserQueue =
          previous.id !== state.current.id
            ? [state.current, ...state.userQueue]
            : state.userQueue;

        set({
          current: previous,
          history: restHistory,
          userQueue: nextUserQueue,
          isPlaying: true,
          isBuffering: true,
          currentTime: 0,
          duration: previous.durationSeconds ?? 0,
        });

        return previous;
      },

      prefetchAutoplay: async (seedVideoId) => {
        const state = get();
        const seed = seedVideoId ?? state.current?.id;
        if (!seed || !state.autoplay || state.isFetchingAutoplay) return;

        set({ isFetchingAutoplay: true });

        try {
          const excludeSet = new Set<string>([
            seed,
            ...state.playedIds,
            ...(state.current ? [state.current.id] : []),
            ...state.userQueue.map((t) => t.id),
            ...state.autoplayQueue.map((t) => t.id),
          ]);

          const params = new URLSearchParams({
            videoId: seed,
            exclude: Array.from(excludeSet).slice(-100).join(","),
          });

          const res = await fetch(`/api/next?${params.toString()}`);
          if (!res.ok) return;

          const data = (await res.json()) as UpNextResponse;
          const incoming = Array.isArray(data.items) ? data.items : [];
          if (incoming.length === 0) return;

          set((latest) => {
            const latestBlocked = new Set<string>([
              ...latest.playedIds,
              ...(latest.current ? [latest.current.id] : []),
              ...latest.userQueue.map((t) => t.id),
              ...latest.autoplayQueue.map((t) => t.id),
            ]);

            const fresh = incoming.filter((t) => !latestBlocked.has(t.id));
            if (fresh.length === 0) return latest;

            return {
              autoplayQueue: [...latest.autoplayQueue, ...fresh],
            };
          });
        } catch (err) {
          console.error("[playerStore] Failed to prefetch autoplay:", err);
        } finally {
          set({ isFetchingAutoplay: false });
        }
      },

      setAutoplay: (autoplay) => {
        set({ autoplay });
        if (autoplay) {
          const state = get();
          if (
            state.current &&
            state.autoplayQueue.length < AUTOPLAY_LOW_WATERMARK
          ) {
            void state.prefetchAutoplay(state.current.id);
          }
        }
      },

      toggleAutoplay: () => {
        const next = !get().autoplay;
        get().setAutoplay(next);
      },

      toggleLike: (track) => {
        const state = get();
        const isLiked = state.likedIds.includes(track.id);
        const nextLikedIds = isLiked
          ? state.likedIds.filter((id) => id !== track.id)
          : [track.id, ...state.likedIds];
        set({ likedIds: nextLikedIds });
        return !isLiked;
      },

      addRecentSearch: (query) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        set((state) => ({
          recentSearches: [
            trimmed,
            ...state.recentSearches.filter(
              (q) => q.toLowerCase() !== trimmed.toLowerCase()
            ),
          ].slice(0, MAX_RECENT_SEARCHES),
        }));
      },

      removeRecentSearch: (query) =>
        set((state) => ({
          recentSearches: state.recentSearches.filter((q) => q !== query),
        })),

      clearRecentSearches: () => set({ recentSearches: [] }),

      setIsPlaying: (isPlaying) => set({ isPlaying }),
      setIsBuffering: (isBuffering) => set({ isBuffering }),

      setProgress: (currentTime, duration) =>
        set((state) => ({
          currentTime,
          duration: duration !== undefined ? duration : state.duration,
        })),

      setVolume: (volume) =>
        set({
          volume: Math.max(0, Math.min(100, volume)),
          isMuted: volume === 0,
        }),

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

      setDefaultAudioOnly: (defaultAudioOnly) =>
        set({
          defaultAudioOnly,
          mode: defaultAudioOnly ? "audio" : get().mode,
        }),

      setExpanded: (isExpanded) => set({ isExpanded }),

      saveToLocalPlaylist: (playlistId, track) => {
        const state = get();
        const target = state.localPlaylists.find((pl) => pl.id === playlistId);
        if (!target || target.items.some((item) => item.id === track.id)) {
          return false;
        }
        set({
          localPlaylists: state.localPlaylists.map((pl) =>
            pl.id === playlistId ? { ...pl, items: [track, ...pl.items] } : pl
          ),
        });
        return true;
      },

      removeFromLocalPlaylist: (playlistId, trackId) =>
        set((state) => ({
          localPlaylists: state.localPlaylists.map((pl) =>
            pl.id === playlistId
              ? { ...pl, items: pl.items.filter((i) => i.id !== trackId) }
              : pl
          ),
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

      clearHistory: () => set({ history: [], playedIds: [] }),
    }),
    {
      name: STORAGE_KEY,
      // Always provide a storage implementation so the persist API exists on
      // the server, but never touch localStorage until rehydration is
      // explicitly triggered from a client effect.
      storage: createJSONStorage(() =>
        typeof window !== "undefined" ? window.localStorage : noopStorage
      ),
      skipHydration: true,
      partialize: (state) => ({
        current: state.current,
        userQueue: state.userQueue,
        autoplayQueue: state.autoplayQueue,
        playedIds: state.playedIds,
        likedIds: state.likedIds,
        recentSearches: state.recentSearches,
        autoplay: state.autoplay,
        hasPlayedOnce: state.hasPlayedOnce,
        volume: state.volume,
        isMuted: state.isMuted,
        repeat: state.repeat,
        shuffle: state.shuffle,
        mode: state.mode,
        defaultAudioOnly: state.defaultAudioOnly,
        history: state.history,
        localPlaylists: state.localPlaylists,
      }),
    }
  )
);

/**
 * Rehydrates the persisted player store on the client. Called exactly once from
 * a client effect (see StoreHydrator) after the initial hydration render so the
 * server HTML and the first client render both use the store defaults.
 */
export async function rehydratePlayerStore(): Promise<void> {
  migrateLegacyStorage();
  await usePlayerStore.persist.rehydrate();
}
