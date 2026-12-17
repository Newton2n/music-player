# Melody Online

An audio-first, dark-mode **YouTube Music PWA** built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Zustand**, **TanStack Query**, and **Auth.js (NextAuth v5)**.

Stream official YouTube music and music videos with uninterrupted background playback, lock-screen & notification controls, a **Song | Video** toggle, and a personalized YouTube feed.

---

## Features

- **Audio-First Playback (`Song | Video`)**
  - Defaults to **Song** (audio-only) mode with album-art presentation and dominant-color tinted Now Playing background.
  - Instant **Song | Video** toggle on the Now Playing sheet and Watch page reveals the official YouTube IFrame player without interrupting playback.
- **Persistent Background Player & Lock-Screen Controls**
  - Single persistent YouTube IFrame Player mounted in the root layout (`PlayerProvider`) outside page transitions so navigation never stops playback.
  - **Media Session API** integration with cleaned `title` and `artist` metadata, 96px–512px artwork, lock-screen/notification controls (`play`, `pause`, `previoustrack`, `nexttrack`, `seekbackward`, `seekforward`, `seekto`), `positionState` sync, and a silent looping `<audio>` keep-alive element.
- **Personalized Home Feed (`/api/feed`)**
  - **Signed in:** *Listen again* (local history), *From your likes* (category 10), *New from your artists* (derived `UC` → `UU` uploads playlists, 1 quota unit per channel), *Mixes for you*, and *Your playlists*.
  - **Guest mode:** Regional *Trending Music* (`videoCategoryId=10`) and interactive **Mood Chips** (*Energize*, *Relax*, *Workout*, *Focus*, *Commute*, *Party*, *Sad*).
- **Music-Only Search & Title Cleaning**
  - Debounced search with autocomplete suggestions, filter chips (*Songs*, *Long mixes*, *Playlists*), and infinite scroll.
  - Automatically strips video noise (`(Official Video)`, `[Official Audio]`, `| Lyrics`, `- Topic`, `VEVO`) and parses `Artist - Title`.
- **Queue & Library**
  - Drag-and-drop queue reordering (`@dnd-kit`), play next, add to queue, shuffle, repeat (`off` / `all` / `one`), and `localStorage` persistence.
  - Local saved mixes, listening history, and synced YouTube Likes & Playlists.
- **PWA Ready**
  - Installable standalone web app (`manifest.webmanifest`, maskable icons `192x192` / `512x512`), custom Service Worker (`public/sw.js`) for app-shell caching, `/offline` fallback page, and an in-app Install button.
- **Desktop Keyboard Shortcuts**
  - `Space`: Play / Pause
  - `J` / `L`: Seek -10s / +10s
  - `N` / `P`: Next / Previous track
  - `M`: Mute / Unmute

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 15 (App Router, TypeScript) |
| Styling & UI | Tailwind CSS, shadcn/ui (Radix UI), Framer Motion, Lucide Icons |
| State & Data | Zustand (`persist`), TanStack Query |
| Auth | Auth.js (NextAuth v5) — Google OAuth (`youtube.readonly`) |
| Media & API | Official YouTube IFrame Player API, YouTube Data API v3 |
| PWA | Web App Manifest, Custom Service Worker (`public/sw.js`) |

---

## Project Structure

```text
├── public/
│   ├── icons/                   # 192x192 & 512x512 standard + maskable PNG icons
│   ├── manifest.webmanifest     # Standalone PWA manifest (#000000 theme)
│   └── sw.js                    # App-shell & offline fallback service worker
└── src/
    ├── auth.ts                  # Auth.js v5 Google OAuth + automatic token refresh
    ├── app/
    │   ├── api/
    │   │   ├── auth/[...nextauth]/route.ts
    │   │   ├── feed/route.ts    # Personalized Home feed endpoint
    │   │   └── youtube/         # Server-side YouTube Data API v3 route handlers
    │   ├── explore/page.tsx     # Moods & Trending Music discovery
    │   ├── library/page.tsx     # Liked songs, playlists, local mixes & history
    │   ├── offline/page.tsx     # Offline fallback page
    │   ├── playlist/[id]/page.tsx
    │   ├── queue/page.tsx       # Drag-and-drop queue manager
    │   ├── search/page.tsx      # Music search with suggestions & infinite scroll
    │   └── watch/[id]/page.tsx  # Track player & related music
    ├── components/
    │   ├── app-shell.tsx        # Slim desktop sidebar & mobile bottom nav
    │   ├── feed-row.tsx         # Horizontal snap-scrolling album rows
    │   ├── mood-chips.tsx       # Mood filter chips
    │   └── player/              # Persistent player context, MiniPlayer, NowPlayingSheet, QueueList
    ├── hooks/                   # useYouTubePlayer, useMediaSession, useKeyboardShortcuts
    ├── lib/
    │   ├── music/cleanTitle.ts  # Title/artist parser & music scorer
    │   └── youtube/feed.ts      # Quota-efficient feed builder with unstable_cache
    └── store/
        └── usePlayerStore.ts    # Persisted Zustand player & queue store
```

---

## Getting Started

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd music-player
npm install
```

### 2. Google Cloud Setup

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create/select a project.
2. Go to **APIs & Services → Library**, search for **YouTube Data API v3**, and click **Enable**.
3. Go to **APIs & Services → Credentials → + Create Credentials → API key** and copy it as `YOUTUBE_API_KEY`.
4. Go to **Google Auth Platform** (or **OAuth consent screen**):
   - **Audience:** Select **External** and add your Gmail (and any friends' Gmail addresses) under **Test users** while in Testing mode.
   - **Data access (Scopes):** Add `https://www.googleapis.com/auth/youtube.readonly`.
   - **Clients:** Create an **OAuth client ID** (**Web application**) and add Authorized redirect URIs:
     - Local: `http://localhost:3000/api/auth/callback/google`
     - Production: `https://<your-domain>/api/auth/callback/google`
   - Copy the **Client ID** (`AUTH_GOOGLE_ID`) and **Client Secret** (`AUTH_GOOGLE_SECRET`).

### 3. Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Generate `AUTH_SECRET`:

```bash
npx auth secret
```

Fill in `.env.local`:

```env
AUTH_SECRET="your-generated-auth-secret"
AUTH_TRUST_HOST="true"
AUTH_GOOGLE_ID="your-google-client-id.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="your-google-client-secret"
YOUTUBE_API_KEY="your-youtube-data-api-v3-key"
```

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

- `npm run dev` — Start development server with Turbopack
- `npm run build` — Build production bundle
- `npm run start` — Start production server
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Run ESLint

---

## Deploying to Vercel

1. Push your repository to GitHub, GitLab, or Bitbucket.
2. Import the project in [Vercel](https://vercel.com/).
3. Add all environment variables (`AUTH_SECRET`, `AUTH_TRUST_HOST=true`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `YOUTUBE_API_KEY`) in **Project Settings → Environment Variables**.
4. Add `https://<your-vercel-domain>/api/auth/callback/google` to your Google OAuth Client's **Authorized redirect URIs**.
5. Deploy. HTTPS is automatically enabled for Service Worker, PWA installability, and Media Session support.

---

## Compliance & Playback Notes

- Playback uses **only** the official YouTube IFrame Player API. No audio/video streams are extracted, downloaded, or proxied, and ads are never blocked or altered.
- YouTube Data API v3 provides 10,000 free quota units/day per project; playback via the IFrame Player consumes 0 quota units.

---

## Connect YouTube (Personalized Feed & Autoplay)

Because the official YouTube Data API v3 does not expose a personalized Home feed or related-tracks endpoint, Melody Online uses the server-side `youtubei.js` InnerTube client for `/api/home` and `/api/next` (controlled by `FEED_SOURCE=innertube|official` in `.env.local`).

1. Open **Settings** (`/settings`) and click **Connect YouTube**.
2. Melody Online starts a Google TV OAuth device-code flow (`POST /api/innertube/auth/start`) and displays a short code and verification URL.
3. Open the verification URL in your browser, enter the code, and approve access.
4. The app polls `POST /api/innertube/auth/poll` until complete, then encrypts the resulting OAuth tokens with AES-GCM (key derived from `AUTH_SECRET`) and stores them in an `httpOnly`, `sameSite=lax` cookie (`mt_yt_oauth`).
5. **Note:** Auth.js Google login is used for app identity and official Data API library access; its tokens do not work with InnerTube, which is why the separate **Connect YouTube** flow is required.

### Terms of Service Notice

- `youtubei.js` uses YouTube's unofficial InnerTube API, which is not officially supported by Google and may break without notice or carry ToS/account risk if abused.
- If InnerTube fails or `FEED_SOURCE=official` is set, `/api/home` automatically falls back to the official YouTube Data API v3 regional trending music endpoint.
