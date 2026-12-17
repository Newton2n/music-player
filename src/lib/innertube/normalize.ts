import "server-only";
import { cleanChannelName, cleanTrackTitle } from "@/lib/music/cleanTitle";
import type {
  FeedChip,
  FeedSection,
  MediaThumbnails,
  PlaylistSummary,
  Track,
} from "@/types/youtube";

interface RawThumbnail {
  url?: string;
  width?: number;
  height?: number;
}

function buildThumbnailMap(
  thumbnails: RawThumbnail[] | undefined,
  videoId?: string
): { best: string; map: MediaThumbnails } {
  const sorted = [...(thumbnails ?? [])]
    .filter((t) => Boolean(t?.url))
    .sort((a, b) => (b.width ?? 0) - (a.width ?? 0));

  const largest = sorted[0]?.url;
  const smallest = sorted[sorted.length - 1]?.url;
  const ytFallback = videoId
    ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
    : "/icons/icon-512.png";

  const best = largest ?? ytFallback;
  return {
    best,
    map: {
      default: smallest ?? best,
      medium: sorted[Math.min(1, sorted.length - 1)]?.url ?? best,
      high: largest ?? best,
      standard: largest ?? best,
      maxres: videoId
        ? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
        : largest,
    },
  };
}

function parseDurationText(text?: string): number | undefined {
  if (!text) return undefined;
  const parts = text.split(":").map((n) => Number.parseInt(n, 10));
  if (parts.some((n) => Number.isNaN(n))) return undefined;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return undefined;
}

function extractVideoIdFromEndpoint(endpoint: unknown): string | undefined {
  if (!endpoint || typeof endpoint !== "object") return undefined;
  const ep = endpoint as {
    payload?: { videoId?: string };
    metadata?: { api_url?: string };
  };
  return ep.payload?.videoId;
}

function extractPlaylistIdFromEndpoint(endpoint: unknown): string | undefined {
  if (!endpoint || typeof endpoint !== "object") return undefined;
  const ep = endpoint as {
    payload?: { browseId?: string; playlistId?: string };
  };
  const browseId = ep.payload?.browseId;
  if (ep.payload?.playlistId) return ep.payload.playlistId;
  if (browseId?.startsWith("VL")) return browseId.slice(2);
  return undefined;
}

const NON_MUSIC_TYPES = new Set(["non_music_track", "podcast_show", "episode"]);

export function normalizeMusicNode(node: unknown): Track | PlaylistSummary | null {
  try {
    if (!node || typeof node !== "object") return null;
    const item = node as Record<string, unknown>;
    const itemType = typeof item.item_type === "string" ? item.item_type : "";
    if (NON_MUSIC_TYPES.has(itemType)) return null;

    const videoId =
      (typeof item.id === "string" && item.id.length === 11 ? item.id : undefined) ??
      (typeof item.video_id === "string" ? item.video_id : undefined) ??
      extractVideoIdFromEndpoint(item.endpoint);

    // Playlist / Album card in MusicTwoRowItem
    if (
      !videoId &&
      (itemType === "playlist" || itemType === "album")
    ) {
      const playlistId =
        extractPlaylistIdFromEndpoint(item.endpoint) ??
        (typeof item.id === "string" ? item.id : undefined);
      if (!playlistId) return null;

      const titleObj = item.title as { toString?: () => string; text?: string } | string | undefined;
      const title =
        typeof titleObj === "string"
          ? titleObj
          : titleObj?.text ?? titleObj?.toString?.() ?? "Playlist";
      const subtitleObj = item.subtitle as { toString?: () => string; text?: string } | undefined;
      const channelTitle = subtitleObj?.text ?? subtitleObj?.toString?.() ?? "YouTube Music";
      const rawThumbs = Array.isArray(item.thumbnail)
        ? (item.thumbnail as RawThumbnail[])
        : (item.thumbnail as { contents?: RawThumbnail[] } | undefined)?.contents;
      const { best } = buildThumbnailMap(rawThumbs);

      return {
        id: playlistId,
        kind: "playlist",
        title,
        channelId: "",
        channelTitle,
        description: "",
        thumbnail: best,
        itemCount: Number.parseInt(String(item.item_count ?? "0"), 10) || 0,
        publishedAt: "",
      };
    }

    if (!videoId) return null;

    const rawTitleObj = item.title as { toString?: () => string; text?: string } | string | undefined;
    const rawTitle =
      typeof rawTitleObj === "string"
        ? rawTitleObj
        : rawTitleObj?.text ?? rawTitleObj?.toString?.() ?? "";
    if (!rawTitle || rawTitle === "[Deleted video]" || rawTitle === "[Private video]") {
      return null;
    }

    const artists = Array.isArray(item.artists)
      ? (item.artists as Array<{ name?: string; channel_id?: string }>)
      : [];
    const author = item.author as { name?: string; channel_id?: string } | string | undefined;
    const subtitleObj = item.subtitle as { text?: string; toString?: () => string } | undefined;

    let rawChannel =
      artists.map((a) => a.name).filter(Boolean).join(", ") ||
      (typeof author === "string" ? author : author?.name) ||
      "";

    if (!rawChannel && subtitleObj) {
      const subText = subtitleObj.text ?? subtitleObj.toString?.() ?? "";
      rawChannel = subText.split("•")[0]?.trim() ?? "";
    }

    const channelId =
      artists[0]?.channel_id ??
      (typeof author === "object" ? author?.channel_id : undefined) ??
      "";

    const channelTitle = cleanChannelName(rawChannel || "YouTube Music");
    const cleaned = cleanTrackTitle(rawTitle, channelTitle);

    const rawThumbs = Array.isArray(item.thumbnail)
      ? (item.thumbnail as RawThumbnail[])
      : Array.isArray(item.thumbnails)
      ? (item.thumbnails as RawThumbnail[])
      : (item.thumbnail as { contents?: RawThumbnail[] } | undefined)?.contents;
    const { best, map } = buildThumbnailMap(rawThumbs, videoId);

    const durationObj = item.duration as { text?: string; seconds?: number } | undefined;
    const durationSeconds =
      typeof durationObj?.seconds === "number" && durationObj.seconds > 0
        ? durationObj.seconds
        : parseDurationText(durationObj?.text);

    return {
      id: videoId,
      kind: "video",
      title: cleaned.title,
      rawTitle,
      artist: cleaned.artist,
      channelId,
      channelTitle,
      description: "",
      publishedAt: "",
      thumbnail: best,
      thumbnails: map,
      duration: durationObj?.text,
      durationSeconds,
    };
  } catch (err) {
    console.error("[innertube/normalize] Failed to normalize music node:", err);
    return null;
  }
}

export function normalizeHomeFeed(
  feed: unknown,
  sectionOffset = 0
): {
  sections: FeedSection[];
  chips: FeedChip[];
  hasContinuation: boolean;
} {
  const sections: FeedSection[] = [];
  const chips: FeedChip[] = [];

  try {
    const f = feed as {
      sections?: Array<{
        type?: string;
        header?: {
          title?: { text?: string; toString?: () => string };
        };
        contents?: unknown[];
      }>;
      header?: {
        chips?: Array<{
          text?: string;
          is_selected?: boolean;
        }>;
      };
      has_continuation?: boolean;
    };

    if (Array.isArray(f?.header?.chips)) {
      for (const chip of f.header.chips) {
        if (chip?.text) {
          chips.push({
            label: chip.text,
            isSelected: Boolean(chip.is_selected),
          });
        }
      }
    }

    const rawSections = Array.isArray(f?.sections) ? f.sections : [];
    rawSections.forEach((shelf, idx) => {
      try {
        const title =
          shelf?.header?.title?.text ??
          shelf?.header?.title?.toString?.() ??
          "";
        if (!title) return;

        const contents = Array.isArray(shelf.contents) ? shelf.contents : [];
        const items: Track[] = [];
        const playlists: PlaylistSummary[] = [];

        for (const node of contents) {
          const normalized = normalizeMusicNode(node);
          if (!normalized) continue;
          if (normalized.kind === "video") {
            items.push(normalized);
          } else if (normalized.kind === "playlist") {
            playlists.push(normalized);
          }
        }

        if (items.length > 0 || playlists.length > 0) {
          sections.push({
            id: `shelf-${sectionOffset + idx}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
            title,
            items,
            playlists: playlists.length > 0 ? playlists : undefined,
          });
        }
      } catch (err) {
        console.error("[innertube/normalize] Failed to normalize shelf:", err);
      }
    });

    return {
      sections,
      chips,
      hasContinuation: Boolean(f?.has_continuation),
    };
  } catch (err) {
    console.error("[innertube/normalize] Failed to normalize home feed:", err);
    return { sections: [], chips: [], hasContinuation: false };
  }
}

export function normalizeUpNextPanel(panel: unknown): Track[] {
  const tracks: Track[] = [];
  try {
    const p = panel as {
      contents?: Array<Record<string, unknown>>;
    };
    const contents = Array.isArray(p?.contents) ? p.contents : [];

    for (const rawEntry of contents) {
      try {
        const entry =
          rawEntry.type === "PlaylistPanelVideoWrapper" && rawEntry.primary
            ? (rawEntry.primary as Record<string, unknown>)
            : rawEntry;

        const normalized = normalizeMusicNode(entry);
        if (normalized && normalized.kind === "video") {
          tracks.push(normalized);
        }
      } catch (err) {
        console.error("[innertube/normalize] Failed to normalize up-next item:", err);
      }
    }
  } catch (err) {
    console.error("[innertube/normalize] Failed to normalize up-next panel:", err);
  }
  return tracks;
}

export function normalizeWatchNextFeed(watchNextFeed: unknown): Track[] {
  const tracks: Track[] = [];
  try {
    if (!Array.isArray(watchNextFeed)) return tracks;
    for (const node of watchNextFeed) {
      if (!node || typeof node !== "object") continue;
      const n = node as Record<string, unknown>;
      const videoId =
        typeof n.id === "string"
          ? n.id
          : typeof n.video_id === "string"
          ? n.video_id
          : undefined;
      if (!videoId) continue;

      const titleObj = n.title as { text?: string; toString?: () => string } | string | undefined;
      const rawTitle =
        typeof titleObj === "string"
          ? titleObj
          : titleObj?.text ?? titleObj?.toString?.() ?? "";
      if (!rawTitle) continue;

      // Filter out obvious non-music long-form videos (> 15 min) in generic watch-next fallback
      const durationObj = n.duration as { seconds?: number; text?: string } | undefined;
      if (durationObj?.seconds && durationObj.seconds > 900) continue;

      const authorObj = n.author as { name?: string; id?: string } | undefined;
      const channelTitle = cleanChannelName(authorObj?.name ?? "YouTube");
      const cleaned = cleanTrackTitle(rawTitle, channelTitle);
      const rawThumbs = Array.isArray(n.thumbnails)
        ? (n.thumbnails as RawThumbnail[])
        : undefined;
      const { best, map } = buildThumbnailMap(rawThumbs, videoId);

      tracks.push({
        id: videoId,
        kind: "video",
        title: cleaned.title,
        rawTitle,
        artist: cleaned.artist,
        channelId: authorObj?.id ?? "",
        channelTitle,
        description: "",
        publishedAt: "",
        thumbnail: best,
        thumbnails: map,
        duration: durationObj?.text,
        durationSeconds: durationObj?.seconds,
      });
    }
  } catch (err) {
    console.error("[innertube/normalize] Failed to normalize watch-next feed:", err);
  }
  return tracks;
}
