"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Loader2, Search as SearchIcon, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  MediaCardSkeleton,
  PlaylistCard,
  VideoCard,
} from "@/components/media-card";
import { fetchApiJson } from "@/lib/youtube-client";
import type { MediaItem, SearchPageResult } from "@/types/youtube";

type SearchFilter = "music" | "video" | "playlist";

const FILTERS: Array<{ id: SearchFilter; label: string }> = [
  { id: "music", label: "Music" },
  { id: "video", label: "Videos" },
  { id: "playlist", label: "Playlists" },
];

function SearchPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const initialFilter = (searchParams.get("filter") as SearchFilter) || "music";

  const [inputValue, setInputValue] = useState(initialQuery);
  const [debouncedInput, setDebouncedInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<SearchFilter>(initialFilter);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const q = searchParams.get("q") ?? "";
    setInputValue(q);
    setActiveQuery(q);
  }, [searchParams]);

  // Debounce input for suggestions & live search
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

  // Infinite scroll observer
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
          searchQuery.fetchNextPage();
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
      router.replace(
        `/search?q=${encodeURIComponent(trimmed)}&filter=${filter}`
      );
    }
  };

  const allItems = searchQuery.data?.pages.flatMap((p) => p.items) ?? [];
  const videoQueueContext = allItems.filter(
    (item): item is MediaItem => item.kind === "video"
  );

  return (
    <div className="space-y-6">
      {/* Search Bar with Suggestions */}
      <div className="relative mx-auto max-w-2xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitSearch(inputValue);
          }}
          className="relative flex items-center"
        >
          <SearchIcon className="pointer-events-none absolute left-4 h-4 w-4 text-muted-foreground" />
          <Input
            value={inputValue}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => {
              window.setTimeout(() => setShowSuggestions(false), 180);
            }}
            onChange={(e) => {
              setInputValue(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder="Search songs, artists, videos, playlists..."
            aria-label="Search YouTube"
            className="h-12 rounded-2xl pl-11 pr-20 text-base shadow-sm"
          />
          {inputValue && (
            <button
              type="button"
              onClick={() => {
                setInputValue("");
                setActiveQuery("");
              }}
              className="absolute right-12 rounded-full p-1 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <Button
            type="submit"
            size="sm"
            className="absolute right-2 rounded-xl"
          >
            Go
          </Button>
        </form>

        {/* Suggestions Dropdown */}
        {showSuggestions &&
          suggestionsQuery.data?.suggestions &&
          suggestionsQuery.data.suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-14 z-30 overflow-hidden rounded-2xl border border-border bg-popover p-1.5 shadow-xl">
              {suggestionsQuery.data.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    submitSearch(suggestion);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-secondary"
                >
                  <SearchIcon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="truncate">{suggestion}</span>
                </button>
              ))}
            </div>
          )}
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.id}
            variant={filter === f.id ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f.id)}
            className="rounded-full px-4"
          >
            {f.label}
          </Button>
        ))}
      </div>

      {/* Results */}
      {!activeQuery ? (
        <div className="rounded-3xl border border-dashed border-border p-12 text-center">
          <SearchIcon className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <h2 className="mt-3 text-lg font-semibold">Search Musi Tube</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Find any song, music video, live performance, or playlist on YouTube.
          </p>
        </div>
      ) : searchQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      ) : allItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No results found for &ldquo;{activeQuery}&rdquo;.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {allItems.map((item, idx) =>
              item.kind === "playlist" ? (
                <PlaylistCard key={`${item.id}-${idx}`} playlist={item} />
              ) : (
                <VideoCard
                  key={`${item.id}-${idx}`}
                  item={item}
                  queueContext={videoQueueContext}
                />
              )
            )}
          </div>

          <div ref={loadMoreRef} className="flex justify-center py-6">
            {searchQuery.isFetchingNextPage && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Loading more...
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
