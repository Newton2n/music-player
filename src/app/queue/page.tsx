"use client";

import { ListMusic, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QueueList } from "@/components/player/queue-list";
import { usePlayerStore } from "@/store/usePlayerStore";

export default function QueuePage() {
  const queue = usePlayerStore((s) => s.queue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <ListMusic className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Playback Queue</h1>
            <p className="text-xs text-muted-foreground">
              Drag tracks to reorder • {queue.length} in queue
            </p>
          </div>
        </div>

        {queue.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={clearQueue}
            className="rounded-full text-destructive hover:text-destructive"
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
