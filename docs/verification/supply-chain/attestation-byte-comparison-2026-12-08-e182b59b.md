# Phase A attestation + byte comparison — v0.22.0 candidate e182b59b

- Date: 2026-12-08 (JST)
- Candidate: `release-0-22-0` head `e182b59b9b7984668d3b75ec0fa63e091685c61c`
  （#1462 Management API（PR #1463）、#1464 guard 規約収束 + 全面
  リストラクチャ（PR #1465）、#1466 freeze 落下是正
  （PR #1467 品質ファイル path / PR #1468 repo-root depth +
  Playwright prod-spec glob）を統合した head）
- Freeze run: [48051437321](https://github.com/rebuildup/my-web-2026/actions/runs/48051437321)
  （`workflow_dispatch` on `release-0-22-0`、conclusion **success**。
  初回 attempt は Issue closure audit が GitHub API 504 で失敗した
  ため `--failed` rerun で完走。コード起因の失敗ではない）

## Commands executed

```bash
gh run download 48051437321 \
  -n artifact-attestation-e182b59b9b7984668d3b75ec0fa63e091685c61c \
  -D .tmp/freeze-e182b59b/attestation
gh run download 48051437321 \
  -n cf-build-output-e182b59b9b7984668d3b75ec0fa63e091685c61c \
  -D .tmp/freeze-e182b59b/build-output
node scripts/check-artifact/attestation.mjs \
  --manifest=.tmp/freeze-e182b59b/attestation/0.22.0/artifact-attestation.json \
  --artifact-dir=.tmp/freeze-e182b59b/build-output \
  --source-sha=e182b59b9b7984668d3b75ec0fa63e091685c61c
node scripts/check-build/output-artifact.mjs \
  --artifact-dir=.tmp/freeze-e182b59b/build-output \
  --manifest=.tmp/freeze-e182b59b/attestation/0.22.0/artifact-attestation.json
```

local checkout は `e182b59b`（detached、= freeze 対象 commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、643 file records、source commit `e182b59b9b7984668d3b75ec0fa63e091685c61c`、tree clean、project `my-web-2026@0.22.0`、lockfile digest `afe7958b2e7b1d7cb4c77f178dc3d34e941cda9536859b5af78f3ba1954c5392`（918 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 643 file(s), 49,268,494 byte(s), aggregate `sha256:61b73b46b0a14dd598936c29b2a7d84e1c4ff1ce94a48396f1051935a29f239a`; SECRETS clean: 201 file(s) scanned, 442 skipped |

v0.21.2 候補（635 file(s), 49,155,217 byte(s), aggregate
`sha256:6598ad5e…`）とは **byte 非同一** — #1462 Management API・
#1464 全面リストラクチャ（scripts/ 品質ゲートの subdirectory 化、
test/e2e/docs-migration/quality の rename）を含み shipped bytes に
影響する。lockfile digest は不変（依存追加なし）。

## Re-freeze on evidence head 5179ade5

Phase A / step 9 記録 commit（`5179ade5`、docs のみ）を含む
release head で再度 freeze run を実行し、byte 同一性を確認した。

- Freeze run: [48059360315](https://github.com/rebuildup/my-web-2026/actions/runs/48059360315)
  （`workflow_dispatch` on `release-0-22-0`、conclusion **success**）
- `artifact:attestation:check` / `artifact:bytes:check`: **PASS**
- aggregate `sha256:61b73b46b0a14dd598936c29b2a7d84e1c4ff1ce94a48396f1051935a29f239a`
  —— `e182b59b` と **byte 同一**（643 files / 49,268,494 bytes）。
  証跡 docs の追加は shipped bytes に影響しないことが実測で確認できた。

## Scope note

- attested scope は `github-actions-production-build-output` のみ。
  Cloudflare-deployed bytes は本 attestation の対象外（別経路で
  Phase B / post-deploy smoke が検証する）。
- 本記録は freeze run `48051437321` の成果物に対する Phase A。
  release PR merge 後の main push run に対する Phase B は別記録。
