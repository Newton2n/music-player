import { NextResponse } from "next/server";
import { auth } from "@/auth";

export const proxy = auth(() => {
  return NextResponse.next();
});

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - api routes (handled individually via auth() in route handlers)
     * - _next/static, _next/image
     * - PWA assets & static files
     */
    "/((?!api|_next/static|_next/image|sw\\.js|manifest\\.webmanifest|icons/|favicon\\.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)$).*)",
  ],
};
