# 1610 cover-repair evidence — post-curation D1 state (SHA-bound)

## What these show

Per-work card captures from `/portfolio` on the **1597 PR tree**
(implementation HEAD at capture time, see meta JSON `capturedAt`), with
the reviewed snapshot's cover curation **applied to the local D1** via
the new `cover-curation` repair (commit `d6abfbd4d`, dry-run → apply
124 statements, post-check clean). This is the "実D1優先規則で出る"
proof the audit required: the read-time merge keeps the D1-curated
cover, so the curation must land in D1 — after which:

- `ac-test` — the repaired badge screenshot cover (`8e352078…`) renders;
  the borrowed old cover (`68e61e9c…`) is demoted to media.
- `homura` — the curated frame (`media_1763979419960_eivupgusy…`) renders.
- `kosen-fes2025` / `kakumei` — covers follow the reviewed snapshot.

Capture conditions: dev server inside the 1597 worktree (local D1/R2
state), Playwright chromium 1280px viewport, images awaited with
naturalWidth checks after progressive scroll (lazy loading).

Note: `ac-test`'s repaired cover key had **no D1 media row** (ingest
artefact — `cover-row-missing` manual finding, machine-generated in the
repair report). It renders through the documented CMS merge path
(cms-only media append, `cms-merge.ts`) because the stale D1 cover was
demoted. A production application therefore needs the same repair step
plus the media ingest for the missing row before the covers surface.
