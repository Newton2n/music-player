import { toast } from "sonner";
import type { YouTubeApiErrorPayload } from "@/types/youtube";

export class ClientApiError extends Error {
  code: YouTubeApiErrorPayload["code"];
  status: number;

  constructor(
    message: string,
    code: YouTubeApiErrorPayload["code"],
    status: number
  ) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export async function fetchApiJson<T>(
  url: string,
  options?: { silentError?: boolean }
): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    let payload: YouTubeApiErrorPayload = {
      error: `Request failed (${res.status})`,
      code: "API_ERROR",
      status: res.status,
    };
    try {
      payload = (await res.json()) as YouTubeApiErrorPayload;
    } catch {
      // Ignore parse error
    }

    if (!options?.silentError) {
      if (payload.code === "QUOTA_EXCEEDED") {
        toast.error("YouTube API quota limit reached", {
          description: payload.error,
        });
      } else if (payload.status !== 401) {
        toast.error("Failed to load from YouTube", {
          description: payload.error,
        });
      }
    }

    throw new ClientApiError(payload.error, payload.code, payload.status);
  }

  return (await res.json()) as T;
}
