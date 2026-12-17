import { NextResponse } from "next/server";
import { startYouTubeDeviceAuth } from "@/lib/innertube/client";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const result = await startYouTubeDeviceAuth();
    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/innertube/auth/start] Error:", err);
    return NextResponse.json(
      { error: "Failed to start YouTube connection" },
      { status: 500 }
    );
  }
}
