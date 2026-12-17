"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Unlink,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface AuthStatusResponse {
  connected: boolean;
}

interface StartAuthResponse {
  userCode: string;
  verificationUrl: string;
  expiresIn: number;
  interval: number;
}

interface PollAuthResponse {
  status: "pending" | "connected" | "expired" | "denied" | "error";
  error?: string;
}

export function ConnectYouTubeCard() {
  const queryClient = useQueryClient();
  const [pendingAuth, setPendingAuth] = useState<StartAuthResponse | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const statusQuery = useQuery({
    queryKey: ["innertube-auth"],
    queryFn: async () => {
      const res = await fetch("/api/innertube/auth");
      if (!res.ok) throw new Error("Failed to check YouTube connection");
      return (await res.json()) as AuthStatusResponse;
    },
  });

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopPolling();
  }, []);

  const startMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/innertube/auth/start", { method: "POST" });
      if (!res.ok) {
        throw new Error("Could not start YouTube connection");
      }
      return (await res.json()) as StartAuthResponse;
    },
    onSuccess: (data) => {
      setPendingAuth(data);
      stopPolling();

      const intervalMs = Math.max(3, data.interval) * 1000;
      pollTimerRef.current = window.setInterval(async () => {
        try {
          const pollRes = await fetch("/api/innertube/auth/poll", {
            method: "POST",
          });
          const result = (await pollRes.json()) as PollAuthResponse;

          if (result.status === "connected") {
            stopPolling();
            setPendingAuth(null);
            toast.success("YouTube connected", {
              description: "Your personalized Music feed is now active.",
            });
            await queryClient.invalidateQueries({ queryKey: ["innertube-auth"] });
            await queryClient.invalidateQueries({ queryKey: ["home-feed"] });
          } else if (
            result.status === "expired" ||
            result.status === "denied" ||
            result.status === "error"
          ) {
            stopPolling();
            setPendingAuth(null);
            toast.error(result.error ?? "YouTube connection failed");
          }
        } catch {
          // Keep polling on transient network errors
        }
      }, intervalMs);
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Failed to start YouTube connection"
      );
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/innertube/auth", { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to disconnect");
      return res.json();
    },
    onSuccess: async () => {
      stopPolling();
      setPendingAuth(null);
      toast.success("YouTube disconnected");
      await queryClient.invalidateQueries({ queryKey: ["innertube-auth"] });
      await queryClient.invalidateQueries({ queryKey: ["home-feed"] });
    },
  });

  const isConnected = Boolean(statusQuery.data?.connected);

  const handleCopyCode = async () => {
    if (!pendingAuth?.userCode) return;
    await navigator.clipboard.writeText(pendingAuth.userCode);
    toast.success("Code copied to clipboard");
  };

  return (
    <div className="rounded-lg border border-subtle surface-6 p-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#EEEEEE]">
            YouTube Music Personalization
          </h2>
          <p className="mt-1 text-xs text-[#EEEEEE]/60">
            Connect your YouTube account via Google&apos;s TV device-code flow
            to unlock your real personalized YouTube Music home feed.
          </p>
        </div>

        {statusQuery.isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-[#EEEEEE]/60" />
        ) : isConnected ? (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC5F00]/15 px-3 py-1 text-xs font-semibold text-[#DC5F00]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Connected
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => disconnectMutation.mutate()}
              disabled={disconnectMutation.isPending}
              className="rounded-full border-subtle text-[#CF0A0A] hover:text-[#CF0A0A]"
            >
              <Unlink className="h-4 w-4" />
              Disconnect
            </Button>
          </div>
        ) : (
          <Button
            onClick={() => startMutation.mutate()}
            disabled={startMutation.isPending}
            className="shrink-0 rounded-full bg-[#CF0A0A] text-[#EEEEEE] hover:bg-[#CF0A0A]/90"
          >
            {startMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Link2 className="h-4 w-4" />
            )}
            Connect YouTube
          </Button>
        )}
      </div>

      {pendingAuth && !isConnected && (
        <div className="rounded-lg border border-[#DC5F00]/40 bg-black/60 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#DC5F00]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Waiting for authorization...
          </div>

          <p className="text-xs text-[#EEEEEE]/80">
            1. Open{" "}
            <a
              href={pendingAuth.verificationUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#DC5F00] underline"
            >
              {pendingAuth.verificationUrl}
              <ExternalLink className="h-3 w-3" />
            </a>{" "}
            in your browser.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-[#EEEEEE]/80">2. Enter code:</span>
            <code className="rounded bg-[#EEEEEE]/10 px-3 py-1.5 font-mono text-lg font-bold tracking-widest text-[#EEEEEE]">
              {pendingAuth.userCode}
            </code>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyCode}
              className="rounded-full border-subtle text-[#EEEEEE]"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
