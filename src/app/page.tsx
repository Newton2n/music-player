"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession, signIn } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Flame,
  Heart,
  History,
  ListMusic,
  LogIn,
  Radio,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  MediaCardSkeleton,
  PlaylistCard,
  VideoCard,
} from "@/components/media-card";
import { fetchApiJson } from "@/lib/youtube-client";
import { usePlayerStore } from "@/store/usePlayerStore";
import type {
  MediaItem,
  PlaylistSummary,
  SubscriptionSummary,
} from "@/types/youtube";

interface SectionHeaderProps {
  title: string;
  icon: React.ReactNode;
  actionHref?: string;
  actionLabel?: string;
}

function SectionHeader({
  title,
  icon,
  actionHref,
  actionLabel,
}: SectionHeaderProps) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/15 text-primary">
          {icon}
        </span>
        <h2 className="text-lg font-bold tracking-tight text-foreground">
          {title}
        </h2>
      </div>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="text-xs font-semibold text-primary hover:underline"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export default function HomePage() {
  const { data: session } = useSession();
  const isAuthenticated = Boolean(session?.accessToken);
  const history = usePlayerStore((s) => s.history);

  const trendingQuery = useQuery({
    queryKey: ["youtube", "trending"],
    queryFn: () =>
      fetchApiJson<{ items: MediaItem[] }>("/api/youtube/trending?maxResults=12"),
  });

  const likedQuery = useQuery({
    queryKey: ["youtube", "liked"],
    queryFn: () =>
      fetchApiJson<{ items: MediaItem[] }>("/api/youtube/liked?maxResults=8"),
    enabled: isAuthenticated,
  });

  const playlistsQuery = useQuery({
    queryKey: ["youtube", "my-playlists"],
    queryFn: () =>
      fetchApiJson<{ items: PlaylistSummary[] }>(
        "/api/youtube/my-playlists?maxResults=8"
      ),
    enabled: isAuthenticated,
  });

  const subscriptionsQuery = useQuery({
    queryKey: ["youtube", "subscriptions"],
    queryFn: () =>
      fetchApiJson<{ items: SubscriptionSummary[] }>(
        "/api/youtube/subscriptions?maxResults=12"
      ),
    enabled: isAuthenticated,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-8"
    >
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card to-primary/15 p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Musi Tube PWA
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {session?.user?.name
                ? `Welcome back, ${session.user.name.split(" ")[0]}`
                : "Music & Video, Uninterrupted"}
            </h1>
            <p className="max-w-xl text-sm text-muted-foreground">
              Stream official YouTube music and videos with background playback,
              lock-screen controls, and your personal library.
            </p>
          </div>
          {!isAuthenticated && (
            <Button
              onClick={() => signIn("google")}
              size="lg"
              className="shrink-0 rounded-full font-semibold shadow-sm"
            >
              <LogIn className="h-4 w-4" />
              Connect Google
            </Button>
          )}
        </div>
      </section>

      {/* Recently Played (Local) */}
      {history.length > 0 && (
        <section aria-label="Recently Played">
          <SectionHeader
            title="Recently Played"
            icon={<History className="h-4 w-4" />}
            actionHref="/library"
            actionLabel="View all"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {history.slice(0, 4).map((item) => (
              <VideoCard key={item.id} item={item} queueContext={history} />
            ))}
          </div>
        </section>
      )}

      {/* Trending Music */}
      <section aria-label="Trending Music">
        <SectionHeader
          title="Trending Music"
          icon={<Flame className="h-4 w-4" />}
          actionHref="/search?filter=music"
          actionLabel="Explore"
        />
        {trendingQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        ) : trendingQuery.data?.items.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {trendingQuery.data.items.map((item) => (
              <VideoCard
                key={item.id}
                item={item}
                queueContext={trendingQuery.data.items}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Unable to load trending music right now. Check your API key or try
            searching.
          </div>
        )}
      </section>

      {/* Personalized Authenticated Sections */}
      {isAuthenticated && (
        <>
          <section aria-label="Liked Videos">
            <SectionHeader
              title="Liked Videos"
              icon={<Heart className="h-4 w-4" />}
              actionHref="/library"
              actionLabel="See all"
            />
            {likedQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <MediaCardSkeleton key={i} />
                ))}
              </div>
            ) : likedQuery.data?.items.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {likedQuery.data.items.slice(0, 4).map((item) => (
                  <VideoCard
                    key={item.id}
                    item={item}
                    queueContext={likedQuery.data.items}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No liked videos found yet.
              </p>
            )}
          </section>

          <section aria-label="My Playlists">
            <SectionHeader
              title="My Playlists"
              icon={<ListMusic className="h-4 w-4" />}
              actionHref="/library"
              actionLabel="Open Library"
            />
            {playlistsQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <MediaCardSkeleton key={i} />
                ))}
              </div>
            ) : playlistsQuery.data?.items.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {playlistsQuery.data.items.slice(0, 4).map((pl) => (
                  <PlaylistCard key={pl.id} playlist={pl} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No YouTube playlists found.
              </p>
            )}
          </section>

          <section aria-label="Subscriptions">
            <SectionHeader
              title="Subscriptions"
              icon={<Radio className="h-4 w-4" />}
            />
            {subscriptionsQuery.isLoading ? (
              <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-24 w-24 shrink-0 animate-pulse rounded-2xl bg-secondary"
                  />
                ))}
              </div>
            ) : subscriptionsQuery.data?.items.length ? (
              <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                {subscriptionsQuery.data.items.map((sub) => (
                  <Link
                    key={sub.id}
                    href={`/search?q=${encodeURIComponent(sub.title)}`}
                    className="flex w-28 shrink-0 flex-col items-center gap-2 rounded-2xl border border-border/60 bg-card p-3 text-center transition hover:border-primary/40"
                  >
                    <div className="relative h-14 w-14 overflow-hidden rounded-full bg-secondary">
                      <Image
                        src={sub.thumbnail}
                        alt={sub.title}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <span className="line-clamp-1 text-xs font-medium text-foreground">
                      {sub.title}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No subscriptions found.
              </p>
            )}
          </section>
        </>
      )}
    </motion.div>
  );
}
