# Phase B attestation + byte comparison — v0.26.10 tag target 87e3300b0

- Date: 2026-12-31 (JST)
- Tag: `v0.26.10` → merge commit
  `87e3300b04c762e57d8eef9a4745edb59e7bd483`
  （PR #1811 verified merge、release-0-26-10 → main）
- Phase B run:
  [52960410992](https://github.com/rebuildup/my-web-2026/actions/runs/52960410992)
  （`push` on `main`、`github.sha` = merge commit = tag target、
  conclusion **success**）
- Phase A run（freeze）:
  [52951456494](https://github.com/rebuildup/my-web-2026/actions/runs/52951456494)
  （`workflow_dispatch` on `release-0-26-10`、candidate `ef96c5605`、
  conclusion **success**）
- Phase A 記録:
  `docs/verification/supply-chain/attestation-byte-comparison-2026-12-31-ef96c5605.md`
- 公開承認: session goal の v0.26.10 公開承認済み指示
  （PR #1811 merge / tag / GitHub Release を同 session で実行）
- 配備後証跡: `docs/verification/release-0-26-10-postdeploy/`
  （`evidence-0-26-10-postdeploy` branch @ `2498aa611`）

## Commands executed

```bash
gh run download 52960410992 \
  -n artifact-attestation-87e3300b04c762e57d8eef9a4745edb59e7bd483 \
  -D .tmp/release-manifest/87e3300b04c762e57d8eef9a4745edb59e7bd483
gh run download 52960410992 \
  -n cf-build-output-87e3300b04c762e57d8eef9a4745edb59e7bd483 \
  -D .tmp/release-bytes/87e3300b04c762e57d8eef9a4745edb59e7bd483
git fetch --tags
pnpm run artifact:attestation:check -- \
  --manifest=.tmp/release-manifest/87e3300b04c762e57d8eef9a4745edb59e7bd483/0.26.10/artifact-attestation.json \
  --artifact-dir=.tmp/release-bytes/87e3300b04c762e57d8eef9a4745edb59e7bd483 \
  --release-tag=v0.26.10
pnpm run artifact:bytes:check -- \
  --artifact-dir=.tmp/release-bytes/87e3300b04c762e57d8eef9a4745edb59e7bd483 \
  --manifest=.tmp/release-manifest/87e3300b04c762e57d8eef9a4745edb59e7bd483/0.26.10/artifact-attestation.json
```

`--release-tag=v0.26.10` が期待 source commit を供給するため
`--source-sha` は不要。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、393 file records、`Source commit: 87e3300b04c762e57d8eef9a4745edb59e7bd483`、`Release tag: v0.26.10` が tag target と一致、project `my-web-2026@0.26.10`、lockfile digest `70fd23bec144d0df243e9cd818b30e5623dc1e078a5bc92e1e2a21feae509bf0`（887 resolved）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 393 file(s), 31,659,450 byte(s), aggregate `sha256:ed1d2f6e95d328a422b38033cc24547fb9c1c861da49fc49f58a2014d76ccb80`; SECRETS clean: 154 file(s) scanned, 239 skipped as non-text or oversized |

## Phase A ↔ Phase B byte identity

freeze run（candidate `ef96c5605`）と merge commit の push run が
生成した Build Output は **byte-identical**:

- file count: 393 = 393
- total bytes: 31,659,450 = 31,659,450
- aggregate: `sha256:ed1d2f6e95d328a422b38033cc24547fb9c1c861da49fc49f58a2014d76ccb80`（同一）
- lockfile digest: `70fd23be…`（同一）

freeze candidate から tag target までの差分は Phase A 記録 docs
（`8655bf870`）と merge commit のみで、製品 tree・build 入力に
変更がないことと整合する。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision）。
deploy 側の実測は
[`0.26.10-post-deploy.md`](../release/0.26.10-post-deploy.md) を参照。
