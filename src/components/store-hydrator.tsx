"use client";

import { useEffect } from "react";
import { rehydratePlayerStore } from "@/store/usePlayerStore";

/**
 * Single client entry point that rehydrates the persisted Zustand player store
 * after hydration. Zustand is configured with skipHydration: true so server
 * HTML and the first client render both use the store defaults.
 */
export function StoreHydrator() {
  useEffect(() => {
    void rehydratePlayerStore();
  }, []);

  return null;
}
