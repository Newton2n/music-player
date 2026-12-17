import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  fetchYouTubeApi,
  handleYouTubeRouteError,
  mapPlaylistItemToVideo,
  mapPlaylistResource,
  YouTubeServiceError,
  type YtPlaylistItemResource,
  type YtPlaylistResource,
} from "@/lib/youtube-server";
import type { MediaItem } from "@/types/youtube";

interface YtPlaylistListResponse {
  items?: YtPlaylistResource[];
}

interface YtPlaylistItemsResponse {
  items?: YtPlaylistItemResource[];
  nextPageToken?: string;
}

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id")?.trim();
    const pageToken = req.nextUrl.searchParams.get("pageToken") ?? undefined;
    if (!id) {
      throw new YouTubeServiceError("Missing playlist id", 400, "API_ERROR");
    }

    const session = await auth();
    const accessToken = session?.accessToken;

    const [playlistResp, itemsResp] = await Promise.all([
      fetchYouTubeApi<YtPlaylistListResponse>(
        "playlists",
        {
          part: "snippet,contentDetails",
          id,
        },
        { accessToken, revalidate: 120 }
      ),
      fetchYouTubeApi<YtPlaylistItemsResponse>(
        "playlistItems",
        {
          part: "snippet,contentDetails",
          playlistId: id,
          maxResults: "30",
          pageToken,
        },
        { accessToken, revalidate: 120 }
      ),
    ]);

    const playlist = playlistResp.items?.[0]
      ? mapPlaylistResource(playlistResp.items[0])
      : null;

    const items = (itemsResp.items ?? [])
      .map(mapPlaylistItemToVideo)
      .filter((v): v is MediaItem => v !== null && v.title !== "Deleted video" && v.title !== "Private video");

    return NextResponse.json({
      playlist,
      items,
      nextPageToken: itemsResp.nextPageToken ?? null,
    });
  } catch (err) {
    return handleYouTubeRouteError(err);
  }
}
