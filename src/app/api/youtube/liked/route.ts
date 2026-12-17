import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  fetchYouTubeApi,
  handleYouTubeRouteError,
  mapVideoResource,
  YouTubeServiceError,
  type YtVideoResource,
} from "@/lib/youtube-server";

interface YtVideoListResponse {
  items?: YtVideoResource[];
  nextPageToken?: string;
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      throw new YouTubeServiceError(
        "Sign in with Google to view your liked videos.",
        401,
        "UNAUTHORIZED"
      );
    }

    const pageToken = req.nextUrl.searchParams.get("pageToken") ?? undefined;
    const maxResults = req.nextUrl.searchParams.get("maxResults") ?? "20";

    const data = await fetchYouTubeApi<YtVideoListResponse>(
      "videos",
      {
        part: "snippet,contentDetails,statistics",
        myRating: "like",
        maxResults,
        pageToken,
      },
      { accessToken: session.accessToken }
    );

    return NextResponse.json({
      items: (data.items ?? []).map(mapVideoResource),
      nextPageToken: data.nextPageToken ?? null,
    });
  } catch (err) {
    return handleYouTubeRouteError(err);
  }
}
