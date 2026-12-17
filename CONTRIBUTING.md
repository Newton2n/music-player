# Contributing to Melody Online

## Hydration safety rules

> **Never read `window`, `localStorage`, `sessionStorage`, `navigator`, `matchMedia`, `Date.now`, `new Date()`, or `Math.random()` during render.**

Server HTML and the first client render must be byte-for-byte identical. Follow these rules when adding UI:

- **Browser-only values:** Read them in `useEffect` (or an event handler), or use `useMounted()` / `<ClientOnly fallback={...}>` from `src/hooks/useMounted.ts` and `src/components/client-only.tsx`. Always render a deterministic placeholder first.
- **Persisted Zustand state:** The player store uses `skipHydration: true`. Rehydration runs once in `StoreHydrator` inside `Providers`. Any component that renders persisted state (current track, queue, history, liked ids, recent searches, settings) must gate it with `useHydrated()` from `src/hooks/useHydrated.ts` and render a layout-matching skeleton/default until hydrated.
- **IDs:** Use React's `useId()` (Radix/shadcn components already do). Never generate IDs or ARIA attributes with `Math.random()`.
- **Auth state:** The root layout reads the session with `auth()` and passes it to `SessionProvider session={session}`. Do not branch on a session that only exists after a client-side fetch.
- **Responsive layout:** Prefer Tailwind responsive classes (`hidden md:block`, `xl:*`) over JS `matchMedia` checks that change the rendered tree. Use media queries in JS only for behavior after mount.
- **Theme:** The app is dark-only. Do not add `next-themes`, theme providers, or inline theme scripts. `<html>` is statically `className="dark"` with `colorScheme: "dark"`.
- **Formatting:** Use fixed-locale formatters (`"en-US"`), for example `formatDuration` / `formatCompactNumber` in `src/lib/utils.ts`. Compute relative dates/times only after mount.
- **Invalid HTML:** Do not nest interactive elements (`<button>` inside `<button>`, `<a>` inside `<a>`, `<a>` wrapping `<button>`) or block elements inside `<p>`/`<span>`. A card `<Link>` must not contain an overflow menu button.
- **Third-party/browser APIs:** Load scripts (YouTube IFrame API), register service workers, listen for `beforeinstallprompt`, and access `navigator.mediaSession` only inside effects. Keep SSR markup consistent.
- **Verification:** Run `npm run typecheck`, `npm run build`, and `npm run test:hydration` before opening a PR. The Playwright hydration test fails on any console message containing "Hydration", "did not match", or "hydrat".
