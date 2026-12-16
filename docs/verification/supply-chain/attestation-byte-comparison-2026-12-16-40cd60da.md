# Phase A attestation + byte comparison — v0.23.0 candidate 40cd60da

- Date: 2026-12-16 (JST)
- Candidate: `release-0-23-0` head `40cd60da38b148c05b0448e28f59fed0c461f715`
  （Issue #1479 — #1478 最新 Home の release-0-23-0 先行移植
  （PR #1480 `b6d6adda1`）、bundle CSS cap 再導出（PR #1481
  `7a01c9923`）、freeze 落下是正（PR #1482 `6b79c8fae` — works
  caption mount / ScrollRegion tag / pet companion 復帰、PR #1483
  `40cd60da3` — /keyboard spec の region selector）を統合した head）
- Freeze run: [49687991476](https://github.com/rebuildup/my-web-2026/actions/runs/49687991476)
  （`workflow_dispatch` on `release-0-23-0`、conclusion **success**。
  `validate` = `validate:integration` + cf-typegen check + Playwright
  E2E + attested bytes upload、`storybook axe` も success）

## Commands executed

```bash
gh run download 49687991476 \
  -n artifact-attestation-40cd60da38b148c05b0448e28f59fed0c461f715 \
  -D .tmp/freeze-40cd60da/attestation
gh run download 49687991476 \
  -n cf-build-output-40cd60da38b148c05b0448e28f59fed0c461f715 \
  -D .tmp/freeze-40cd60da/build-output
pnpm run artifact:attestation:check -- \
  --manifest=.tmp/freeze-40cd60da/attestation/0.23.0/artifact-attestation.json \
  --artifact-dir=.tmp/freeze-40cd60da/build-output \
  --source-sha=40cd60da38b148c05b0448e28f59fed0c461f715
pnpm run artifact:bytes:check -- \
  --artifact-dir=.tmp/freeze-40cd60da/build-output \
  --manifest=.tmp/freeze-40cd60da/attestation/0.23.0/artifact-attestation.json
```

local checkout は `40cd60da`（release head、= freeze 対象 commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、661 file records、source commit `40cd60da38b148c05b0448e28f59fed0c461f715`、tree clean、project `my-web-2026@0.23.0`、lockfile digest `8598e3c3fd1834649f99a35037a2d5cb3a93f1b9107e923342ca388cba5dc49f`（919 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 661 file(s), 49,390,437 byte(s), aggregate `sha256:5c30ff3ba7ce001a03a6a12cf2dd00410d8c8376c12ccba776b4f9db27def0eb`; SECRETS clean: 219 file(s) scanned, 442 skipped |

v0.22.0 候補（643 file(s), 49,268,494 byte(s), aggregate
`sha256:61b73b46…`）とは **byte 非同一** — #1479 の ported Home
（`src/routes/index.tsx` 再構成、`control-hover.ts` / `BrandGlyph` /
`ProfileIcon` / `social-icons.ts` 新規、panda keyframes、bundle budget
再導出、pet companion 復帰）を含み shipped bytes に影響する。
lockfile は `animejs@5.0.1` 追加を含む（919 resolved versions）。

## Scope note

- attested scope は `github-actions-production-build-output` のみ。
  Cloudflare-deployed bytes は本 attestation の対象外（別経路で
  Phase B / post-deploy smoke が検証する）。
- 本記録は freeze run `49687991476` の成果物に対する Phase A。
  release PR merge 後の main push run に対する Phase B は別記録。

## Phase B — tag target d8f3fc525 (v0.23.0)

release PR #1476 は owner により merge され（merge commit
`d8f3fc5258f80f9598d61e03f50a7ca46b79650b`）、tag `v0.23.0` と
GitHub Release が発行された。tag target commit 自身の `main` push
run [49692520848](https://github.com/rebuildup/my-web-2026/actions/runs/49692520848)
（conclusion **success**）の成果物に対して Phase B を実行した。

```bash
gh run download 49692520848 \
  -n artifact-attestation-d8f3fc5258f80f9598d61e03f50a7ca46b79650b \
  -D .tmp/phase-b/attestation
gh run download 49692520848 \
  -n cf-build-output-d8f3fc5258f80f9598d61e03f50a7ca46b79650b \
  -D .tmp/phase-b/build-output
git checkout --detach d8f3fc5258f80f9598d61e03f50a7ca46b79650b
pnpm run artifact:attestation:check -- \
  --manifest=.tmp/phase-b/attestation/0.23.0/artifact-attestation.json \
  --artifact-dir=.tmp/phase-b/build-output \
  --release-tag=v0.23.0
pnpm run artifact:bytes:check -- \
  --artifact-dir=.tmp/phase-b/build-output \
  --manifest=.tmp/phase-b/attestation/0.23.0/artifact-attestation.json
```

| check | verdict |
| --- | --- |
| `artifact:attestation:check --release-tag=v0.23.0` | **PASS** — release tag `v0.23.0` → `d8f3fc525…`、version `0.23.0` 一致、source tree clean、661 file records |
| `artifact:bytes:check` | **PASS** — BYTES match: 661 file(s), 49,390,437 byte(s), aggregate `sha256:5c30ff3ba7ce001a03a6a12cf2dd00410d8c8376c12ccba776b4f9db27def0eb`; SECRETS clean: 219 file(s) scanned, 442 skipped |

merge commit の Build Output は candidate `40cd60da` のものと
**byte 同一**（同一 aggregate digest）— release PR merge は
candidate head をそのまま取り込んだため shipped bytes に差分はない。

post-merge 確認: `https://rebuildup.dev/` は新版 Home を配信中
（h1 accessible name 「時間を溶かしています🫠」、labelled sections
`works-heading` / `github-heading` を SSR HTML で確認、HTTP 200）。
