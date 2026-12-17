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
import { motion, type PanInfo } from "framer-motion";
import {
  GripVertical,
  Infinity as InfinityIcon,
  ListMusic,
  Loader2,
  Play,
  SkipForward,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { IconButton } from "@/components/ui/icon-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlayerStore } from "@/store/usePlayerStore";
import { useHydrated } from "@/hooks/useHydrated";
import type { Track } from "@/types/youtube";
import { formatDuration, triggerHaptic } from "@/lib/utils";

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

  const handleSwipeRemove = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -90 || info.velocity.x < -500) {
      onRemove();
    }
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      drag="x"
      dragConstraints={{ left: -120, right: 0 }}
      dragElastic={0.1}
      onDragEnd={handleSwipeRemove}
      className="flex items-center gap-2 rounded-lg border border-subtle surface-6 p-1.5 transition hover:border-[#DC5F00]/40"
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="flex h-11 w-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-[#EEEEEE]/50 hover:text-[#EEEEEE] active:cursor-grabbing"
        aria-label={`Reorder ${item.title}`}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onSelect}
        className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left active:scale-[0.99]"
      >
        <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-[#EEEEEE]/10">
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

      <IconButton
        onClick={onRemove}
        aria-label={`Remove ${item.title} from queue`}
        className="text-[#EEEEEE]/50 hover:text-[#CF0A0A]"
      >
        <Trash2 className="h-4 w-4" />
      </IconButton>
    </motion.div>
  );
}

function QueueListSkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-4 w-28 bg-[#EEEEEE]/10" />
        <div className="flex items-center gap-3 rounded-lg border border-subtle surface-6 p-2.5">
          <Skeleton className="h-11 w-16 rounded-lg bg-[#EEEEEE]/10" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3 bg-[#EEEEEE]/10" />
            <Skeleton className="h-3 w-1/3 bg-[#EEEEEE]/6" />
          </div>
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-36 bg-[#EEEEEE]/10" />
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-[60px] w-full rounded-lg bg-[#EEEEEE]/10"
          />
        ))}
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-24 bg-[#EEEEEE]/10" />
        <Skeleton className="h-16 w-full rounded-lg bg-[#EEEEEE]/10" />
      </div>
    </div>
  );
}

export function QueueList() {
  const hydrated = useHydrated();
  const current = usePlayerStore((s) => s.current);
  const userQueue = usePlayerStore((s) => s.userQueue);
  const autoplayQueue = usePlayerStore((s) => s.autoplayQueue);
  const autoplay = usePlayerStore((s) => s.autoplay);
  const isFetchingAutoplay = usePlayerStore((s) => s.isFetchingAutoplay);
  const toggleAutoplay = usePlayerStore((s) => s.toggleAutoplay);
  const playFromUserQueue = usePlayerStore((s) => s.playFromUserQueue);
  const removeFromUserQueue = usePlayerStore((s) => s.removeFromUserQueue);
  const insertIntoUserQueue = usePlayerStore((s) => s.insertIntoUserQueue);
  const reorderUserQueue = usePlayerStore((s) => s.reorderUserQueue);
  const playFromAutoplayQueue = usePlayerStore((s) => s.playFromAutoplayQueue);
  const removeFromAutoplayQueue = usePlayerStore((s) => s.removeFromAutoplayQueue);
  const playNextInQueue = usePlayerStore((s) => s.playNextInQueue);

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

  const handleRemoveUserItem = (item: Track, index: number) => {
    triggerHaptic();
    removeFromUserQueue(index);
    toast("Removed from queue", {
      description: item.title,
      action: {
        label: "Undo",
        onClick: () => insertIntoUserQueue(index, item),
      },
    });
  };

  if (!hydrated) {
    return <QueueListSkeleton />;
  }

  if (!current && userQueue.length === 0 && autoplayQueue.length === 0) {
    return (
      <EmptyState
        icon={ListMusic}
        title="Nothing here yet"
        description="Pick a song to start listening and build your queue."
        actionLabel="Explore music"
        actionHref="/"
      />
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
            <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-[#EEEEEE]/10">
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

      {/* User Queue (drag-and-drop + swipe to remove) */}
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
                    onRemove={() => handleRemoveUserItem(item, idx)}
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
            onClick={() => {
              triggerHaptic();
              toggleAutoplay();
            }}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00] ${
              autoplay
                ? "border-[#CF0A0A] bg-[#CF0A0A]"
                : "border-subtle bg-[#EEEEEE]/15"
            }`}
            aria-label="Toggle Autoplay"
          >
            <span
              className={`pointer-events-none block h-5 w-5 rounded-full bg-[#EEEEEE] transition-transform ${
                autoplay ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {!autoplay ? (
          <p className="rounded-lg border border-dashed border-subtle p-4 text-xs text-[#EEEEEE]/60">
            Autoplay is off. Turn it on to keep playing similar music when your
            queue ends.
          </p>
        ) : autoplayQueue.length === 0 ? (
          <p className="rounded-lg border border-dashed border-subtle p-4 text-xs text-[#EEEEEE]/60">
            {isFetchingAutoplay
              ? "Finding similar tracks..."
              : "Recommendations will appear here as you listen."}
          </p>
        ) : (
          <div className="space-y-2">
            {autoplayQueue.map((item, idx) => (
              <div
                key={`auto-${item.id}-${idx}`}
                className="flex items-center gap-2 rounded-lg border border-subtle surface-6 p-1.5 transition hover:border-[#DC5F00]/40"
              >
                <button
                  type="button"
                  onClick={() => playFromAutoplayQueue(idx)}
                  className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 pl-2 text-left active:scale-[0.99]"
                >
                  <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-[#EEEEEE]/10">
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

                <IconButton
                  onClick={() => {
                    triggerHaptic();
                    removeFromAutoplayQueue(idx);
                    playNextInQueue(item);
                    toast.success("Playing next", { description: item.title });
                  }}
                  aria-label={`Play ${item.title} next`}
                  className="text-[#EEEEEE]/60 hover:text-[#DC5F00]"
                >
                  <SkipForward className="h-4 w-4" />
                </IconButton>

                <IconButton
                  onClick={() => {
                    triggerHaptic();
                    removeFromAutoplayQueue(idx);
                  }}
                  aria-label={`Remove ${item.title} from autoplay`}
                  className="text-[#EEEEEE]/50 hover:text-[#CF0A0A]"
                >
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
