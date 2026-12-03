# Phase A attestation + byte comparison — v0.21.1 candidate eb7ab76f

- Date: 2026-12-03 (JST)
- Candidate: `release-0-21-1` head `eb7ab76f23133cec5b7f0bd77b8ef2f8a5d56ba0`
  （#1451 / PR #1452 GitHub プロフィール SVG render-contract 世代識別の統合 head）
- Freeze run: [47012469567](https://github.com/rebuildup/my-web-2026/actions/runs/47012469567)
  （`workflow_dispatch` on `release-0-21-1`、conclusion **success**）

## Commands executed

```bash
gh run download 47012469567 \
  -n artifact-attestation-eb7ab76f23133cec5b7f0bd77b8ef2f8a5d56ba0 \
  -D .tmp/release-manifest/eb7ab76f
gh run download 47012469567 \
  -n cf-build-output-eb7ab76f23133cec5b7f0bd77b8ef2f8a5d56ba0 \
  -D .tmp/release-bytes/eb7ab76f
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/eb7ab76f/0.21.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/eb7ab76f
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/eb7ab76f \
     --manifest=.tmp/release-manifest/eb7ab76f/0.21.1/artifact-attestation.json
```

local checkout は `release-0-21-1` head `eb7ab76f`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `eb7ab76f23133cec5b7f0bd77b8ef2f8a5d56ba0`、tree clean、project `my-web-2026@0.21.1`、lockfile digest `afe7958b2e7b1d7cb4c77f178dc3d34e941cda9536859b5af78f3ba1954c5392`（918 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,150,109 byte(s), aggregate `sha256:22059894900822eef5e7ac16cb71805d5565e17134948d6c90010f5e538cdeb0`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

v0.21.0 候補 `30528d3a`（635 file(s), 49,144,442 byte(s), aggregate
`sha256:27a248c5…`）との差分は +5,667 bytes — #1451 の render-contract
機構（`render-contract.json`・jst.ts・build script・stack SVG 再生成・
smoke 分類子拡張）による shipped bytes の差分として期待どおり。
lockfile digest は不変（依存関係の変更なし）。secrets scan は clean。

## Re-freeze on evidence head 7be4cbcb

Phase A 記録 commit（`7be4cbcb`、docs のみ）を含む release head で
再度 freeze run を実行し、byte 同一性を確認した。

- Freeze run: [47015267262](https://github.com/rebuildup/my-web-2026/actions/runs/47015267262)
  （`workflow_dispatch` on `release-0-21-1`、conclusion **success**）
- `artifact:attestation:check` / `artifact:bytes:check`: **PASS**
- aggregate `sha256:22059894900822eef5e7ac16cb71805d5565e17134948d6c90010f5e538cdeb0`
  —— `eb7ab76f` と **byte 同一**（635 files / 49,150,109 bytes）。
  証跡 docs の追加は shipped bytes に影響しないことが実測で確認できた。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B（merge 後、tag 対象 commit 自身の `main` push run）は
`docs/release.md` に従い別記録とする。
