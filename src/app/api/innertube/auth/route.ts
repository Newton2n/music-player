import { NextResponse } from "next/server";
import {
  clearInnertubeCookies,
  getInnertubeCredentials,
} from "@/lib/innertube/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const creds = await getInnertubeCredentials();
    return NextResponse.json({ connected: Boolean(creds) });
  } catch (err) {
    console.error("[api/innertube/auth] GET error:", err);
    return NextResponse.json({ connected: false });
  }
}

export async function DELETE() {
  try {
    await clearInnertubeCookies();
    return NextResponse.json({ connected: false });
  } catch (err) {
    console.error("[api/innertube/auth] DELETE error:", err);
    return NextResponse.json(
      { error: "Failed to disconnect YouTube" },
      { status: 500 }
    );
  }
}
