export type MediaKind = "video" | "playlist" | "channel";

export interface MediaThumbnails {
  default?: string;
  medium?: string;
  high?: string;
  standard?: string;
  maxres?: string;
}

export interface MediaItem {
  id: string;
  kind: "video";
  title: string;
  channelId: string;
  channelTitle: string;
  description: string;
  publishedAt: string;
  thumbnail: string;
  thumbnails: MediaThumbnails;
  duration?: string;
  durationSeconds?: number;
  viewCount?: string;
  likeCount?: string;
}

export interface PlaylistSummary {
  id: string;
  kind: "playlist";
  title: string;
  channelId: string;
  channelTitle: string;
  description: string;
  thumbnail: string;
  itemCount: number;
  publishedAt: string;
}

export interface SubscriptionSummary {
  id: string;
  channelId: string;
  title: string;
  description: string;
  thumbnail: string;
}

export interface SearchPageResult {
  items: (MediaItem | PlaylistSummary)[];
  nextPageToken: string | null;
}

export interface VideoDetailsResponse {
  video: MediaItem;
  related: MediaItem[];
}

export interface YouTubeApiErrorPayload {
  error: string;
  code: "QUOTA_EXCEEDED" | "UNAUTHORIZED" | "NOT_FOUND" | "API_ERROR";
  status: number;
}
