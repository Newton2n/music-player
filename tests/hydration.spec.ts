import { expect, test, type Browser, type ConsoleMessage, type Page } from "@playwright/test";

const ROUTES = ["/", "/search", "/library", "/queue"] as const;
const STORAGE_KEY = "melody-online-player-v1";
const HYDRATION_PATTERN = /Hydration|did not match|hydrat/i;

const SAMPLE_TRACK = {
  id: "dQw4w9WgXcQ",
  title: "Seeded Song",
  artist: "Seeded Artist",
  channelTitle: "Seeded Channel",
  thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
  thumbnails: {
    default: "https://i.ytimg.com/vi/dQw4w9WgXcQ/default.jpg",
    medium: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
    high: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
  },
  durationSeconds: 213,
};

const QUEUED_TRACK = {
  ...SAMPLE_TRACK,
  id: "9bZkp7q19f0",
  title: "Queued Song",
  thumbnail: "https://i.ytimg.com/vi/9bZkp7q19f0/hqdefault.jpg",
};

const SEEDED_STATE = {
  state: {
    current: SAMPLE_TRACK,
    history: [SAMPLE_TRACK],
    userQueue: [QUEUED_TRACK],
    autoplayQueue: [],
    playedIds: [SAMPLE_TRACK.id],
    likedIds: [SAMPLE_TRACK.id],
    recentSearches: ["seeded query"],
    autoplay: false,
    hasPlayedOnce: true,
    volume: 42,
    isMuted: true,
    repeat: "all",
    shuffle: true,
    mode: "audio",
    defaultAudioOnly: false,
    localPlaylists: [
      {
        id: "favorites",
        name: "Saved Mix",
        items: [SAMPLE_TRACK],
      },
    ],
  },
  version: 0,
};

function trackHydrationMessages(page: Page): string[] {
  const messages: string[] = [];

  const remember = (message: ConsoleMessage) => {
    const text = message.text();
    if (HYDRATION_PATTERN.test(text)) {
      messages.push(`[console.${message.type()}] ${text}`);
    }
  };

  page.on("console", remember);
  page.on("pageerror", (error) => {
    if (HYDRATION_PATTERN.test(error.message)) {
      messages.push(`[pageerror] ${error.message}`);
    }
  });

  return messages;
}

async function visitRoutes(page: Page) {
  for (const route of ROUTES) {
    await page.goto(route, { waitUntil: "load" });
    await page.waitForTimeout(1200);
  }
}

async function createFreshPage(browser: Browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  return { context, page };
}

test.describe("production hydration smoke test", () => {
  test("fresh profile has zero hydration warnings on core routes", async ({
    browser,
  }) => {
    const { context, page } = await createFreshPage(browser);
    const messages = trackHydrationMessages(page);

    try {
      await visitRoutes(page);
      expect(messages, messages.join("\n\n")).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test("saved queue/history profile and Now Playing sheet have zero hydration warnings", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    // Keep the test deterministic: block the third-party YouTube player so a
    // playback error in headless Chromium cannot skip to the next queued track.
    await context.route("https://www.youtube.com/**", (route) => route.abort());
    await context.addInitScript(
      ({ key, state }) => {
        if (!window.localStorage.getItem(key)) {
          window.localStorage.setItem(key, JSON.stringify(state));
        }
      },
      { key: STORAGE_KEY, state: SEEDED_STATE }
    );
    const page = await context.newPage();
    const messages = trackHydrationMessages(page);

    try {
      await visitRoutes(page);

      // Hydrated persisted UI should be present and the Now Playing sheet
      // should open without producing hydration warnings.
      await page.goto("/", { waitUntil: "load" });
      const openNowPlaying = page.getByRole("button", {
        name: "Open Now Playing",
      });
      await expect(openNowPlaying).toBeVisible();
      await openNowPlaying.click();
      await expect(
        page.getByRole("dialog", { name: "Now Playing" })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: SAMPLE_TRACK.title })
      ).toBeVisible();
      await page.waitForTimeout(500);

      expect(messages, messages.join("\n\n")).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
