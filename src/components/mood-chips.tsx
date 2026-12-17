"use client";

import { cn } from "@/lib/utils";
import type { FeedChip } from "@/types/youtube";

interface MoodChipsProps {
  chips: FeedChip[];
  selectedChip: string | null;
  onSelectChip: (chip: string | null) => void;
}

export function MoodChips({
  chips,
  selectedChip,
  onSelectChip,
}: MoodChipsProps) {
  if (chips.length === 0) return null;

  return (
    <div
      role="group"
      aria-label="Mood filters"
      className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
    >
      {chips.map((chip) => {
        const active = selectedChip === chip.label || chip.isSelected;
        return (
          <button
            key={chip.label}
            type="button"
            onClick={() =>
              onSelectChip(selectedChip === chip.label ? null : chip.label)
            }
            className={cn(
              "shrink-0 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "border-[#DC5F00] bg-[#DC5F00] text-[#EEEEEE]"
                : "border-subtle surface-6 text-[#EEEEEE]/80 hover:border-[#DC5F00]/60 hover:text-[#EEEEEE]"
            )}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}
