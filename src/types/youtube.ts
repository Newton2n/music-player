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
  rawTitle?: string;
  artist: string;
  channelId: string;
  channelTitle: string;
  description: string;
  publishedAt: string;
  thumbnail: string;
  thumbnails: MediaThumbnails;
  categoryId?: string;
  duration?: string;
  durationSeconds?: number;
  viewCount?: string;
  likeCount?: string;
}

export type Track = MediaItem;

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

export interface FeedChip {
  label: string;
  isSelected: boolean;
}

export interface FeedSection {
  id: string;
  title: string;
  items: Track[];
  playlists?: PlaylistSummary[];
}

export interface HomeFeedResponse {
  source: "innertube" | "official";
  isPersonalized: boolean;
  isConnected: boolean;
  fallbackReason?: string;
  chips: FeedChip[];
  sections: FeedSection[];
  hasContinuation: boolean;
  continuationIndex: number;
}

export interface UpNextResponse {
  source: "innertube" | "official";
  items: Track[];
}

export interface YouTubeApiErrorPayload {
  error: string;
  code: "QUOTA_EXCEEDED" | "UNAUTHORIZED" | "NOT_FOUND" | "API_ERROR";
  status: number;
}
