import { NextRequest, NextResponse } from "next/server";
import {
  fetchYouTubeApi,
  handleYouTubeRouteError,
  mapSearchResourceToMedia,
  mapVideoResource,
  YouTubeServiceError,
  type YtSearchResource,
  type YtVideoResource,
} from "@/lib/youtube-server";
import type { MediaItem } from "@/types/youtube";

interface YtVideoListResponse {
  items?: YtVideoResource[];
}

interface YtSearchResponse {
  items?: YtSearchResource[];
}

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      throw new YouTubeServiceError("Missing video id", 400, "API_ERROR");
    }

    const videoResp = await fetchYouTubeApi<YtVideoListResponse>(
      "videos",
      {
        part: "snippet,contentDetails,statistics",
        id,
      },
      { revalidate: 300 }
    );

    const rawVideo = videoResp.items?.[0];
    if (!rawVideo) {
      throw new YouTubeServiceError("Video not found", 404, "NOT_FOUND");
    }

    const video = mapVideoResource(rawVideo);

    // Fetch related videos using title/channel keywords
    const queryWords = video.title
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .slice(0, 4)
      .join(" ");

    const relatedSearch = await fetchYouTubeApi<YtSearchResponse>(
      "search",
      {
        part: "snippet",
        type: "video",
        q: queryWords || video.channelTitle,
        maxResults: "14",
      },
      { revalidate: 300 }
    );

    const relatedIds = (relatedSearch.items ?? [])
      .map(mapSearchResourceToMedia)
      .filter((item): item is MediaItem => item !== null && item.kind === "video" && item.id !== id)
      .map((item) => item.id)
      .slice(0, 12);

    let related: MediaItem[] = [];
    if (relatedIds.length > 0) {
      const relatedDetails = await fetchYouTubeApi<YtVideoListResponse>(
        "videos",
        {
          part: "snippet,contentDetails,statistics",
          id: relatedIds.join(","),
        },
        { revalidate: 300 }
      );
      related = (relatedDetails.items ?? []).map(mapVideoResource);
    }

    return NextResponse.json({ video, related });
  } catch (err) {
    return handleYouTubeRouteError(err);
  }
}
