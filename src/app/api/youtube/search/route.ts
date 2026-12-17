import { NextRequest, NextResponse } from "next/server";
import {
  fetchYouTubeApi,
  handleYouTubeRouteError,
  mapSearchResourceToMedia,
  mapVideoResource,
  type YtSearchResource,
  type YtVideoResource,
} from "@/lib/youtube-server";
import type { MediaItem, PlaylistSummary } from "@/types/youtube";

interface YtSearchResponse {
  items?: YtSearchResource[];
  nextPageToken?: string;
}

interface YtVideoListResponse {
  items?: YtVideoResource[];
}

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const filter = req.nextUrl.searchParams.get("filter") ?? "music";
    const pageToken = req.nextUrl.searchParams.get("pageToken") ?? undefined;
    const maxResults = req.nextUrl.searchParams.get("maxResults") ?? "20";

    if (!q) {
      return NextResponse.json({ items: [], nextPageToken: null });
    }

    const searchParams: Record<string, string | undefined> = {
      part: "snippet",
      q,
      maxResults,
      pageToken,
    };

    if (filter === "playlist") {
      searchParams.type = "playlist";
    } else if (filter === "music") {
      searchParams.type = "video";
      searchParams.videoCategoryId = "10";
    } else {
      searchParams.type = "video";
    }

    const searchData = await fetchYouTubeApi<YtSearchResponse>(
      "search",
      searchParams,
      { revalidate: 120 }
    );

    const mapped = (searchData.items ?? [])
      .map(mapSearchResourceToMedia)
      .filter((x): x is MediaItem | PlaylistSummary => x !== null);

    // Enrich video results with duration and viewCount
    const videoIds = mapped
      .filter((item): item is MediaItem => item.kind === "video")
      .map((item) => item.id);

    let enrichedMap = new Map<string, MediaItem>();
    if (videoIds.length > 0) {
      const details = await fetchYouTubeApi<YtVideoListResponse>(
        "videos",
        {
          part: "snippet,contentDetails,statistics",
          id: videoIds.join(","),
        },
        { revalidate: 300 }
      );
      enrichedMap = new Map(
        (details.items ?? []).map((v) => {
          const m = mapVideoResource(v);
          return [m.id, m];
        })
      );
    }

    const items = mapped.map((item) =>
      item.kind === "video" ? (enrichedMap.get(item.id) ?? item) : item
    );

    return NextResponse.json({
      items,
      nextPageToken: searchData.nextPageToken ?? null,
    });
  } catch (err) {
    return handleYouTubeRouteError(err);
  }
}
