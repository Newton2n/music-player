import { NextRequest, NextResponse } from "next/server";
import { createInnertubeClient } from "@/lib/innertube/client";
import {
  normalizeUpNextPanel,
  normalizeWatchNextFeed,
} from "@/lib/innertube/normalize";
import type { Track, UpNextResponse } from "@/types/youtube";

export const dynamic = "force-dynamic";

function dedupeAndFilter(
  tracks: Track[],
  seedVideoId: string,
  excludeSet: Set<string>
): Track[] {
  const seen = new Set<string>([seedVideoId, ...excludeSet]);
  const result: Track[] = [];
  for (const track of tracks) {
    if (!track.id || seen.has(track.id)) continue;
    seen.add(track.id);
    result.push(track);
  }
  return result;
}

export async function GET(req: NextRequest) {
  const videoId = req.nextUrl.searchParams.get("videoId")?.trim();
  if (!videoId) {
    return NextResponse.json({ error: "Missing videoId" }, { status: 400 });
  }

  const excludeParam = req.nextUrl.searchParams.get("exclude") ?? "";
  const excludeSet = new Set(
    excludeParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );

  try {
    const { yt } = await createInnertubeClient();

    // Primary: YouTube Music Up Next automix radio
    try {
      const panel = await yt.music.getUpNext(videoId, true);
      const tracks = dedupeAndFilter(
        normalizeUpNextPanel(panel),
        videoId,
        excludeSet
      );
      if (tracks.length > 0) {
        const payload: UpNextResponse = { source: "innertube", items: tracks };
        return NextResponse.json(payload, {
          headers: { "Cache-Control": "private, no-store" },
        });
      }
    } catch (upNextErr) {
      console.error("[api/next] getUpNext failed, trying getInfo fallback:", upNextErr);
    }

    // Fallback: Standard YouTube watch-next feed
    try {
      const info = await yt.getInfo(videoId);
      const tracks = dedupeAndFilter(
        normalizeWatchNextFeed(info.watch_next_feed),
        videoId,
        excludeSet
      );
      const payload: UpNextResponse = { source: "innertube", items: tracks };
      return NextResponse.json(payload, {
        headers: { "Cache-Control": "private, no-store" },
      });
    } catch (infoErr) {
      console.error("[api/next] getInfo fallback failed:", infoErr);
    }
  } catch (err) {
    console.error("[api/next] Failed to initialize InnerTube client:", err);
  }

  const emptyPayload: UpNextResponse = { source: "official", items: [] };
  return NextResponse.json(emptyPayload, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
