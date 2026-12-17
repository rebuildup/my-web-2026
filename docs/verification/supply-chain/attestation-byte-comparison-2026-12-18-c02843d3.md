# Phase B attestation + byte comparison — v0.24.0 tag target c02843d3

- Date: 2026-12-18 (JST)
- Tag: `v0.24.0` → merge commit
  `c02843d31f2613e1fe55ac9cc2ecbef1f2d2652a`
  （PR [#1530](https://github.com/rebuildup/my-web-2026/pull/1530)
  `release-0-24-0` → `main`）
- Phase B run: [50083350303](https://github.com/rebuildup/my-web-2026/actions/runs/50083350303)
  （`push` on `main`、`github.sha` = tag target、conclusion **success**）
- Phase A record:
  [`attestation-byte-comparison-2026-12-17-5f69577f.md`](attestation-byte-comparison-2026-12-17-5f69577f.md)
  （最終 freeze は head `87553212f`、run
  [50076969282](https://github.com/rebuildup/my-web-2026/actions/runs/50076969282)、
  aggregate `sha256:23dc7f45…`）

## Commands executed

```bash
gh run download 50083350303 \
  -n artifact-attestation-c02843d31f2613e1fe55ac9cc2ecbef1f2d2652a \
  -D .tmp/phase-b-c02843d31f2613e1fe55ac9cc2ecbef1f2d2652a/attestation
gh run download 50083350303 \
  -n cf-build-output-c02843d31f2613e1fe55ac9cc2ecbef1f2d2652a \
  -D .tmp/phase-b-c02843d31f2613e1fe55ac9cc2ecbef1f2d2652a/build-output
git fetch --tags
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/phase-b-c02843d31f2613e1fe55ac9cc2ecbef1f2d2652a/attestation/0.24.0/artifact-attestation.json \
     --artifact-dir=.tmp/phase-b-c02843d31f2613e1fe55ac9cc2ecbef1f2d2652a/build-output \
     --release-tag="v0.24.0"
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/phase-b-c02843d31f2613e1fe55ac9cc2ecbef1f2d2652a/build-output \
     --manifest=.tmp/phase-b-c02843d31f2613e1fe55ac9cc2ecbef1f2d2652a/attestation/0.24.0/artifact-attestation.json
```

local checkout は merge commit `c02843d3`（= tag target）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、656 file records、`Release tag: v0.24.0 -> c02843d31f2613e1fe55ac9cc2ecbef1f2d2652a`、tag version `0.24.0` 一致、tree clean、project `my-web-2026@0.24.0`、lockfile digest `3020cb2b9af82533f6f6029427a9cc95bcff0752678bef64375999c26df81f3a`（917 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 656 file(s), 49,444,188 byte(s), aggregate `sha256:23dc7f4585c6cde69b0a4c6b52a8e7131806ba346603f26abf9fd94cb0a48498`; SECRETS clean: 213 file(s) scanned, 443 skipped |

Phase A 最終 freeze（`87553212f`）と **byte 同一** — merge commit
の Build Output は release head と同一 bytes を生成した。Phase B
manifest（`artifact-attestation-c02843d3…`）を GitHub Release
`v0.24.0` に添付済み。attested scope は GitHub Actions
production-mode Build Output のみで、Cloudflare 配備 bytes は対象外
（Phase A record の Scope note と同じ owner decision）。
