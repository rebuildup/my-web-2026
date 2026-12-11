# Phase A attestation + byte comparison — v0.20.0 candidate c605b1b7

- Date: 2026-11-30 (JST)
- Candidate: `release-0-20-0` head `c605b1b73cfe2d4ea2333ac4adbd7d3190e91e76`
  （round 2 候補 — round 1 `4e3d7fbb` に CodeRabbit 対応
  （PR #1403: bands.ts mobile wrap ×2 + runbook 修正 ×3）と
  capture-report.json の format 修正を統合した head）
- Freeze run: [46340273938](https://github.com/rebuildup/my-web-2026/actions/runs/46340273938)
  （`workflow_dispatch` on `release-0-20-0`、conclusion **success**）
- 先行 round: [4e3d7fbb round 1](./attestation-byte-comparison-2026-11-30-4e3d7fbb.md)
  （freeze run 46335422165 — round 1 は format 未整形の
  capture-report.json で validate:integration [1/84] が失敗したため
  本 round で再 freeze）

## Commands executed

```bash
gh run download 46340273938 \
  -n artifact-attestation-c605b1b73cfe2d4ea2333ac4adbd7d3190e91e76 \
  -D .tmp/release-manifest/c605b1b73cfe2d4ea2333ac4adbd7d3190e91e76
gh run download 46340273938 \
  -n cf-build-output-c605b1b73cfe2d4ea2333ac4adbd7d3190e91e76 \
  -D .tmp/release-bytes/c605b1b73cfe2d4ea2333ac4adbd7d3190e91e76
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/c605b1b73cfe2d4ea2333ac4adbd7d3190e91e76/0.20.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/c605b1b73cfe2d4ea2333ac4adbd7d3190e91e76
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/c605b1b73cfe2d4ea2333ac4adbd7d3190e91e76 \
     --manifest=.tmp/release-manifest/c605b1b73cfe2d4ea2333ac4adbd7d3190e91e76/0.20.0/artifact-attestation.json
```

local checkout は `release-0-20-0` head `c605b1b7`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `c605b1b7`、tree clean、project `my-web-2026@0.20.0`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,138,590 byte(s), aggregate `sha256:72f80f8fa05eb1d4a7fe740505562afc70a3effe840875b3fc1363a4d4c51f66`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

round 1（49,137,920 bytes / `sha256:c5cebfd4…`）から **+670 bytes** —
PR #1403 の bands.ts mobile wrap markup（hero unit 折返し・rank caption
独立行）の shipped SVG 差分。docs/runbook・verification JSON のみの
差分は bytes に影響しない。差分方向・規模は変更内容と整合。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
