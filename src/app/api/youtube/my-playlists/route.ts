import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  fetchYouTubeApi,
  handleYouTubeRouteError,
  mapPlaylistResource,
  YouTubeServiceError,
  type YtPlaylistResource,
} from "@/lib/youtube-server";

interface YtPlaylistListResponse {
  items?: YtPlaylistResource[];
  nextPageToken?: string;
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      throw new YouTubeServiceError(
        "Sign in with Google to view your playlists.",
        401,
        "UNAUTHORIZED"
      );
    }

    const pageToken = req.nextUrl.searchParams.get("pageToken") ?? undefined;
    const maxResults = req.nextUrl.searchParams.get("maxResults") ?? "20";

    const data = await fetchYouTubeApi<YtPlaylistListResponse>(
      "playlists",
      {
        part: "snippet,contentDetails",
        mine: "true",
        maxResults,
        pageToken,
      },
      { accessToken: session.accessToken }
    );

    return NextResponse.json({
      items: (data.items ?? []).map(mapPlaylistResource),
      nextPageToken: data.nextPageToken ?? null,
    });
  } catch (err) {
    return handleYouTubeRouteError(err);
  }
}
