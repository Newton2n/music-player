"use client";

import { cn } from "@/lib/utils";

export const MOODS = [
  { id: "energize", label: "Energize", query: "energetic upbeat hits" },
  { id: "relax", label: "Relax", query: "chill acoustic relax" },
  { id: "workout", label: "Workout", query: "workout gym motivation" },
  { id: "focus", label: "Focus", query: "lofi ambient focus instrumental" },
  { id: "commute", label: "Commute", query: "indie pop drive" },
  { id: "party", label: "Party", query: "dance party club hits" },
  { id: "sad", label: "Sad", query: "sad emotional ballads" },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];

interface MoodChipsProps {
  selectedMood: MoodId | null;
  onSelectMood: (mood: MoodId | null) => void;
}

export function MoodChips({ selectedMood, onSelectMood }: MoodChipsProps) {
  return (
    <div
      role="group"
      aria-label="Mood filters"
      className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
    >
      {MOODS.map((mood) => {
        const active = selectedMood === mood.id;
        return (
          <button
            key={mood.id}
            type="button"
            onClick={() => onSelectMood(active ? null : mood.id)}
            className={cn(
              "shrink-0 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "border-[#DC5F00] bg-[#DC5F00] text-[#EEEEEE]"
                : "border-subtle surface-6 text-[#EEEEEE]/80 hover:border-[#DC5F00]/60 hover:text-[#EEEEEE]"
            )}
          >
            {mood.label}
          </button>
        );
      })}
    </div>
  );
}
