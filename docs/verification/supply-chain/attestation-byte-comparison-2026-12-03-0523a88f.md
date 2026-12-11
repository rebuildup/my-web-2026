# Phase A attestation + byte comparison — v0.21.1 candidate 0523a88f

- Date: 2026-12-03 (JST)
- Candidate: `release-0-21-1` head `0523a88f6110bd61d3c2ca9a5379a8bd49fe056a`
  （PR #1455 — PR #1453 review で検出された README versioning contract
  bypass 修正 + ADR/portfolio docs 修正の統合 head）
- Freeze run: [47046101980](https://github.com/rebuildup/my-web-2026/actions/runs/47046101980)
  （`workflow_dispatch` on `release-0-21-1`、conclusion **success**）

## Commands executed

```bash
gh run download 47046101980 \
  -n artifact-attestation-0523a88f6110bd61d3c2ca9a5379a8bd49fe056a \
  -D .tmp/attestation-0523a88f6110bd61d3c2ca9a5379a8bd49fe056a
gh run download 47046101980 \
  -n cf-build-output-0523a88f6110bd61d3c2ca9a5379a8bd49fe056a \
  -D .tmp/release-bytes/0523a88f6110bd61d3c2ca9a5379a8bd49fe056a
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/attestation-0523a88f6110bd61d3c2ca9a5379a8bd49fe056a/0.21.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/0523a88f6110bd61d3c2ca9a5379a8bd49fe056a
pnpm run artifact:bytes:check \
  -- --manifest=.tmp/attestation-0523a88f6110bd61d3c2ca9a5379a8bd49fe056a/0.21.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/0523a88f6110bd61d3c2ca9a5379a8bd49fe056a
```

local checkout は `release-0-21-1` head `0523a88f`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `0523a88f6110bd61d3c2ca9a5379a8bd49fe056a`、project `my-web-2026@0.21.1`、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,150,109 byte(s), aggregate `sha256:22059894900822eef5e7ac16cb71805d5565e17134948d6c90010f5e538cdeb0`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

先行候補 `1b180e07` / `f755381e` / `eb7ab76f` / `7be4cbcb`（同じく
635 file(s), 49,150,109 byte(s), aggregate `sha256:22059894…`）と
**byte 同一**。#1455 の差分は `scripts/`（Build Output に同梱
されない tooling）・`docs/`・`release-assets/` のみで、shipped
bytes に影響しないことが実測で確認できた。render-contract
generation も不変（`v1-509951166da58623`）。

## Step 9 への影響

step 9 operator gate（R2 audit / check-cf-secrets Tier 3 live Worker /
secret parity）は production 状態を検査するもので、#1455 の差分は
`scripts/`・`docs/`・`release-assets/` のみ —— `src/`・`wrangler`
設定・secret contract に変更がなく、deploy される bytes も byte
同一と実測済みのため、`1b180e07` で取得した step 9 記録
（`docs/verification/ops/release-step-9-operator-gate-2026-12-03-v0211-1b180e07.md`）
は引き続き有効。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B（merge 後、tag 対象 commit 自身の `main` push run）は
`docs/release.md` に従い別記録とする。
