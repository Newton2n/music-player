import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { MediaCardSkeleton } from "@/components/media-card";
import { PlaylistPageClient } from "./playlist-client";

export default function PlaylistPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-44 w-full rounded-3xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        </div>
      }
    >
      <PlaylistPageClient />
    </Suspense>
  );
}
