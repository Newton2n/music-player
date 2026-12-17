"use client";

import { ListMusic, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QueueList } from "@/components/player/queue-list";
import { usePlayerStore } from "@/store/usePlayerStore";

export default function QueuePage() {
  const userQueueCount = usePlayerStore((s) => s.userQueue.length);
  const autoplayQueueCount = usePlayerStore((s) => s.autoplayQueue.length);
  const autoplay = usePlayerStore((s) => s.autoplay);
  const clearQueue = usePlayerStore((s) => s.clearQueue);

  const totalUpcoming = userQueueCount + (autoplay ? autoplayQueueCount : 0);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#CF0A0A]/15 text-[#CF0A0A]">
            <ListMusic className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#EEEEEE]">
              Playback Queue
            </h1>
            <p className="text-xs text-[#EEEEEE]/60">
              Drag user-queued tracks to reorder • {totalUpcoming} up next
            </p>
          </div>
        </div>

        {totalUpcoming > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={clearQueue}
            className="rounded-full border-subtle text-[#CF0A0A] hover:text-[#CF0A0A]"
          >
            <Trash2 className="h-4 w-4" />
            Clear queue
          </Button>
        )}
      </div>

      <QueueList />
    </div>
  );
}
