import { cacheLife, cacheTag } from "next/cache";
import {
  fetchYouTubeApi,
  filterAndRankMusicTracks,
  mapPlaylistItemToVideo,
  mapPlaylistResource,
  mapSearchResourceToMedia,
  mapSubscriptionResource,
  mapVideoResource,
  YouTubeServiceError,
  type YtPlaylistItemResource,
  type YtPlaylistResource,
  type YtSearchResource,
  type YtSubscriptionResource,
  type YtVideoResource,
} from "@/lib/youtube-server";
import type {
  FeedResponse,
  MediaItem,
  PlaylistSummary,
} from "@/types/youtube";

interface YtVideoListResponse {
  items?: YtVideoResource[];
}
interface YtSubscriptionListResponse {
  items?: YtSubscriptionResource[];
}
interface YtPlaylistItemsResponse {
  items?: YtPlaylistItemResource[];
}
interface YtPlaylistListResponse {
  items?: YtPlaylistResource[];
}
interface YtSearchResponse {
  items?: YtSearchResource[];
}

function dedupeById(items: MediaItem[]): MediaItem[] {
  const seen = new Set<string>();
  const out: MediaItem[] = [];
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

export async function getCachedTrendingMusic(
  regionCode: string
): Promise<MediaItem[]> {
  "use cache";
  cacheLife({ revalidate: 1800, stale: 300, expire: 3600 });
  cacheTag("trending-music", `trending-music-${regionCode}`);

  const data = await fetchYouTubeApi<YtVideoListResponse>(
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
  return filterAndRankMusicTracks(
    (data.items ?? []).map(mapVideoResource)
  );
}

async function fetchUserLikes(accessToken: string): Promise<MediaItem[]> {
  const data = await fetchYouTubeApi<YtVideoListResponse>(
    "videos",
    {
      part: "snippet,contentDetails,statistics",
      myRating: "like",
      maxResults: "25",
    },
    { accessToken, revalidate: 600 }
  );
  // Filter to music category 10
  return filterAndRankMusicTracks(
    (data.items ?? []).map(mapVideoResource),
    { allowLongMixes: true }
  );
}

async function fetchNewFromArtists(accessToken: string): Promise<MediaItem[]> {
  const subsResp = await fetchYouTubeApi<YtSubscriptionListResponse>(
    "subscriptions",
    {
      part: "snippet",
      mine: "true",
      order: "relevance",
      maxResults: "15",
    },
    { accessToken, revalidate: 1800 }
  );

  const subs = (subsResp.items ?? [])
    .map(mapSubscriptionResource)
    .filter((s) => s.channelId.startsWith("UC"))
    .slice(0, 15);

  if (subs.length === 0) return [];

  // Derive uploads playlist ID ("UC..." -> "UU...") to cost 1 quota unit per channel instead of 100
  const results = await Promise.allSettled(
    subs.map((sub) => {
      const uploadsPlaylistId = `UU${sub.channelId.slice(2)}`;
      return fetchYouTubeApi<YtPlaylistItemsResponse>(
        "playlistItems",
        {
          part: "snippet,contentDetails",
          playlistId: uploadsPlaylistId,
          maxResults: "3",
        },
        { accessToken, revalidate: 1800 }
      );
    })
  );

  const rawVideos: MediaItem[] = [];
  for (const res of results) {
    if (res.status === "fulfilled") {
      for (const item of res.value.items ?? []) {
        const mapped = mapPlaylistItemToVideo(item);
        if (mapped && mapped.title !== "Deleted video" && mapped.title !== "Private video") {
          rawVideos.push(mapped);
        }
      }
    }
  }

  return dedupeById(rawVideos).sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

async function fetchUserPlaylists(
  accessToken: string
): Promise<PlaylistSummary[]> {
  const data = await fetchYouTubeApi<YtPlaylistListResponse>(
    "playlists",
    {
      part: "snippet,contentDetails",
      mine: "true",
      maxResults: "15",
    },
    { accessToken, revalidate: 600 }
  );
  return (data.items ?? []).map(mapPlaylistResource);
}

async function fetchMixesForYou(
  seedTracks: MediaItem[],
  accessToken?: string
): Promise<MediaItem[]> {
  const seeds = seedTracks.slice(0, 5);
  if (seeds.length === 0) return [];

  // Prefer channel uploads ("UC" -> "UU") for low quota, plus 1 artist mix search
  const uploadCalls = seeds
    .filter((s) => s.channelId.startsWith("UC"))
    .slice(0, 3)
    .map((s) =>
      fetchYouTubeApi<YtPlaylistItemsResponse>(
        "playlistItems",
        {
          part: "snippet,contentDetails",
          playlistId: `UU${s.channelId.slice(2)}`,
          maxResults: "4",
        },
        { accessToken, revalidate: 1800 }
      )
    );

  const primaryArtist = seeds[0]?.artist;
  const searchPromise = primaryArtist
    ? fetchYouTubeApi<YtSearchResponse>(
        "search",
        {
          part: "snippet",
          type: "video",
          videoCategoryId: "10",
          q: `${primaryArtist} mix music`,
          maxResults: "10",
        },
        { revalidate: 1800 }
      )
    : Promise.resolve<YtSearchResponse>({ items: [] });

  const [uploadResults, searchResult] = await Promise.all([
    Promise.allSettled(uploadCalls),
    searchPromise.catch(() => ({ items: [] }) as YtSearchResponse),
  ]);

  const collected: MediaItem[] = [];

  for (const res of uploadResults) {
    if (res.status === "fulfilled") {
      for (const item of res.value.items ?? []) {
        const mapped = mapPlaylistItemToVideo(item);
        if (mapped) collected.push(mapped);
      }
    }
  }

  for (const item of searchResult.items ?? []) {
    const mapped = mapSearchResourceToMedia(item);
    if (mapped && mapped.kind === "video") {
      collected.push(mapped);
    }
  }

  const seedIds = new Set(seeds.map((s) => s.id));
  return dedupeById(collected)
    .filter((item) => !seedIds.has(item.id))
    .slice(0, 16);
}

export async function buildHomeFeed(options: {
  accessToken?: string;
  regionCode: string;
  seedIds?: string[];
}): Promise<FeedResponse> {
  const { accessToken, regionCode, seedIds = [] } = options;
  let quotaExceeded = false;

  const trackQuota = (err: unknown) => {
    if (err instanceof YouTubeServiceError && err.code === "QUOTA_EXCEEDED") {
      quotaExceeded = true;
    }
  };

  // Always fetch regional trending music as fallback / discovery
  const trendingPromise = getCachedTrendingMusic(regionCode).catch((err) => {
    trackQuota(err);
    return [] as MediaItem[];
  });

  if (!accessToken) {
    const trending = await trendingPromise;
    return {
      isAuthenticated: false,
      regionCode,
      quotaExceeded,
      likes: [],
      newFromArtists: [],
      mixesForYou: [],
      playlists: [],
      trending,
    };
  }

  const [likesRes, artistsRes, playlistsRes, trending] = await Promise.all([
    fetchUserLikes(accessToken).catch((err) => {
      trackQuota(err);
      return [] as MediaItem[];
    }),
    fetchNewFromArtists(accessToken).catch((err) => {
      trackQuota(err);
      return [] as MediaItem[];
    }),
    fetchUserPlaylists(accessToken).catch((err) => {
      trackQuota(err);
      return [] as PlaylistSummary[];
    }),
    trendingPromise,
  ]);

  // Build seed tracks from likes + optional seedIds
  let seedTracks = likesRes.slice(0, 5);
  if (seedTracks.length === 0 && seedIds.length > 0) {
    try {
      const seedResp = await fetchYouTubeApi<YtVideoListResponse>(
        "videos",
        {
          part: "snippet,contentDetails",
          id: seedIds.slice(0, 5).join(","),
        },
        { revalidate: 1800 }
      );
      seedTracks = (seedResp.items ?? []).map(mapVideoResource);
    } catch (err) {
      trackQuota(err);
    }
  }

  const mixesForYou = await fetchMixesForYou(seedTracks, accessToken).catch(
    (err) => {
      trackQuota(err);
      return [] as MediaItem[];
    }
  );

  return {
    isAuthenticated: true,
    regionCode,
    quotaExceeded,
    likes: likesRes,
    newFromArtists: artistsRes,
    mixesForYou,
    playlists: playlistsRes,
    trending,
  };
}
