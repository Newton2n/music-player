"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string;
  active?: boolean;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, active, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00] disabled:pointer-events-none disabled:opacity-40",
        active
          ? "text-[#DC5F00]"
          : "text-[#EEEEEE]/80 hover:bg-[#EEEEEE]/10 hover:text-[#EEEEEE]",
        className
      )}
      {...props}
    />
  )
);
IconButton.displayName = "IconButton";
