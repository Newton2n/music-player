import { NextRequest, NextResponse } from "next/server";
import type { Innertube } from "youtubei.js";
import { auth } from "@/auth";
import {
  createInnertubeClient,
  getInnertubeUserCacheKey,
} from "@/lib/innertube/client";
import { normalizeHomeFeed } from "@/lib/innertube/normalize";
import {
  fetchYouTubeApi,
  filterAndRankMusicTracks,
  mapVideoResource,
  type YtVideoResource,
} from "@/lib/youtube-server";
import type { HomeFeedResponse, Track } from "@/types/youtube";

type HomeFeed = Awaited<ReturnType<Innertube["music"]["getHomeFeed"]>>;

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes per user

interface CachedHomeEntry {
  expiresAt: number;
  response: HomeFeedResponse;
  rawFeed?: HomeFeed;
}

// Per-user in-memory cache; never shared across different users
const userHomeCache = new Map<string, CachedHomeEntry>();

function pruneExpiredCache() {
  const now = Date.now();
  for (const [key, entry] of userHomeCache.entries()) {
    if (entry.expiresAt <= now) {
      userHomeCache.delete(key);
    }
  }
}

function detectRegionCode(req: NextRequest): string {
  const param = req.nextUrl.searchParams.get("region")?.trim().toUpperCase();
  if (param && /^[A-Z]{2}$/.test(param)) return param;

  const acceptLang = req.headers.get("accept-language") ?? "";
  const match = acceptLang.match(/[a-z]{2}-([A-Z]{2})/);
  if (match?.[1]) return match[1];

  return "US";
}

async function fetchOfficialTrendingFallback(
  regionCode: string
): Promise<Track[]> {
  try {
    const data = await fetchYouTubeApi<{ items?: YtVideoResource[] }>(
      "videos",
      {
        part: "snippet,contentDetails,statistics",
        chart: "mostPopular",
        videoCategoryId: "10",
        regionCode,
        maxResults: "24",
      },
      { revalidate: 1800 }
    );
    return filterAndRankMusicTracks((data.items ?? []).map(mapVideoResource));
  } catch (err) {
    console.error("[api/home] Official trending fallback failed:", err);
    return [];
  }
}

export async function GET(req: NextRequest) {
  const regionCode = detectRegionCode(req);
  const chip = req.nextUrl.searchParams.get("chip")?.trim() || "";
  const continuationIndex = Math.max(
    0,
    Number.parseInt(req.nextUrl.searchParams.get("continuation") ?? "0", 10) || 0
  );
  const refresh = req.nextUrl.searchParams.get("refresh") === "1";

  const session = await auth();
  const userCacheKey = await getInnertubeUserCacheKey(session?.user?.id);
  const cacheKey = `${userCacheKey}:${chip || "default"}:${continuationIndex}`;

  pruneExpiredCache();

  if (!refresh) {
    const cached = userHomeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(cached.response, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }
  } else if (continuationIndex === 0) {
    // Invalidate all entries for this user when pulling to refresh
    for (const key of userHomeCache.keys()) {
      if (key.startsWith(`${userCacheKey}:`)) {
        userHomeCache.delete(key);
      }
    }
  }

  const feedSource =
    (process.env.FEED_SOURCE ?? "innertube").toLowerCase() === "official"
      ? "official"
      : "innertube";

  if (feedSource === "official") {
    const trending = await fetchOfficialTrendingFallback(regionCode);
    const payload: HomeFeedResponse = {
      source: "official",
      isPersonalized: false,
      isConnected: false,
      chips: [],
      sections:
        trending.length > 0
          ? [{ id: "official-trending", title: "Trending Music", items: trending }]
          : [],
      hasContinuation: false,
      continuationIndex: 0,
    };
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  try {
    const { yt, isConnected } = await createInnertubeClient();

    let rawFeed: HomeFeed | undefined;
    if (continuationIndex > 0 && !refresh) {
      const prevKey = `${userCacheKey}:${chip || "default"}:${continuationIndex - 1}`;
      const prevEntry = userHomeCache.get(prevKey);
      if (prevEntry?.rawFeed && prevEntry.rawFeed.has_continuation) {
        rawFeed = await prevEntry.rawFeed.getContinuation();
      }
    }

    if (!rawFeed) {
      let baseFeed = await yt.music.getHomeFeed();
      if (chip) {
        baseFeed = await baseFeed.applyFilter(chip);
      }
      for (let i = 0; i < continuationIndex; i++) {
        if (!baseFeed.has_continuation) break;
        baseFeed = await baseFeed.getContinuation();
      }
      rawFeed = baseFeed;
    }

    const normalized = normalizeHomeFeed(rawFeed, continuationIndex * 10);

    if (normalized.sections.length === 0 && continuationIndex === 0) {
      throw new Error("InnerTube returned an empty home feed");
    }

    const response: HomeFeedResponse = {
      source: "innertube",
      isPersonalized: isConnected,
      isConnected,
      chips: normalized.chips,
      sections: normalized.sections,
      hasContinuation: normalized.hasContinuation,
      continuationIndex,
    };

    userHomeCache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      response,
      rawFeed,
    });

    return NextResponse.json(response, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    console.error("[api/home] InnerTube home feed failed, falling back:", err);
    const trending = await fetchOfficialTrendingFallback(regionCode);
    const fallbackPayload: HomeFeedResponse = {
      source: "official",
      isPersonalized: false,
      isConnected: false,
      fallbackReason:
        "YouTube Music feed is temporarily unavailable. Showing regional trending music.",
      chips: [],
      sections:
        trending.length > 0
          ? [{ id: "official-trending", title: "Trending Music", items: trending }]
          : [],
      hasContinuation: false,
      continuationIndex: 0,
    };

    return NextResponse.json(fallbackPayload, {
      headers: { "Cache-Control": "private, no-store" },
    });
  }
}
