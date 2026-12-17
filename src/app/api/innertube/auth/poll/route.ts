import { NextResponse } from "next/server";
import { pollYouTubeDeviceAuth } from "@/lib/innertube/client";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const result = await pollYouTubeDeviceAuth();
    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/innertube/auth/poll] Error:", err);
    return NextResponse.json(
      { status: "error", error: "Failed to poll YouTube authorization" },
      { status: 500 }
    );
  }
}
