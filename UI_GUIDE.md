# Melody Online — UI & Design System Guide

This guide documents the single source of truth for colors, typography, spacing, components, and interaction rules in **Melody Online**.

---

## 1. Color Palette & Accent Rules

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--color-bg` | `#000000` | App background, splash, PWA `theme_color` & `background_color` |
| `--color-fg` | `#EEEEEE` | Primary text, icons, wordmark |
| `--text-muted` | `rgba(238, 238, 238, 0.6)` | Secondary text, artists, timestamps |
| `--surface-6` | `rgba(238, 238, 238, 0.06)` | Cards, list rows, input backgrounds |
| `--surface-10` | `rgba(238, 238, 238, 0.10)` | Subtle dividers (`border-subtle`), active nav items |
| `--surface-14` | `rgba(238, 238, 238, 0.14)` | Borders, slider track, scrollbar thumb |
| `--color-primary` | `#CF0A0A` | **Primary CTA only**: Play button, progress fill, active mobile nav indicator, key CTAs |
| `--color-secondary` | `#DC5F00` | Hover states, selected mood/filter chips, active toggles, focus rings (`:focus-visible`) |

**Strict rules:**
- Never use `#CF0A0A` for body text or large surfaces.
- Never place red text on `#000000` below 4.5:1 contrast; use `#EEEEEE` on `#CF0A0A` or `#EEEEEE` on `#000000`.
- Elevation is flat: use `border-subtle` (`rgba(238, 238, 238, 0.10)`) instead of drop shadows.

---

## 2. Typography, Spacing & Radii

- **Font**: `Inter` (`--font-inter`), sizes `12px / 14px / 16px / 20px / 28px / 36px`.
- **Spacing**: 4px base scale (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`).
- **Radii**:
  - Artwork & cards: `rounded-lg` (`8px`)
  - Chips, buttons & inputs: `rounded-full`
  - Bottom sheets: `rounded-t-3xl` (`24px`)
- **Motion**:
  - Durations: `150ms` (page fade, press feedback), `250ms` (sheets), `350ms` (panels)
  - Easing: `cubic-bezier(0.2, 0.8, 0.2, 1)`
  - `prefers-reduced-motion` disables slide/scale animations and preserves opacity fades.

---

## 3. Shared Components

- `Logo` (`src/components/Logo.tsx`) — Brand mark + `"Melody Online"` wordmark (wordmark hides on small screens).
- `Button` (`src/components/ui/button.tsx`) & `IconButton` (`src/components/ui/icon-button.tsx`) — Minimum `44×44px` touch target, `active:scale-[0.97]`, `#DC5F00` focus ring, required `aria-label` on icon buttons.
- `Slider` (`src/components/ui/slider.tsx`) — `44px` touch wrapper, `#CF0A0A` progress fill, `valueText` for `aria-valuetext`.
- `MoodChips` (`src/components/mood-chips.tsx`) — Sticky filter chips (`#DC5F00` when selected).
- `FeedRow` (`src/components/feed-row.tsx`) — Horizontal scroll-snap shelf with peek of next card and 3-dot overflow menu.
- `VideoCard` / `PlaylistCard` (`src/components/media-card.tsx`) — Single primary tap target + 3-dot overflow menu (Play next, Add to queue, Save to playlist, Go to artist, Share).
- `EmptyState` (`src/components/ui/empty-state.tsx`) — Icon, short title, one-line explanation, optional CTA.
- `ErrorState` (`src/components/ui/error-state.tsx`) — `role="alert"` container with Retry button.

---

## 4. Layout, Accessibility & PWA Rules

- Use `100dvh` (`min-h-[100dvh]`), never `100vh`.
- Respect `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` on fixed headers, bottom nav (`56px`), and sheets.
- Mobile scroll area pads the bottom by mini player + bottom nav + safe area so content is never covered.
- On `xl:` (`>=1280px`), Now Playing docks on the right (`380px`).
- All inputs use `font-size: 16px` minimum to prevent iOS auto-zoom; `touch-action: manipulation` prevents double-tap zoom; `overscroll-behavior-y: contain` prevents browser pull-to-refresh conflicts.
- `next/image` uses `priority` only on the first visible row (`isPriorityRow`).
- Now Playing, Queue, and Connect YouTube settings are lazy-loaded via `next/dynamic`.
