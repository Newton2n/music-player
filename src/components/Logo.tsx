import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  size?: number;
  showWordmark?: boolean;
}

export function Logo({
  className,
  size = 32,
  showWordmark = true,
}: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 512 512"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id="melody-logo-grad"
            x1="0"
            y1="0"
            x2="512"
            y2="512"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#CF0A0A" />
            <stop offset="100%" stopColor="#DC5F00" />
          </linearGradient>
        </defs>
        <rect width="512" height="512" rx="113" fill="url(#melody-logo-grad)" />
        <path
          d="M312 120C300 120 290 129.4 290 141.5V294.2C276.6 286.6 260.4 282.5 243 283.6C203.2 286.1 172 316.9 172 354.5C172 393.4 205.6 424 247.5 424C288.2 424 321.5 394.6 324 357.5L324.4 209.5L388 228.5C399.8 232 412 223.1 412 210.8V168.4C412 158.6 405.4 150 395.9 147.3L318.2 121.2C316.2 120.4 314.1 120 312 120Z"
          fill="#EEEEEE"
        />
      </svg>
      {showWordmark && (
        <span className="hidden text-base font-bold tracking-tight text-[#EEEEEE] sm:inline">
          Melody Online
        </span>
      )}
    </span>
  );
}
