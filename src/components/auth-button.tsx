"use client";

import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import { LogIn, LogOut, Settings, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AuthButton() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <div className="h-11 w-11 animate-pulse rounded-full bg-[#EEEEEE]/10" />
    );
  }

  if (!session?.user) {
    return (
      <div className="flex items-center gap-1.5">
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="h-11 w-11 rounded-full text-[#EEEEEE]/70 hover:text-[#EEEEEE] active:scale-[0.97]"
          aria-label="Settings"
        >
          <Link href="/settings">
            <Settings className="h-4 w-4" />
          </Link>
        </Button>
        <Button
          onClick={() => signIn("google")}
          size="sm"
          className="h-11 rounded-full bg-[#CF0A0A] px-4 font-semibold text-[#EEEEEE] hover:bg-[#DC5F00] active:scale-[0.97]"
          aria-label="Sign in with Google"
        >
          <LogIn className="h-4 w-4" />
          <span className="hidden sm:inline">Sign in</span>
        </Button>
      </div>
    );
  }

  const initials =
    session.user.name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() ?? "MO";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-full ring-2 ring-transparent transition hover:ring-[#DC5F00] focus-visible:outline-none focus-visible:ring-[#DC5F00] active:scale-[0.97]"
          aria-label="Open account menu"
        >
          <Avatar className="h-9 w-9">
            <AvatarImage
              src={session.user.image ?? undefined}
              alt={session.user.name ?? "User avatar"}
            />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-semibold leading-none text-[#EEEEEE]">
              {session.user.name ?? "Melody Online User"}
            </p>
            <p className="truncate text-xs text-[#EEEEEE]/60">
              {session.user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings className="h-4 w-4" />
            Settings &amp; YouTube Connect
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem disabled className="text-xs text-[#EEEEEE]/60">
          <User className="h-3.5 w-3.5" />
          Google Signed In
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => signOut()}
          className="text-[#CF0A0A] focus:text-[#CF0A0A]"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
