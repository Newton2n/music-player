"use client";

import { signIn, signOut, useSession } from "next-auth/react";
import { LogIn, LogOut, Settings as SettingsIcon, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConnectYouTubeCard } from "@/components/connect-youtube-card";

export default function SettingsPage() {
  const { data: session } = useSession();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#CF0A0A]/15 text-[#CF0A0A]">
          <SettingsIcon className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#EEEEEE]">
            Settings
          </h1>
          <p className="text-xs text-[#EEEEEE]/60">
            Manage your app identity and YouTube Music personalization.
          </p>
        </div>
      </div>

      {/* App Identity (Auth.js) */}
      <div className="flex flex-col gap-3 rounded-lg border border-subtle surface-6 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EEEEEE]/10 text-[#EEEEEE]">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#EEEEEE]">
              App Account (Google)
            </h2>
            <p className="text-xs text-[#EEEEEE]/60">
              {session?.user?.email
                ? `Signed in as ${session.user.name ?? session.user.email}`
                : "Sign in with Google for app identity and YouTube Data API library access."}
            </p>
          </div>
        </div>

        {session?.user ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => signOut()}
            className="rounded-full border-subtle text-[#CF0A0A] hover:text-[#CF0A0A]"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        ) : (
          <Button
            onClick={() => signIn("google")}
            size="sm"
            className="rounded-full bg-[#EEEEEE] text-black hover:bg-[#EEEEEE]/90"
          >
            <LogIn className="h-4 w-4" />
            Sign in with Google
          </Button>
        )}
      </div>

      {/* InnerTube Device-Code Connect */}
      <ConnectYouTubeCard />
    </div>
  );
}
