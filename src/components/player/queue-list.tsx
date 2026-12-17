"use client";

import Image from "next/image";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Infinity as InfinityIcon, Loader2, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlayerStore } from "@/store/usePlayerStore";
import type { Track } from "@/types/youtube";
import { formatDuration } from "@/lib/utils";

interface SortableUserQueueRowProps {
  item: Track;
  index: number;
  onSelect: () => void;
  onRemove: () => void;
}

function SortableUserQueueRow({
  item,
  index,
  onSelect,
  onRemove,
}: SortableUserQueueRowProps) {
  const sortableId = `user-${item.id}-${index}`;
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sortableId });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2.5 rounded-lg border border-subtle surface-6 p-2 transition hover:border-[#DC5F00]/40"
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none rounded-lg p-1.5 text-[#EEEEEE]/50 hover:text-[#EEEEEE] active:cursor-grabbing"
        aria-label={`Reorder ${item.title}`}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-md bg-[#EEEEEE]/10">
          <Image
            src={item.thumbnail}
            alt={item.title}
            fill
            sizes="64px"
            className="object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-[#EEEEEE]">
            {item.title}
          </p>
          <p className="truncate text-xs text-[#EEEEEE]/60">
            {item.artist || item.channelTitle}
            {item.durationSeconds
              ? ` • ${formatDuration(item.durationSeconds)}`
              : ""}
          </p>
        </div>
      </button>

      <Button
        variant="ghost"
        size="icon"
        onClick={onRemove}
        className="h-8 w-8 shrink-0 rounded-full text-[#EEEEEE]/50 hover:text-[#CF0A0A]"
        aria-label={`Remove ${item.title} from queue`}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function QueueList() {
  const current = usePlayerStore((s) => s.current);
  const userQueue = usePlayerStore((s) => s.userQueue);
  const autoplayQueue = usePlayerStore((s) => s.autoplayQueue);
  const autoplay = usePlayerStore((s) => s.autoplay);
  const isFetchingAutoplay = usePlayerStore((s) => s.isFetchingAutoplay);
  const toggleAutoplay = usePlayerStore((s) => s.toggleAutoplay);
  const playFromUserQueue = usePlayerStore((s) => s.playFromUserQueue);
  const removeFromUserQueue = usePlayerStore((s) => s.removeFromUserQueue);
  const reorderUserQueue = usePlayerStore((s) => s.reorderUserQueue);
  const playFromAutoplayQueue = usePlayerStore((s) => s.playFromAutoplayQueue);
  const removeFromAutoplayQueue = usePlayerStore((s) => s.removeFromAutoplayQueue);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const userItemIds = userQueue.map((item, idx) => `user-${item.id}-${idx}`);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = userItemIds.indexOf(String(active.id));
    const newIndex = userItemIds.indexOf(String(over.id));
    if (oldIndex !== -1 && newIndex !== -1) {
      reorderUserQueue(oldIndex, newIndex);
    }
  };

  if (!current && userQueue.length === 0 && autoplayQueue.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-subtle p-8 text-center text-sm text-[#EEEEEE]/60">
        Nothing playing right now. Pick a song to start your radio.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Now Playing */}
      {current && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#EEEEEE]/60">
            Now Playing
          </p>
          <div className="flex items-center gap-3 rounded-lg border border-[#CF0A0A]/60 bg-[#CF0A0A]/10 p-2.5">
            <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-md bg-[#EEEEEE]/10">
              <Image
                src={current.thumbnail}
                alt={current.title}
                fill
                sizes="64px"
                className="object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <Play className="h-4 w-4 fill-[#CF0A0A] text-[#CF0A0A]" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#EEEEEE]">
                {current.title}
              </p>
              <p className="truncate text-xs text-[#EEEEEE]/60">
                {current.artist || current.channelTitle}
                {current.durationSeconds
                  ? ` • ${formatDuration(current.durationSeconds)}`
                  : ""}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* User Queue (drag-and-drop) */}
      {userQueue.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#EEEEEE]/60">
            Next in Queue ({userQueue.length})
          </p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={userItemIds}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2">
                {userQueue.map((item, idx) => (
                  <SortableUserQueueRow
                    key={`user-${item.id}-${idx}`}
                    item={item}
                    index={idx}
                    onSelect={() => playFromUserQueue(idx)}
                    onRemove={() => removeFromUserQueue(idx)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Autoplay Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <InfinityIcon className="h-4 w-4 text-[#DC5F00]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#EEEEEE]/70">
              Autoplay
            </span>
            {isFetchingAutoplay && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#EEEEEE]/50" />
            )}
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={autoplay}
            onClick={toggleAutoplay}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              autoplay
                ? "border-[#CF0A0A] bg-[#CF0A0A]"
                : "border-subtle bg-[#EEEEEE]/15"
            }`}
            aria-label="Toggle Autoplay"
          >
            <span
              className={`pointer-events-none block h-4 w-4 rounded-full bg-[#EEEEEE] transition-transform ${
                autoplay ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {!autoplay ? (
          <p className="rounded-lg border border-dashed border-subtle p-4 text-xs text-[#EEEEEE]/50">
            Autoplay is off. Turn it on to keep playing similar music when your
            queue ends.
          </p>
        ) : autoplayQueue.length === 0 ? (
          <p className="rounded-lg border border-dashed border-subtle p-4 text-xs text-[#EEEEEE]/50">
            {isFetchingAutoplay
              ? "Finding similar tracks..."
              : "Recommendations will appear here as you listen."}
          </p>
        ) : (
          <div className="space-y-2">
            {autoplayQueue.map((item, idx) => (
              <div
                key={`auto-${item.id}-${idx}`}
                className="flex items-center gap-2.5 rounded-lg border border-subtle surface-6 p-2 transition hover:border-[#DC5F00]/40"
              >
                <button
                  type="button"
                  onClick={() => playFromAutoplayQueue(idx)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-md bg-[#EEEEEE]/10">
                    <Image
                      src={item.thumbnail}
                      alt={item.title}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#EEEEEE]">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-[#EEEEEE]/60">
                      {item.artist || item.channelTitle}
                      {item.durationSeconds
                        ? ` • ${formatDuration(item.durationSeconds)}`
                        : ""}
                    </p>
                  </div>
                </button>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFromAutoplayQueue(idx)}
                  className="h-8 w-8 shrink-0 rounded-full text-[#EEEEEE]/50 hover:text-[#CF0A0A]"
                  aria-label={`Remove ${item.title} from autoplay`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
