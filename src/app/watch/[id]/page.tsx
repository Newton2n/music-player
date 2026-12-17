import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { WatchPageClient } from "./watch-client";

export default function WatchPage() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="aspect-video w-full rounded-xl bg-[#EEEEEE]/10" />
            <Skeleton className="h-24 w-full rounded-xl bg-[#EEEEEE]/10" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg bg-[#EEEEEE]/10" />
            ))}
          </div>
        </div>
      }
    >
      <WatchPageClient />
    </Suspense>
  );
}
