"use client";

import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/utils";

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & {
    valueText?: string;
  }
>(({ className, valueText, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn(
      "group relative flex min-h-[44px] w-full touch-none select-none items-center cursor-pointer",
      className
    )}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-[#EEEEEE]/14">
      <SliderPrimitive.Range className="absolute h-full bg-[#CF0A0A] transition-all" />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb
      aria-valuetext={valueText}
      className="block h-4 w-4 rounded-full border-2 border-[#CF0A0A] bg-[#EEEEEE] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC5F00] disabled:pointer-events-none disabled:opacity-50 group-hover:scale-110"
    />
  </SliderPrimitive.Root>
));
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
