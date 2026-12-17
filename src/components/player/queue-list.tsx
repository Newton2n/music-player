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
import { GripVertical, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlayerStore } from "@/store/usePlayerStore";
import type { MediaItem } from "@/types/youtube";
import { formatDuration } from "@/lib/utils";

interface SortableQueueRowProps {
  item: MediaItem;
  index: number;
  isCurrent: boolean;
  onSelect: () => void;
  onRemove: () => void;
}

function SortableQueueRow({
  item,
  index,
  isCurrent,
  onSelect,
  onRemove,
}: SortableQueueRowProps) {
  const sortableId = `${item.id}-${index}`;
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
      className={`flex items-center gap-2.5 rounded-2xl border p-2 transition ${
        isCurrent
          ? "border-primary/60 bg-primary/10"
          : "border-border/60 bg-card hover:bg-secondary/40"
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none rounded-lg p-1.5 text-muted-foreground hover:text-foreground active:cursor-grabbing"
        aria-label={`Reorder ${item.title}`}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-xl bg-secondary">
          <Image
            src={item.thumbnail}
            alt={item.title}
            fill
            sizes="64px"
            className="object-cover"
          />
          {isCurrent && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <Play className="h-4 w-4 fill-primary text-primary" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p
            className={`truncate text-sm font-medium ${
              isCurrent ? "text-primary" : "text-foreground"
            }`}
          >
            {item.title}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {item.channelTitle}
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
        className="h-8 w-8 shrink-0 rounded-full text-muted-foreground hover:text-destructive"
        aria-label={`Remove ${item.title} from queue`}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function QueueList() {
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const setCurrentIndex = usePlayerStore((s) => s.setCurrentIndex);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const itemIds = queue.map((item, idx) => `${item.id}-${idx}`);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = itemIds.indexOf(String(active.id));
    const newIndex = itemIds.indexOf(String(over.id));
    if (oldIndex !== -1 && newIndex !== -1) {
      reorderQueue(oldIndex, newIndex);
    }
  };

  if (queue.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        Your queue is empty. Play a song or video to get started.
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {queue.map((item, idx) => (
            <SortableQueueRow
              key={`${item.id}-${idx}`}
              item={item}
              index={idx}
              isCurrent={idx === currentIndex}
              onSelect={() => setCurrentIndex(idx)}
              onRemove={() => removeFromQueue(idx)}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
