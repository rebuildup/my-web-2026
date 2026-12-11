# Phase A attestation + byte comparison — v0.20.0 candidate 4e3d7fbb

- Date: 2026-11-30 (JST)
- Candidate: `release-0-20-0` head `4e3d7fbbd4979de1a75ab62a7eeb0a889036e794`
  （round 1 候補 — #1396 ops 環境分離・#1397 v24 構図証跡・#1401
  proposal H 実装の統合 head）
- Freeze run: [46335422165](https://github.com/rebuildup/my-web-2026/actions/runs/46335422165)
  （`workflow_dispatch` on `release-0-20-0`、conclusion **success**）

## Commands executed

```bash
gh run download 46335422165 \
  -n artifact-attestation-4e3d7fbbd4979de1a75ab62a7eeb0a889036e794 \
  -D .tmp/release-manifest/4e3d7fbbd4979de1a75ab62a7eeb0a889036e794
gh run download 46335422165 \
  -n cf-build-output-4e3d7fbbd4979de1a75ab62a7eeb0a889036e794 \
  -D .tmp/release-bytes/4e3d7fbbd4979de1a75ab62a7eeb0a889036e794
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/4e3d7fbbd4979de1a75ab62a7eeb0a889036e794/0.20.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/4e3d7fbbd4979de1a75ab62a7eeb0a889036e794
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/4e3d7fbbd4979de1a75ab62a7eeb0a889036e794 \
     --manifest=.tmp/release-manifest/4e3d7fbbd4979de1a75ab62a7eeb0a889036e794/0.20.0/artifact-attestation.json
```

local checkout は `release-0-20-0` head `4e3d7fbb`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `4e3d7fbb`、tree clean、project `my-web-2026@0.20.0`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,137,920 byte(s), aggregate `sha256:c5cebfd49b6f0b4c1498575c056c240f8b0a55f6d69196ce01cf612e9022575c`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

v0.19.0（49,128,915 bytes）から +8,005 bytes — #1393 の SVG
renderer 変更（heroNum/drawarc role・H 構図 markup）と #1396 の
runbook 追加を含む shipped bytes の差分。差分方向・規模は変更
内容と整合。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
