# Phase A attestation + byte comparison — v0.21.1 candidate 1b180e07

- Date: 2026-12-03 (JST)
- Candidate: `release-0-21-1` head `1b180e07558381f3623bfeb766f16e478a9eed39`
  （#1451 / PR #1454 README 画像 URL generation-scoped versioning 採用の統合 head）
- Freeze run: [47025223832](https://github.com/rebuildup/my-web-2026/actions/runs/47025223832)
  （`workflow_dispatch` on `release-0-21-1`、conclusion **success**）

## Commands executed

```bash
gh run download 47025223832 \
  -n artifact-attestation-1b180e07558381f3623bfeb766f16e478a9eed39 \
  -D .tmp/attestation-1b180e07558381f3623bfeb766f16e478a9eed39
gh run download 47025223832 \
  -n cf-build-output-1b180e07558381f3623bfeb766f16e478a9eed39 \
  -D .tmp/release-bytes/1b180e07558381f3623bfeb766f16e478a9eed39
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/attestation-1b180e07558381f3623bfeb766f16e478a9eed39/0.21.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/1b180e07558381f3623bfeb766f16e478a9eed39
pnpm run artifact:bytes:check \
  -- --manifest=.tmp/attestation-1b180e07558381f3623bfeb766f16e478a9eed39/0.21.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/1b180e07558381f3623bfeb766f16e478a9eed39
```

local checkout は `release-0-21-1` head `1b180e07`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `1b180e07558381f3623bfeb766f16e478a9eed39`、tree clean、project `my-web-2026@0.21.1`、lockfile digest `afe7958b2e7b1d7cb4c77f178dc3d34e941cda9536859b5af78f3ba1954c5392`（918 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,150,109 byte(s), aggregate `sha256:22059894900822eef5e7ac16cb71805d5565e17134948d6c90010f5e538cdeb0`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

先行候補 `eb7ab76f` / `7be4cbcb`（同じく 635 file(s), 49,150,109
byte(s), aggregate `sha256:22059894…`）と **byte 同一**。#1454 の
差分は `scripts/`（Build Output に同梱されない tooling）・
`e2e/`・`docs/`・`package.json` の scripts 節のみで、shipped
bytes に影響しないことが実測で確認できた。lockfile digest も不変。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B（merge 後、tag 対象 commit 自身の `main` push run）は
`docs/release.md` に従い別記録とする。
