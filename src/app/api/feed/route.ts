import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { buildHomeFeed } from "@/lib/youtube/feed";
import { handleYouTubeRouteError } from "@/lib/youtube-server";

function detectRegionCode(req: NextRequest): string {
  const param = req.nextUrl.searchParams.get("region")?.trim().toUpperCase();
  if (param && /^[A-Z]{2}$/.test(param)) return param;

  const acceptLang = req.headers.get("accept-language") ?? "";
  const match = acceptLang.match(/[a-z]{2}-([A-Z]{2})/);
  if (match?.[1]) return match[1];

  return "US";
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    const regionCode = detectRegionCode(req);
    const seedsParam = req.nextUrl.searchParams.get("seeds") ?? "";
    const seedIds = seedsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);

    const feed = await buildHomeFeed({
      accessToken: session?.accessToken,
      regionCode,
      seedIds,
    });

    return NextResponse.json(feed);
  } catch (err) {
    return handleYouTubeRouteError(err);
  }
}
