# v0.26.6 post-deploy evidence index

- Captured: 2026-12-28 (JST), against production `https://rebuildup.dev`
- Deployed commit: `9af32c8f845fdbb59bca185e9cf5eb55420643ed` (tag `v0.26.6`)
- `/api/v1/health` at capture time: `version=0.26.6`
- Conditions: chromium, dsf 1, viewport 1280x900 / 390x844, full-page,
  `domcontentloaded` + font-ready + 1.2s settle. All 32 routes returned
  HTTP 200 with `overflowX=0` and zero page/console errors
  (`capture-summary.json`).
- Candidate-side evidence for the same release: `1749-shots` branch
  (`017db27ab`) — frozen candidate `41a4f95ca` attested bytes.

## Files

- `v0266-<route>-pc1280.png` / `v0266-<route>-sp390.png` — 16 surfaces
  × 2 viewports (home, about, keyboard, links, commission, stack,
  activity, contact, portfolio, portfolio-slug, projects-dotfiles, now,
  tools, design-system, privacy, admin-login)
- `v0266-tools-pomodoro-<viewport>-<state>.png` — Pomodoro operational
  states on production: initial / running / paused / after-reload /
  resumed (10 files)
- `pomodoro-verify.json` — machine verdict of the same run:
  `started / pauseDialogShown / pausedFrozen / restoredOnReload /
  stillPausedAfterReload / resumed` all `true`
- `capture-summary.json` — per-route status, height, overflow, errors
