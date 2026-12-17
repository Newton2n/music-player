import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-subtle surface-6 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEEEEE]/10 text-[#EEEEEE]/70">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-base font-bold text-[#EEEEEE]">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-[#EEEEEE]/60">{description}</p>
      {actionLabel && (onAction || actionHref) && (
        <div className="mt-5">
          {actionHref ? (
            <Button
              asChild
              className="h-11 rounded-full bg-[#CF0A0A] px-6 text-[#EEEEEE] hover:bg-[#DC5F00] active:scale-[0.97]"
            >
              <a href={actionHref}>{actionLabel}</a>
            </Button>
          ) : (
            <Button
              onClick={onAction}
              className="h-11 rounded-full bg-[#CF0A0A] px-6 text-[#EEEEEE] hover:bg-[#DC5F00] active:scale-[0.97]"
            >
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
