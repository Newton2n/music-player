"use client";

import { useSyncExternalStore } from "react";
import { usePlayerStore } from "@/store/usePlayerStore";

function subscribeToHydration(onStoreChange: () => void) {
  const unsubscribeStart = usePlayerStore.persist.onHydrate(onStoreChange);
  const unsubscribeFinish =
    usePlayerStore.persist.onFinishHydration(onStoreChange);

  return () => {
    unsubscribeStart();
    unsubscribeFinish();
  };
}

function getHydrationSnapshot() {
  return usePlayerStore.persist.hasHydrated();
}

function getServerHydrationSnapshot() {
  return false;
}

/**
 * Returns false during SSR and on the first client render (hydration), then
 * true once the persisted player store has finished rehydrating from
 * localStorage. Use this to render deterministic default/skeleton UI until
 * persisted state is available.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToHydration,
    getHydrationSnapshot,
    getServerHydrationSnapshot
  );
}
