# Phase A attestation + byte comparison — v0.21.2 candidate 471c7e4f

- Date: 2026-12-03 (JST)
- Candidate: `release-0-21-2` head `471c7e4f6d06747478e4a0c82e740c52dc2a2a8a`
  （#1457 / PR #1458 stats ingest 指標別 LKG + snapshot-health 信号分離、
  PR #1459 v0.21.1 Phase B / post-deploy 記録の統合 head）
- Freeze run: [47067278808](https://github.com/rebuildup/my-web-2026/actions/runs/47067278808)
  （`workflow_dispatch` on `release-0-21-2`、conclusion **success**）

## Commands executed

```bash
gh run download 47067278808 \
  -n artifact-attestation-471c7e4f6d06747478e4a0c82e740c52dc2a2a8a \
  -D .tmp/release-manifest/471c7e4f6d06747478e4a0c82e740c52dc2a2a8a
gh run download 47067278808 \
  -n cf-build-output-471c7e4f6d06747478e4a0c82e740c52dc2a2a8a \
  -D .tmp/release-bytes/471c7e4f6d06747478e4a0c82e740c52dc2a2a8a
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/471c7e4f6d06747478e4a0c82e740c52dc2a2a8a/0.21.2/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/471c7e4f6d06747478e4a0c82e740c52dc2a2a8a \
     --source-sha=471c7e4f6d06747478e4a0c82e740c52dc2a2a8a
pnpm run artifact:bytes:check \
  -- --manifest=.tmp/release-manifest/471c7e4f6d06747478e4a0c82e740c52dc2a2a8a/0.21.2/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/471c7e4f6d06747478e4a0c82e740c52dc2a2a8a
```

local checkout は `release-0-21-2` head `471c7e4f`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `471c7e4f6d06747478e4a0c82e740c52dc2a2a8a`、tree clean、project `my-web-2026@0.21.2`、lockfile digest `afe7958b2e7b1d7cb4c77f178dc3d34e941cda9536859b5af78f3ba1954c5392`（918 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,155,217 byte(s), aggregate `sha256:6598ad5e1ca319951ef67c24a6db49bce9116380b9f6051e557b1e882783dad9`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

v0.21.1 候補（635 file(s), 49,150,109 byte(s), aggregate
`sha256:22059894…`）とは **byte 非同一** — #1457 の差分は
`src/http/stats/`・`src/http/github-profile/snapshot/health.ts`・
`public/github-profile/stack/*.svg`（render-contract generation
`v1-22fc9f0a82f0a66e` への marker 更新）を含み shipped bytes に
影響する。lockfile digest は不変（依存追加なし）。

## Re-freeze on evidence head 88670e63

Phase A / step 9 記録 commit（`88670e63`、docs のみ）を含む
release head で再度 freeze run を実行し、byte 同一性を確認した。

- Freeze run: [47071923242](https://github.com/rebuildup/my-web-2026/actions/runs/47071923242)
  （`workflow_dispatch` on `release-0-21-2`、conclusion **success**）
- `artifact:attestation:check` / `artifact:bytes:check`: **PASS**
- aggregate `sha256:6598ad5e1ca319951ef67c24a6db49bce9116380b9f6051e557b1e882783dad9`
  —— `471c7e4f` と **byte 同一**（635 files / 49,155,217 bytes）。
  証跡 docs の追加は shipped bytes に影響しないことが実測で確認できた。

## Scope note

- attested scope は `github-actions-production-build-output` のみ。
  Cloudflare-deployed bytes は本 attestation の対象外（別経路で
  Phase B / post-deploy smoke が検証する）。
- 本記録は freeze run `47067278808` の成果物に対する Phase A。
  release PR merge 後の main push run に対する Phase B は別記録。
