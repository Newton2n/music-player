export interface CleanedTrackMeta {
  title: string;
  artist: string;
}

const NOISE_PATTERNS: RegExp[] = [
  /\s*[\(\[]\s*official\s*(music\s*)?(video|audio|lyric\s*video|lyrics|visualizer|hd|4k|mv)\s*[\)\]]/gi,
  /\s*[\(\[]\s*(lyric\s*video|lyrics|audio\s*only|official|explicit|clean|remastered(\s*\d{4})?|hd|4k|hq|live)\s*[\)\]]/gi,
  /\s*\|\s*(official\s*(music\s*)?(video|audio)|lyrics?|hd|4k).*$/gi,
  /\s*\/\/\s*official\s*(music\s*)?(video|audio).*$/gi,
];

export function cleanChannelName(channelTitle: string): string {
  return channelTitle
    .replace(/\s*-\s*Topic$/i, "")
    .replace(/\s*VEVO$/i, "")
    .trim();
}

export function cleanTrackTitle(
  rawTitle: string,
  channelTitle: string
): CleanedTrackMeta {
  let cleaned = rawTitle.trim();

  for (const pattern of NOISE_PATTERNS) {
    cleaned = cleaned.replace(pattern, "");
  }

  cleaned = cleaned.replace(/\s{2,}/g, " ").trim();

  const fallbackArtist = cleanChannelName(channelTitle) || "Unknown Artist";

  // Try parsing "Artist - Title"
  const dashMatch = cleaned.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (dashMatch) {
    const parsedArtist = dashMatch[1].trim();
    const parsedTitle = dashMatch[2].trim();
    if (parsedArtist.length > 0 && parsedTitle.length > 0) {
      return {
        artist: parsedArtist,
        title: parsedTitle,
      };
    }
  }

  return {
    artist: fallbackArtist,
    title: cleaned || rawTitle,
  };
}

export function scoreMusicTrack(
  rawTitle: string,
  channelTitle: string
): number {
  let score = 0;
  if (/-\s*Topic$/i.test(channelTitle)) score += 4;
  if (/vevo$/i.test(channelTitle)) score += 2;
  if (/official\s*audio/i.test(rawTitle)) score += 3;
  if (/official\s*music\s*video/i.test(rawTitle)) score += 2;
  if (/lyric/i.test(rawTitle)) score += 1;
  return score;
}
