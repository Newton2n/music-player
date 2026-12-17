import { NextResponse } from "next/server";
import { decodeHtmlEntities, parseIsoDuration } from "@/lib/utils";
import { cleanTrackTitle, scoreMusicTrack } from "@/lib/music/cleanTitle";
import type {
  MediaItem,
  MediaThumbnails,
  PlaylistSummary,
  SubscriptionSummary,
  YouTubeApiErrorPayload,
} from "@/types/youtube";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

interface YtThumbnailEntry {
  url: string;
}

interface YtThumbnails {
  default?: YtThumbnailEntry;
  medium?: YtThumbnailEntry;
  high?: YtThumbnailEntry;
  standard?: YtThumbnailEntry;
  maxres?: YtThumbnailEntry;
}

interface YtSnippet {
  title: string;
  description?: string;
  publishedAt: string;
  channelId?: string;
  channelTitle?: string;
  categoryId?: string;
  thumbnails?: YtThumbnails;
  resourceId?: {
    videoId?: string;
    channelId?: string;
  };
}

export interface YtVideoResource {
  id: string;
  snippet: YtSnippet;
  contentDetails?: {
    duration?: string;
  };
  statistics?: {
    viewCount?: string;
    likeCount?: string;
  };
}

export interface YtSearchResource {
  id: {
    kind: string;
    videoId?: string;
    playlistId?: string;
    channelId?: string;
  };
  snippet: YtSnippet;
}

export interface YtPlaylistResource {
  id: string;
  snippet: YtSnippet;
  contentDetails?: {
    itemCount?: number;
  };
}

export interface YtPlaylistItemResource {
  id: string;
  snippet: YtSnippet;
  contentDetails?: {
    videoId?: string;
  };
}

export interface YtSubscriptionResource {
  id: string;
  snippet: YtSnippet;
}

interface YtErrorBody {
  error?: {
    code?: number;
    message?: string;
    errors?: Array<{ reason?: string; message?: string }>;
  };
}

export class YouTubeServiceError extends Error {
  status: number;
  code: YouTubeApiErrorPayload["code"];

  constructor(
    message: string,
    status: number,
    code: YouTubeApiErrorPayload["code"]
  ) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function mapThumbnails(t?: YtThumbnails): {
  best: string;
  map: MediaThumbnails;
} {
  const map: MediaThumbnails = {
    default: t?.default?.url,
    medium: t?.medium?.url,
    high: t?.high?.url,
    standard: t?.standard?.url,
    maxres: t?.maxres?.url,
  };
  const best =
    map.maxres ??
    map.standard ??
    map.high ??
    map.medium ??
    map.default ??
    "/icons/icon-512.png";
  return { best, map };
}

export function mapVideoResource(item: YtVideoResource): MediaItem {
  const { best, map } = mapThumbnails(item.snippet.thumbnails);
  const duration = item.contentDetails?.duration;
  const rawTitle = decodeHtmlEntities(item.snippet.title);
  const channelTitle = decodeHtmlEntities(item.snippet.channelTitle ?? "Unknown");
  const cleaned = cleanTrackTitle(rawTitle, channelTitle);

  return {
    id: item.id,
    kind: "video",
    title: cleaned.title,
    rawTitle,
    artist: cleaned.artist,
    channelId: item.snippet.channelId ?? "",
    channelTitle,
    description: item.snippet.description ?? "",
    publishedAt: item.snippet.publishedAt,
    thumbnail: best,
    thumbnails: map,
    categoryId: item.snippet.categoryId,
    duration,
    durationSeconds: parseIsoDuration(duration),
    viewCount: item.statistics?.viewCount,
    likeCount: item.statistics?.likeCount,
  };
}

export function mapSearchResourceToMedia(
  item: YtSearchResource
): MediaItem | PlaylistSummary | null {
  const { best, map } = mapThumbnails(item.snippet.thumbnails);
  if (item.id.videoId) {
    const rawTitle = decodeHtmlEntities(item.snippet.title);
    const channelTitle = decodeHtmlEntities(item.snippet.channelTitle ?? "Unknown");
    const cleaned = cleanTrackTitle(rawTitle, channelTitle);
    return {
      id: item.id.videoId,
      kind: "video",
      title: cleaned.title,
      rawTitle,
      artist: cleaned.artist,
      channelId: item.snippet.channelId ?? "",
      channelTitle,
      description: item.snippet.description ?? "",
      publishedAt: item.snippet.publishedAt,
      thumbnail: best,
      thumbnails: map,
    };
  }
  if (item.id.playlistId) {
    return {
      id: item.id.playlistId,
      kind: "playlist",
      title: decodeHtmlEntities(item.snippet.title),
      channelId: item.snippet.channelId ?? "",
      channelTitle: decodeHtmlEntities(item.snippet.channelTitle ?? "Unknown"),
      description: item.snippet.description ?? "",
      thumbnail: best,
      itemCount: 0,
      publishedAt: item.snippet.publishedAt,
    };
  }
  return null;
}

export function mapPlaylistResource(
  item: YtPlaylistResource
): PlaylistSummary {
  const { best } = mapThumbnails(item.snippet.thumbnails);
  return {
    id: item.id,
    kind: "playlist",
    title: decodeHtmlEntities(item.snippet.title),
    channelId: item.snippet.channelId ?? "",
    channelTitle: decodeHtmlEntities(item.snippet.channelTitle ?? "YouTube"),
    description: item.snippet.description ?? "",
    thumbnail: best,
    itemCount: item.contentDetails?.itemCount ?? 0,
    publishedAt: item.snippet.publishedAt,
  };
}

export function mapPlaylistItemToVideo(
  item: YtPlaylistItemResource
): MediaItem | null {
  const videoId =
    item.contentDetails?.videoId ?? item.snippet.resourceId?.videoId;
  if (!videoId) return null;
  const { best, map } = mapThumbnails(item.snippet.thumbnails);
  const rawTitle = decodeHtmlEntities(item.snippet.title);
  const channelTitle = decodeHtmlEntities(item.snippet.channelTitle ?? "Unknown");
  const cleaned = cleanTrackTitle(rawTitle, channelTitle);
  return {
    id: videoId,
    kind: "video",
    title: cleaned.title,
    rawTitle,
    artist: cleaned.artist,
    channelId: item.snippet.channelId ?? "",
    channelTitle,
    description: item.snippet.description ?? "",
    publishedAt: item.snippet.publishedAt,
    thumbnail: best,
    thumbnails: map,
  };
}

export function mapSubscriptionResource(
  item: YtSubscriptionResource
): SubscriptionSummary {
  const { best } = mapThumbnails(item.snippet.thumbnails);
  return {
    id: item.id,
    channelId: item.snippet.resourceId?.channelId ?? item.snippet.channelId ?? "",
    title: decodeHtmlEntities(item.snippet.title),
    description: item.snippet.description ?? "",
    thumbnail: best,
  };
}

export function filterAndRankMusicTracks(
  items: MediaItem[],
  options?: { allowLongMixes?: boolean }
): MediaItem[] {
  const maxSeconds = options?.allowLongMixes ? Infinity : 600;
  return items
    .filter((item) => {
      if (item.categoryId && item.categoryId !== "10") return false;
      if (
        !options?.allowLongMixes &&
        item.durationSeconds &&
        item.durationSeconds > maxSeconds
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const scoreA = scoreMusicTrack(a.rawTitle ?? a.title, a.channelTitle);
      const scoreB = scoreMusicTrack(b.rawTitle ?? b.title, b.channelTitle);
      return scoreB - scoreA;
    });
}

export async function fetchYouTubeApi<T>(
  endpoint: string,
  params: Record<string, string | undefined>,
  options?: { accessToken?: string; revalidate?: number }
): Promise<T> {
  const url = new URL(`${YOUTUBE_API_BASE}/${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, value);
    }
  }

  const headers: HeadersInit = {};
  if (options?.accessToken) {
    headers["Authorization"] = `Bearer ${options.accessToken}`;
  } else {
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      throw new YouTubeServiceError(
        "Server YOUTUBE_API_KEY is not configured.",
        500,
        "API_ERROR"
      );
    }
    url.searchParams.set("key", apiKey);
  }

  const res = await fetch(url.toString(), {
    headers,
    next:
      options?.revalidate !== undefined
        ? { revalidate: options.revalidate }
        : undefined,
  });

  if (!res.ok) {
    let body: YtErrorBody = {};
    try {
      body = (await res.json()) as YtErrorBody;
    } catch {
      // Ignore JSON parse errors
    }
    const reason = body.error?.errors?.[0]?.reason ?? "";
    const message =
      body.error?.message ?? `YouTube API request failed (${res.status})`;

    if (
      res.status === 403 &&
      (reason === "quotaExceeded" ||
        reason === "dailyLimitExceeded" ||
        message.toLowerCase().includes("quota"))
    ) {
      throw new YouTubeServiceError(
        "YouTube API daily quota exceeded. Showing cached results.",
        429,
        "QUOTA_EXCEEDED"
      );
    }

    if (res.status === 401) {
      throw new YouTubeServiceError(
        "Google session expired. Please sign in again.",
        401,
        "UNAUTHORIZED"
      );
    }

    if (res.status === 404) {
      throw new YouTubeServiceError("Requested resource not found.", 404, "NOT_FOUND");
    }

    throw new YouTubeServiceError(message, res.status, "API_ERROR");
  }

  return (await res.json()) as T;
}

export function handleYouTubeRouteError(err: unknown) {
  if (err instanceof YouTubeServiceError) {
    const payload: YouTubeApiErrorPayload = {
      error: err.message,
      code: err.code,
      status: err.status,
    };
    return NextResponse.json(payload, { status: err.status });
  }
  const message =
    err instanceof Error ? err.message : "Unexpected server error";
  const payload: YouTubeApiErrorPayload = {
    error: message,
    code: "API_ERROR",
    status: 500,
  };
  return NextResponse.json(payload, { status: 500 });
}
