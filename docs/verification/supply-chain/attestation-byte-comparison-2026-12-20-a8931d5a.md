# Phase B attestation + byte comparison — v0.26.0 tag target a8931d5a

- Date: 2026-12-20 (JST)
- Tag: `v0.26.0` → merge commit
  `a8931d5ab006db3704775c0e8e745ded5149ea9d`
  （PR [#1589](https://github.com/rebuildup/my-web-2026/pull/1589)
  `release-0-26-0` → `main`）
- Phase B run:
  [50588840136](https://github.com/rebuildup/my-web-2026/actions/runs/50588840136)
  （`push` on `main`、`github.sha` = tag target、conclusion **success**）
- Phase A record:
  [`attestation-byte-comparison-2026-12-20-a7314340.md`](attestation-byte-comparison-2026-12-20-a7314340.md)
  （freeze run
  [50579833364](https://github.com/rebuildup/my-web-2026/actions/runs/50579833364)、
  candidate `a73143401`、aggregate `sha256:1fbd2f4e…`）

## Commands executed

```bash
gh run download 50588840136 \
  -n artifact-attestation-a8931d5ab006db3704775c0e8e745ded5149ea9d \
  -D .tmp/phase-b-a8931d5ab006db3704775c0e8e745ded5149ea9d/attestation
gh run download 50588840136 \
  -n cf-build-output-a8931d5ab006db3704775c0e8e745ded5149ea9d \
  -D .tmp/phase-b-a8931d5ab006db3704775c0e8e745ded5149ea9d/build-output
git fetch --tags
node scripts/check-artifact/attestation.mjs \
  --manifest=.tmp/phase-b-a8931d5ab006db3704775c0e8e745ded5149ea9d/attestation/0.26.0/artifact-attestation.json \
  --artifact-dir=.tmp/phase-b-a8931d5ab006db3704775c0e8e745ded5149ea9d/build-output \
  --release-tag="v0.26.0"
node scripts/check-build/output-artifact.mjs \
  --artifact-dir=.tmp/phase-b-a8931d5ab006db3704775c0e8e745ded5149ea9d/build-output \
  --manifest=.tmp/phase-b-a8931d5ab006db3704775c0e8e745ded5149ea9d/attestation/0.26.0/artifact-attestation.json
```

local checkout は tag target の detached worktree（merge commit
`a8931d5ab`）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、656 file records、`Release tag: v0.26.0 -> a8931d5ab006db3704775c0e8e745ded5149ea9d`、tag version `0.26.0` 一致、tree clean、project `my-web-2026@0.26.0`、lockfile digest `3020cb2b9af82533f6f6029427a9cc95bcff0752678bef64375999c26df81f3a`（917 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 656 file(s), 49,423,004 byte(s), aggregate `sha256:1fbd2f4e5c19247f6a421a3e1719e8b117ae51f04bf7eb4b0521b47d86208b0e`; SECRETS clean: 213 file(s) scanned, 443 skipped |

Phase A freeze（`a73143401`）と **byte 同一** — merge commit の Build
Output は release head と同一 bytes を生成した。Phase B manifest
（`artifact-attestation-a8931d5a…`）を GitHub Release `v0.26.0` に添付。
attested scope は GitHub Actions production-mode Build Output のみで、
Cloudflare 配備 bytes は対象外（owner decision）。
