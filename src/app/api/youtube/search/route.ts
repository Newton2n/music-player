import { NextRequest, NextResponse } from "next/server";
import {
  fetchYouTubeApi,
  filterAndRankMusicTracks,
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

    const isPlaylist = filter === "playlist";
    const allowLongMixes = filter === "long-mixes";

    const searchParams: Record<string, string | undefined> = {
      part: "snippet",
      q: isPlaylist ? `${q} music` : `${q} music`,
      maxResults,
      pageToken,
      type: isPlaylist ? "playlist" : "video",
      videoCategoryId: isPlaylist ? undefined : "10",
    };

    const searchData = await fetchYouTubeApi<YtSearchResponse>(
      "search",
      searchParams,
      { revalidate: 180 }
    );

    const mapped = (searchData.items ?? [])
      .map(mapSearchResourceToMedia)
      .filter((x): x is MediaItem | PlaylistSummary => x !== null);

    if (isPlaylist) {
      return NextResponse.json({
        items: mapped,
        nextPageToken: searchData.nextPageToken ?? null,
      });
    }

    // Enrich video results with duration, categoryId, and statistics
    const videoIds = mapped
      .filter((item): item is MediaItem => item.kind === "video")
      .map((item) => item.id);

    if (videoIds.length === 0) {
      return NextResponse.json({
        items: [],
        nextPageToken: searchData.nextPageToken ?? null,
      });
    }

    const details = await fetchYouTubeApi<YtVideoListResponse>(
      "videos",
      {
        part: "snippet,contentDetails,statistics",
        id: videoIds.join(","),
      },
      { revalidate: 300 }
    );

    const enriched = (details.items ?? []).map(mapVideoResource);
    const musicOnly = filterAndRankMusicTracks(enriched, { allowLongMixes });

    return NextResponse.json({
      items: musicOnly,
      nextPageToken: searchData.nextPageToken ?? null,
    });
  } catch (err) {
    return handleYouTubeRouteError(err);
  }
}
