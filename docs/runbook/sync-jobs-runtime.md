# Sync jobs runtime checkout (Issue #1394)

The three operator-machine sync jobs — `dev.rebuildup.my-web-2026-github-stats`,
`dev.rebuildup.my-web-2026-github-activity`, and
`dev.rebuildup.my-web-2026-discord-presence` — must run from a **dedicated
operational checkout**, never from a development worktree.

## Why

Until v0.19.0 the launchd plists ran `cd /Users/rebui/work/my-web-2026` —
the developer's main checkout. When that worktree's `node_modules` was
incomplete (branch switch / partial install), discord-presence failed for
~7 hours with `ERR_MODULE_NOT_FOUND: discord.js`. Development worktrees
change branches, get cleaned up, and share mutable `node_modules`; none of
that may be able to break the feeds.

## Layout

- Path: `/Users/rebui/work/my-web-2026-ops`
- Type: standalone `git clone` of
  `https://github.com/rebuildup/my-web-2026.git` — **not** a worktree of
  the dev checkout, so worktree add/remove/prune cannot touch it.
- Checkout: pinned to a **release tag** (currently `v0.19.0`), detached
  HEAD. It only moves when an operator deliberately updates it.
- Dependencies: `pnpm install --frozen-lockfile` inside the ops checkout.
  Submodules are not needed (sync scripts read `scripts/` and
  `src/vendor/` only) and are not initialised.

## Job contract

Each plist must:

- `cd /Users/rebui/work/my-web-2026-ops` (or set `WorkingDirectory` to it)
- run the same `infisical run --env=dev --path=/feeds/<name> -- node
  scripts/sync-<name>.mjs [--push]` command documented in the per-feed
  runbooks (`github-stats-sync.md`, `github-activity-sync.md`,
  `discord-presence.md`)
- keep its existing log paths (`/tmp/my-web-2026-*.log`)

## Updating the ops checkout

After a release that changes sync scripts or their dependencies,
stop the jobs FIRST — between `git checkout` and a successful
`pnpm install` the tree is new-source/old-`node_modules`, and a job
that fires in that window fails with `ERR_MODULE_NOT_FOUND` (the
v0.19.0-era outage mode). `StartCalendarInterval` jobs do not retry
until their next scheduled slot:

```sh
cd /Users/rebui/work/my-web-2026-ops
# 1. stop every job that runs from this checkout
git fetch --tags
for job in discord-presence github-activity github-stats; do
  launchctl bootout "gui/$(id -u)/dev.rebuildup.my-web-2026-$job" 2>/dev/null || true
done
# 2. move the pin and rebuild dependencies while nothing can launch
git checkout vX.Y.Z          # the new release tag
pnpm install --frozen-lockfile
# 3. only after install succeeds, re-register the jobs
for job in discord-presence github-activity github-stats; do
  launchctl bootstrap "gui/$(id -u)" "$HOME/Library/LaunchAgents/dev.rebuildup.my-web-2026-$job.plist"
done
```

If `pnpm install` fails, leave the jobs stopped — a half-installed
tree is worse than a stale one. The checkout stays on the previous
tag until the operator retries; that is the point of pinning: a
missed update degrades freshness of *script logic*, never
availability of *dependencies*.

For a dependency-free change (docs, unrelated src), steps 1 and 3
can be skipped — `git checkout` alone cannot break `node_modules`.

## Verifying

- `launchctl print gui/$(id -u)/dev.rebuildup.my-web-2026-<job>` shows
  the registration and its `last exit code`. Note that
  `discord-presence` is a long-running `KeepAlive` job while
  `github-activity` / `github-stats` are one-shot
  `StartCalendarInterval` jobs — between their scheduled slots a
  MISSING process is the normal state, not a failure. For the
  one-shot jobs verify the registration exists and the last exit
  code is `0`, not that a process is alive.
- `GET /api/v1/github-profile/snapshot-health` reports every smoke-critical
  source `fresh` (asserted daily by prod-smoke).
- `/tmp/my-web-2026-<job>.log` shows normal `pushed` lines, not
  `ERR_MODULE_NOT_FOUND`.

## Failure modes

- **`ERR_MODULE_NOT_FOUND` / dependency errors**: the ops checkout's
  `node_modules` is broken — rerun `pnpm install --frozen-lockfile` there.
  Do **not** point the plist back at a dev checkout; that reintroduces the
  original defect.
- **Stale script logic**: the ops checkout is behind the latest release —
  run the update procedure above.
- **Checkout deleted**: recreate per "Layout" — clone, checkout the latest
  tag, install, reload the plists.
