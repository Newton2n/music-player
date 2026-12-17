"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Clock, Loader2, Search as SearchIcon, Trash2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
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
import type { MediaItem, PlaylistSummary, SearchPageResult } from "@/types/youtube";

export type SearchFilter = "music" | "long-mixes" | "playlist";

const FILTERS: Array<{ id: SearchFilter; label: string }> = [
  { id: "music", label: "Songs" },
  { id: "long-mixes", label: "Long mixes" },
  { id: "playlist", label: "Playlists" },
];

interface SearchClientProps {
  initialQuery: string;
  initialFilter: SearchFilter;
}

export function SearchClient({
  initialQuery,
  initialFilter,
}: SearchClientProps) {
  const router = useRouter();
  const hydrated = useHydrated();

  const [inputValue, setInputValue] = useState(initialQuery);
  const [debouncedInput, setDebouncedInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<SearchFilter>(initialFilter);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const recentSearches = usePlayerStore((s) => s.recentSearches);
  const addRecentSearch = usePlayerStore((s) => s.addRecentSearch);
  const removeRecentSearch = usePlayerStore((s) => s.removeRecentSearch);
  const clearRecentSearches = usePlayerStore((s) => s.clearRecentSearches);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setInputValue(initialQuery);
    setActiveQuery(initialQuery);
    setFilter(initialFilter);
  }, [initialQuery, initialFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedInput(inputValue.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [inputValue]);

  const suggestionsQuery = useQuery({
    queryKey: ["youtube", "suggestions", debouncedInput],
    queryFn: () =>
      fetchApiJson<{ suggestions: string[] }>(
        `/api/youtube/suggestions?q=${encodeURIComponent(debouncedInput)}`,
        { silentError: true }
      ),
    enabled: debouncedInput.length >= 2 && showSuggestions,
  });

  const searchQuery = useInfiniteQuery({
    queryKey: ["youtube", "search", activeQuery, filter],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({
        q: activeQuery,
        filter,
        maxResults: "20",
      });
      if (pageParam) params.set("pageToken", pageParam);
      return fetchApiJson<SearchPageResult>(
        `/api/youtube/search?${params.toString()}`
      );
    },
    initialPageParam: "",
    getNextPageParam: (lastPage) => lastPage.nextPageToken ?? undefined,
    enabled: activeQuery.trim().length > 0,
  });

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          searchQuery.hasNextPage &&
          !searchQuery.isFetchingNextPage
        ) {
          void searchQuery.fetchNextPage();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [searchQuery]);

  const submitSearch = (q: string) => {
    const trimmed = q.trim();
    setShowSuggestions(false);
    setInputValue(trimmed);
    setActiveQuery(trimmed);
    if (trimmed) {
      addRecentSearch(trimmed);
      router.replace(
        `/search?q=${encodeURIComponent(trimmed)}&filter=${filter}`
      );
    } else {
      router.replace("/search");
    }
  };

  const allItems = searchQuery.data?.pages.flatMap((p) => p.items) ?? [];
  const songs = allItems.filter((i): i is MediaItem => i.kind === "video");
  const playlists = allItems.filter(
    (i): i is PlaylistSummary => i.kind === "playlist"
  );

  return (
    <div className="space-y-6">
      <div className="relative mx-auto max-w-2xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitSearch(inputValue);
          }}
          className="relative flex items-center"
          role="search"
        >
          <SearchIcon className="pointer-events-none absolute left-4 h-4 w-4 text-[#EEEEEE]/60" />
          <Input
            ref={inputRef}
            value={inputValue}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => window.setTimeout(() => setShowSuggestions(false), 180)}
            onChange={(e) => {
              setInputValue(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder="Search songs, artists, albums..."
            aria-label="Search music"
            className="h-12 rounded-full border-subtle surface-6 pl-11 pr-12 text-base text-[#EEEEEE] placeholder:text-[#EEEEEE]/50 focus-visible:ring-[#DC5F00]"
          />
          {inputValue && (
            <button
              type="button"
              onClick={() => {
                setInputValue("");
                setActiveQuery("");
                inputRef.current?.focus();
                router.replace("/search");
              }}
              className="absolute right-1 flex h-11 w-11 items-center justify-center rounded-full text-[#EEEEEE]/60 hover:text-[#EEEEEE]"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        {/* Suggestions Dropdown */}
        {showSuggestions &&
          (suggestionsQuery.data?.suggestions?.length ?? 0) > 0 && (
            <div className="absolute left-0 right-0 top-14 z-30 overflow-hidden rounded-lg border border-subtle bg-[#0d0d0d]">
              {suggestionsQuery.data!.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => submitSearch(suggestion)}
                  className="flex min-h-[44px] w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-[#EEEEEE] hover:bg-[#EEEEEE]/10"
                >
                  <SearchIcon className="h-3.5 w-3.5 text-[#EEEEEE]/50" />
                  <span className="truncate">{suggestion}</span>
                </button>
              ))}
            </div>
          )}
      </div>

      {/* Music Filter Chips */}
      <div
        role="group"
        aria-label="Search type filters"
        className="flex flex-wrap justify-center gap-2"
      >
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setFilter(f.id);
                if (activeQuery) {
                  router.replace(
                    `/search?q=${encodeURIComponent(activeQuery)}&filter=${f.id}`
                  );
                }
              }}
              className={`min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition active:scale-[0.97] ${
                active
                  ? "border-[#DC5F00] bg-[#DC5F00] text-[#EEEEEE]"
                  : "border-subtle surface-6 text-[#EEEEEE]/70 hover:border-[#DC5F00]/60 hover:text-[#EEEEEE]"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {!activeQuery ? (
        <div className="mx-auto max-w-2xl space-y-6">
          {!hydrated ? (
            <section className="space-y-3" aria-hidden="true">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-36 bg-[#EEEEEE]/10" />
                <Skeleton className="h-11 w-24 rounded-full bg-[#EEEEEE]/10" />
              </div>
              <div className="space-y-1.5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton
                    key={i}
                    className="h-[46px] w-full rounded-lg bg-[#EEEEEE]/10"
                  />
                ))}
              </div>
            </section>
          ) : recentSearches.length > 0 ? (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#EEEEEE]/60">
                  Recent searches
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearRecentSearches}
                  className="h-11 rounded-full text-xs text-[#EEEEEE]/60 hover:text-[#EEEEEE]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear all
                </Button>
              </div>
              <div className="space-y-1.5">
                {recentSearches.map((item) => (
                  <div
                    key={item}
                    className="flex items-center justify-between rounded-lg border border-subtle surface-6 px-2"
                  >
                    <button
                      type="button"
                      onClick={() => submitSearch(item)}
                      className="flex min-h-[44px] flex-1 items-center gap-3 px-2 text-left text-sm text-[#EEEEEE]"
                    >
                      <Clock className="h-4 w-4 text-[#EEEEEE]/50" />
                      <span className="truncate">{item}</span>
                    </button>
                    <IconButton
                      onClick={() => removeRecentSearch(item)}
                      aria-label={`Remove ${item} from recent searches`}
                      className="text-[#EEEEEE]/50"
                    >
                      <X className="h-4 w-4" />
                    </IconButton>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <EmptyState
              icon={SearchIcon}
              title="Search Melody Online"
              description="Find songs, official audio, long mixes, and playlists."
            />
          )}
        </div>
      ) : searchQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      ) : searchQuery.isError ? (
        <ErrorState
          title="Couldn't load search results"
          description="Check your connection and try again."
          onRetry={() => void searchQuery.refetch()}
        />
      ) : allItems.length === 0 ? (
        <EmptyState
          icon={SearchIcon}
          title="No results found"
          description={`Nothing matched "${activeQuery}". Try another artist or song title.`}
          actionLabel="Clear search"
          onAction={() => submitSearch("")}
        />
      ) : (
        <div className="space-y-8">
          {songs.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold tracking-tight text-[#EEEEEE]">
                Songs
              </h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {songs.map((item, idx) => (
                  <VideoCard
                    key={`${item.id}-${idx}`}
                    item={item}
                    priority={idx < 4}
                  />
                ))}
              </div>
            </section>
          )}

          {playlists.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold tracking-tight text-[#EEEEEE]">
                Playlists
              </h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {playlists.map((pl, idx) => (
                  <PlaylistCard key={`${pl.id}-${idx}`} playlist={pl} />
                ))}
              </div>
            </section>
          )}

          <div ref={loadMoreRef} className="flex justify-center py-6">
            {searchQuery.isFetchingNextPage && (
              <div className="flex items-center gap-2 text-sm text-[#EEEEEE]/60">
                <Loader2 className="h-4 w-4 animate-spin text-[#CF0A0A]" />
                Loading more...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


