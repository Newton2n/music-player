"use client";

import { useSession, signIn } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  Heart,
  History,
  ListMusic,
  LogIn,
  Play,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  MediaCardSkeleton,
  PlaylistCard,
  VideoCard,
} from "@/components/media-card";
import { fetchApiJson } from "@/lib/youtube-client";
import { usePlayerStore } from "@/store/usePlayerStore";
import type { MediaItem, PlaylistSummary } from "@/types/youtube";

export default function LibraryPage() {
  const { data: session } = useSession();
  const isAuthenticated = Boolean(session?.accessToken);

  const history = usePlayerStore((s) => s.history);
  const localPlaylists = usePlayerStore((s) => s.localPlaylists);
  const clearHistory = usePlayerStore((s) => s.clearHistory);
  const playTrack = usePlayerStore((s) => s.playTrack);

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Your Library</h1>
        <p className="text-sm text-muted-foreground">
          Liked videos, YouTube playlists, saved mixes, and listening history.
        </p>
      </div>

      <Tabs defaultValue={isAuthenticated ? "liked" : "history"}>
        <TabsList>
          <TabsTrigger value="liked" className="gap-1.5">
            <Heart className="h-4 w-4" />
            Liked
          </TabsTrigger>
          <TabsTrigger value="playlists" className="gap-1.5">
            <ListMusic className="h-4 w-4" />
            Playlists
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-1.5">
            <History className="h-4 w-4" />
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="liked">
          {!isAuthenticated ? (
            <div className="rounded-3xl border border-dashed border-border p-10 text-center">
              <Heart className="mx-auto h-10 w-10 text-primary/70" />
              <h2 className="mt-3 text-lg font-semibold">
                Sign in to view Liked Videos
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Connect your Google account to sync your liked YouTube music and
                videos.
              </p>
              <Button
                onClick={() => signIn("google")}
                className="mt-4 rounded-full"
              >
                <LogIn className="h-4 w-4" />
                Sign in with Google
              </Button>
            </div>
          ) : likedQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <MediaCardSkeleton key={i} />
              ))}
            </div>
          ) : likedQuery.data?.items.length ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {likedQuery.data.items.map((item) => (
                <VideoCard
                  key={item.id}
                  item={item}
                  queueContext={likedQuery.data.items}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No liked videos found.
            </p>
          )}
        </TabsContent>

        <TabsContent value="playlists" className="space-y-8">
          {/* Local Saved Mixes */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Bookmark className="h-4 w-4 text-primary" />
              Saved Locally
            </h2>
            {localPlaylists.map((pl) => (
              <div
                key={pl.id}
                className="rounded-2xl border border-border/70 bg-card p-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">{pl.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {pl.items.length} saved tracks
                    </p>
                  </div>
                  {pl.items.length > 0 && (
                    <Button
                      size="sm"
                      className="rounded-full"
                      onClick={() => playTrack(pl.items[0], pl.items)}
                    >
                      <Play className="h-4 w-4" />
                      Play all
                    </Button>
                  )}
                </div>
                {pl.items.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {pl.items.map((item) => (
                      <VideoCard
                        key={item.id}
                        item={item}
                        queueContext={pl.items}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>

          {/* YouTube Playlists */}
          {isAuthenticated && (
            <section className="space-y-3">
              <h2 className="text-base font-semibold">YouTube Playlists</h2>
              {playlistsQuery.isLoading ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <MediaCardSkeleton key={i} />
                  ))}
                </div>
              ) : playlistsQuery.data?.items.length ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {playlistsQuery.data.items.map((pl) => (
                    <PlaylistCard key={pl.id} playlist={pl} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No YouTube playlists found.
                </p>
              )}
            </section>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {history.length} recently played tracks (stored locally)
            </p>
            {history.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearHistory}
                className="rounded-full text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
                Clear history
              </Button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              Tracks you play will appear here.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {history.map((item) => (
                <VideoCard key={item.id} item={item} queueContext={history} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
