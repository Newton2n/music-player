"use client";

import { useMemo, useState } from "react";
import { useSession, signIn } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  Heart,
  History,
  ListMusic,
  LogIn,
  Play,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MediaCardSkeleton,
  PlaylistCard,
  VideoCard,
} from "@/components/media-card";
import { fetchApiJson } from "@/lib/youtube-client";
import { usePlayerStore } from "@/store/usePlayerStore";
import { useHydrated } from "@/hooks/useHydrated";
import type { MediaItem, PlaylistSummary } from "@/types/youtube";

type SortMode = "recent" | "title";

export default function LibraryPage() {
  const { data: session } = useSession();
  const isAuthenticated = Boolean(session?.accessToken);
  const hydrated = useHydrated();

  const [filterText, setFilterText] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("recent");

  const history = usePlayerStore((s) => s.history);
  const localPlaylists = usePlayerStore((s) => s.localPlaylists);
  const clearHistory = usePlayerStore((s) => s.clearHistory);
  const playPlaylist = usePlayerStore((s) => s.playPlaylist);

  const likedQuery = useQuery({
    queryKey: ["youtube", "liked", "library"],
    queryFn: () =>
      fetchApiJson<{ items: MediaItem[] }>("/api/youtube/liked?maxResults=24"),
    enabled: isAuthenticated,
  });

  const playlistsQuery = useQuery({
    queryKey: ["youtube", "my-playlists", "library"],
    queryFn: () =>
      fetchApiJson<{ items: PlaylistSummary[] }>(
        "/api/youtube/my-playlists?maxResults=24"
      ),
    enabled: isAuthenticated,
  });

  const applyFilterAndSort = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return (items: MediaItem[]) => {
      const filtered = q
        ? items.filter(
            (i) =>
              i.title.toLowerCase().includes(q) ||
              (i.artist || i.channelTitle).toLowerCase().includes(q)
          )
        : items;
      if (sortMode === "title") {
        return [...filtered].sort((a, b) =>
          a.title.localeCompare(b.title, "en-US")
        );
      }
      return filtered;
    };
  }, [filterText, sortMode]);

  const likedItems = applyFilterAndSort(likedQuery.data?.items ?? []);
  const historyItems = applyFilterAndSort(history);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#EEEEEE]">
            Your Library
          </h1>
          <p className="text-sm text-[#EEEEEE]/60">
            Playlists, liked songs, and listening history.
          </p>
        </div>

        {/* Sort & Filter */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#EEEEEE]/50" />
            <Input
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter library..."
              aria-label="Filter library"
              className="h-11 rounded-full border-subtle surface-6 pl-9 pr-4 text-sm text-[#EEEEEE] placeholder:text-[#EEEEEE]/50"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setSortMode((prev) => (prev === "recent" ? "title" : "recent"))
            }
            className="h-11 rounded-full border-subtle px-4 text-xs text-[#EEEEEE]"
          >
            Sort: {sortMode === "recent" ? "Recent" : "A–Z"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="playlists">
        <TabsList className="h-11">
          <TabsTrigger value="playlists" className="min-h-[36px] gap-1.5">
            <ListMusic className="h-4 w-4" />
            Playlists
          </TabsTrigger>
          <TabsTrigger value="liked" className="min-h-[36px] gap-1.5">
            <Heart className="h-4 w-4" />
            Liked
          </TabsTrigger>
          <TabsTrigger value="history" className="min-h-[36px] gap-1.5">
            <History className="h-4 w-4" />
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="playlists" className="space-y-8 pt-2">
          {!hydrated ? (
            <section className="space-y-3" aria-hidden="true">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 bg-[#EEEEEE]/10" />
                <Skeleton className="h-5 w-32 bg-[#EEEEEE]/10" />
              </div>
              <div className="rounded-lg border border-subtle surface-6 p-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-28 bg-[#EEEEEE]/10" />
                    <Skeleton className="h-3 w-24 bg-[#EEEEEE]/6" />
                  </div>
                  <Skeleton className="h-11 w-24 rounded-full bg-[#EEEEEE]/10" />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <MediaCardSkeleton key={i} />
                  ))}
                </div>
              </div>
            </section>
          ) : (
            <>
          {/* Local Saved Mixes */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#EEEEEE]">
              <Bookmark className="h-4 w-4 text-[#CF0A0A]" />
              Saved Locally
            </h2>
            {localPlaylists.every((pl) => pl.items.length === 0) ? (
              <EmptyState
                icon={Bookmark}
                title="No saved tracks yet"
                description="Use the menu on any song to save it to your Saved Mix."
                actionLabel="Discover music"
                actionHref="/"
              />
            ) : (
              localPlaylists.map((pl) => (
                <div
                  key={pl.id}
                  className="rounded-lg border border-subtle surface-6 p-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-[#EEEEEE]">{pl.name}</h3>
                      <p className="text-xs text-[#EEEEEE]/60">
                        {pl.items.length} saved tracks
                      </p>
                    </div>
                    {pl.items.length > 0 && (
                      <Button
                        size="sm"
                        className="h-11 rounded-full bg-[#CF0A0A] px-4 text-[#EEEEEE] hover:bg-[#DC5F00]"
                        onClick={() => playPlaylist(pl.items, 0)}
                      >
                        <Play className="h-4 w-4 fill-current" />
                        Play all
                      </Button>
                    )}
                  </div>
                  {pl.items.length > 0 && (
                    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                      {applyFilterAndSort(pl.items).map((item) => (
                        <VideoCard key={item.id} item={item} />
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </section>

          {/* YouTube Playlists */}
          {isAuthenticated && (
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-[#EEEEEE]">
                YouTube Playlists
              </h2>
              {playlistsQuery.isLoading ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <MediaCardSkeleton key={i} />
                  ))}
                </div>
              ) : playlistsQuery.isError ? (
                <ErrorState
                  title="Couldn't load playlists"
                  onRetry={() => void playlistsQuery.refetch()}
                />
              ) : playlistsQuery.data?.items.length ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {playlistsQuery.data.items.map((pl) => (
                    <PlaylistCard key={pl.id} playlist={pl} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={ListMusic}
                  title="No YouTube playlists found"
                  description="Create playlists on YouTube to see them here."
                  actionLabel="Explore music"
                  actionHref="/explore"
                />
              )}
            </section>
          )}
            </>
          )}
        </TabsContent>

        <TabsContent value="liked" className="pt-2">
          {!isAuthenticated ? (
            <EmptyState
              icon={Heart}
              title="Sign in to view Liked songs"
              description="Connect your Google account to sync your liked YouTube music."
              actionLabel="Sign in with Google"
              onAction={() => signIn("google")}
            />
          ) : likedQuery.isLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <MediaCardSkeleton key={i} />
              ))}
            </div>
          ) : likedQuery.isError ? (
            <ErrorState
              title="Couldn't load liked songs"
              onRetry={() => void likedQuery.refetch()}
            />
          ) : likedItems.length ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {likedItems.map((item) => (
                <VideoCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Heart}
              title="No liked songs yet"
              description="Songs you like on YouTube will appear here."
              actionLabel="Explore music"
              actionHref="/explore"
            />
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4 pt-2">
          {!hydrated ? (
            <div className="space-y-4" aria-hidden="true">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-44 bg-[#EEEEEE]/10" />
                <Skeleton className="h-11 w-32 rounded-full bg-[#EEEEEE]/10" />
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <MediaCardSkeleton key={i} />
                ))}
              </div>
            </div>
          ) : historyItems.length === 0 ? (
            <EmptyState
              icon={History}
              title="Nothing here yet"
              description="Songs you play will appear in your history."
              actionLabel="Browse Home"
              actionHref="/"
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {historyItems.map((item) => (
                <VideoCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
