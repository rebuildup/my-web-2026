# Phase A attestation + byte comparison — v0.18.1 candidate fbfeb433

- Date: 2026-11-29 (JST)
- Candidate: `release-0-18-1` head `fbfeb433dd0b8e18726d767af7ac13128198a3b7`
  （cut `e4be8f42` + publication evidence 修復 `49ccb399` +
  PR #1351 merge — #1349 Identity aux-module 再構成を全て含む）
- Freeze run: [46200596103](https://github.com/rebuildup/my-web-2026/actions/runs/46200596103)
  （`workflow_dispatch` on `release-0-18-1`、conclusion **success**、
  validate 12m01s + storybook axe 2m14s — validate:integration、
  Playwright E2E、SBOM、attestation manifest、Build Output）

## Commands executed

```bash
gh run download 46200596103 \
  -n artifact-attestation-fbfeb433dd0b8e18726d767af7ac13128198a3b7 \
  -D .tmp/release-manifest/fbfeb433
gh run download 46200596103 \
  -n cf-build-output-fbfeb433dd0b8e18726d767af7ac13128198a3b7 \
  -D .tmp/release-bytes/fbfeb433
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/fbfeb433/0.18.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/fbfeb433
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/fbfeb433 \
     --manifest=.tmp/release-manifest/fbfeb433/0.18.1/artifact-attestation.json
```

初回実行は local checkout が merge 前の `49ccb399` に留まっていた
ため `SOURCE_COMMIT_MISMATCH`（manifest `fbfeb433` vs HEAD
`49ccb399`）。`git pull --ff-only` で release head に合わせて再実行し
PASS（release.md の「manifest の source.commit と比較」規約どおり）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `fbfeb433`、tree clean、project `my-web-2026@0.18.1`、pnpm 12.3.4、unsigned（署名は主張しない） |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,112,255 byte(s), aggregate `sha256:8595ad57e4a2d94ecca83e719edf734a3fb1fe6dbed54d5eccaa1bba2ee14aa6`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
