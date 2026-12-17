import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Couldn't load",
  description = "Check your connection and try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-lg border border-[#CF0A0A]/40 surface-6 px-6 py-10 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#CF0A0A]/15 text-[#CF0A0A]">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-base font-bold text-[#EEEEEE]">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-[#EEEEEE]/60">{description}</p>
      {onRetry && (
        <Button
          onClick={onRetry}
          className="mt-5 h-11 rounded-full bg-[#CF0A0A] px-6 text-[#EEEEEE] hover:bg-[#DC5F00] active:scale-[0.97]"
        >
          <RefreshCw className="h-4 w-4" />
          Try again
        </Button>
      )}
    </div>
  );
}
