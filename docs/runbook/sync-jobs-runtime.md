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

```
/Users/rebui/work/my-web-2026-ops/
  releases/
    v0.19.0/          # standalone clone at the tag + its own node_modules
    v0.20.0/          # prepared the same way before it is ever activated
  current -> releases/v0.20.0   # the ONLY path the jobs ever see
```

- Each entry under `releases/` is a standalone `git clone` of
  `https://github.com/rebuildup/my-web-2026.git` checked out at a
  **release tag** (detached HEAD) — **not** a worktree of the dev
  checkout, so worktree add/remove/prune cannot touch it.
- `current` is a symlink. It is the single source of truth for "which
  release the jobs run". Jobs resolve it when they start; a running
  process keeps the release directory it already resolved, so flipping
  the link never disturbs a live job.
- Dependencies: `pnpm install --frozen-lockfile` inside each release
  directory, **before** that directory is ever activated. Submodules are
  not needed (sync scripts read `scripts/` and `src/vendor/` only) and
  are not initialised.

## Job contract

Each plist must:

- `cd /Users/rebui/work/my-web-2026-ops/current` (or set
  `WorkingDirectory` to it) — never a `releases/<tag>` path directly,
  so a release flip does not require editing plists.
- run the same `infisical run --env=dev --path=/feeds/<name> -- node
  scripts/sync-<name>.mjs [--push]` command documented in the per-feed
  runbooks (`github-stats-sync.md`, `github-activity-sync.md`,
  `discord-presence.md`)
- keep its existing log paths (`/tmp/my-web-2026-*.log`)

## Updating the ops checkout

The invariant: **`current` only ever points at a release directory whose
clone AND `pnpm install --frozen-lockfile` both completed.** A failed
update leaves `current` — and therefore every running and future job —
on the previous known-good release. No job needs to be stopped at any
point; there is no new-source/old-`node_modules` window because the new
tree is built in its own directory.

```sh
OPS=/Users/rebui/work/my-web-2026-ops
TAG=vX.Y.Z

# 1. prepare the new release in its own directory (current untouched)
git clone --branch "$TAG" --depth 1 \
  https://github.com/rebuildup/my-web-2026.git "$OPS/releases/$TAG"
cd "$OPS/releases/$TAG"
pnpm install --frozen-lockfile

# 2. smoke-verify the prepared tree before activating it.
#    A dependency-resolution probe catches a broken install without
#    touching production data:
node --input-type=module -e "await import('discord.js')" \
  || { echo "prepared release failed smoke check — aborting"; exit 1; }

# 3. atomic flip: build the link under a temp name, then rename over
#    `current`. rename(2) is atomic, so `current` is never dangling
#    or half-written.
ln -s "releases/$TAG" "$OPS/current.tmp"
mv -h "$OPS/current.tmp" "$OPS/current"   # or: mv -f where -h unsupported
readlink "$OPS/current"                  # expect: releases/$TAG

# 4. restart the long-running daemon so it picks up the new release.
#    One-shot jobs pick it up automatically at their next scheduled
#    slot — no action needed for them.
launchctl kickstart -k "gui/$(id -u)/dev.rebuildup.my-web-2026-discord-presence"
```

If step 1 or 2 fails, **stop there**: `current` still points at the
previous release, every job keeps running it, and `releases/$TAG/` can
simply be deleted and retried. If step 4's kickstart fails, the daemon
keeps running the previous release — degraded freshness of *script
logic*, never loss of *availability*.

### Rolling back

```sh
ln -s "releases/vPREV" "$OPS/current.tmp"
mv -h "$OPS/current.tmp" "$OPS/current"
launchctl kickstart -k "gui/$(id -u)/dev.rebuildup.my-web-2026-discord-presence"
```

Old release directories are kept until the next successful update is
verified, so rollback is always one symlink flip away.

## Verifying

- `readlink /Users/rebui/work/my-web-2026-ops/current` shows the
  activated release.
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

- **`ERR_MODULE_NOT_FOUND` / dependency errors**: a release directory's
  `node_modules` is broken — it should never have been activated; if it
  was, flip `current` back per "Rolling back" and rerun
  `pnpm install --frozen-lockfile` inside a fresh `releases/<tag>`
  clone. Do **not** point the plist back at a dev checkout; that
  reintroduces the original defect.
- **Stale script logic**: `current` is behind the latest release — run
  the update procedure above.
- **`current` missing or dangling**: recreate it per "Layout" —
  `ln -s releases/<known-good-tag> current` — then verify the jobs.
- **Whole `my-web-2026-ops` tree lost**: recreate per "Layout" —
  clone each needed tag under `releases/`, install, point `current` at
  the newest verified one, reload the plists.
