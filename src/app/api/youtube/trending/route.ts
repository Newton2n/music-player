import { NextRequest, NextResponse } from "next/server";
import {
  fetchYouTubeApi,
  handleYouTubeRouteError,
  mapVideoResource,
  type YtVideoResource,
} from "@/lib/youtube-server";

interface YtVideoListResponse {
  items?: YtVideoResource[];
  nextPageToken?: string;
}

export async function GET(req: NextRequest) {
  try {
    const regionCode = req.nextUrl.searchParams.get("region") ?? "US";
    const maxResults = req.nextUrl.searchParams.get("maxResults") ?? "20";

    const data = await fetchYouTubeApi<YtVideoListResponse>(
      "videos",
      {
        part: "snippet,contentDetails,statistics",
        chart: "mostPopular",
        videoCategoryId: "10",
        regionCode,
        maxResults,
      },
      { revalidate: 600 }
    );

    const items = (data.items ?? []).map(mapVideoResource);
    return NextResponse.json({
      items,
      nextPageToken: data.nextPageToken ?? null,
    });
  } catch (err) {
    return handleYouTubeRouteError(err);
  }
}
