import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  fetchYouTubeApi,
  handleYouTubeRouteError,
  mapSubscriptionResource,
  YouTubeServiceError,
  type YtSubscriptionResource,
} from "@/lib/youtube-server";

interface YtSubscriptionListResponse {
  items?: YtSubscriptionResource[];
  nextPageToken?: string;
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      throw new YouTubeServiceError(
        "Sign in with Google to view your subscriptions.",
        401,
        "UNAUTHORIZED"
      );
    }

    const pageToken = req.nextUrl.searchParams.get("pageToken") ?? undefined;
    const maxResults = req.nextUrl.searchParams.get("maxResults") ?? "20";

    const data = await fetchYouTubeApi<YtSubscriptionListResponse>(
      "subscriptions",
      {
        part: "snippet",
        mine: "true",
        order: "alphabetical",
        maxResults,
        pageToken,
      },
      { accessToken: session.accessToken }
    );

    return NextResponse.json({
      items: (data.items ?? []).map(mapSubscriptionResource),
      nextPageToken: data.nextPageToken ?? null,
    });
  } catch (err) {
    return handleYouTubeRouteError(err);
  }
}
