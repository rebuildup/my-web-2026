# Phase B attestation + byte comparison — v0.22.0 tag v0.22.0

- Date: 2026-12-08 (JST)
- Tag: `v0.22.0` → merge commit `c4f10adf1cf43165a20febd97ac736b1ec231253`
  （PR #1469 `release-0-22-0 → main` merge commit）
- Main push run: [48068960557](https://github.com/rebuildup/my-web-2026/actions/runs/48068960557)
  （`push` on `main`、conclusion **success**）
- Phase A 記録: [`attestation-byte-comparison-2026-12-08-e182b59b.md`](attestation-byte-comparison-2026-12-08-e182b59b.md)

## Commands executed

```bash
gh run download 48068960557 \
  -n artifact-attestation-c4f10adf1cf43165a20febd97ac736b1ec231253 \
  -D .tmp/phase-b/attestation
gh run download 48068960557 \
  -n cf-build-output-c4f10adf1cf43165a20febd97ac736b1ec231253 \
  -D .tmp/phase-b/bytes
git fetch --tags
node scripts/check-artifact/attestation.mjs \
  --manifest=.tmp/phase-b/attestation/0.22.0/artifact-attestation.json \
  --artifact-dir=.tmp/phase-b/bytes \
  --release-tag=v0.22.0
node scripts/check-build/output-artifact.mjs \
  --artifact-dir=.tmp/phase-b/bytes \
  --manifest=.tmp/phase-b/attestation/0.22.0/artifact-attestation.json
```

local checkout は tag `v0.22.0` と同一 commit を含む `1466` head
（`f7cdcca7` + 当該 record commit）で実行。`--release-tag` が
source commit と version の双方を tag から検証する。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check --release-tag=v0.22.0` | **PASS** — schema v1、643 file records、source commit `c4f10adf…`、release tag `v0.22.0` → 同 commit・version `0.22.0` 一致、tree clean、lockfile digest `afe7958b…`（918 resolved）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 643 file(s), 49,268,494 byte(s), aggregate `sha256:61b73b46b0a14dd598936c29b2a7d84e1c4ff1ce94a48396f1051935a29f239a`; SECRETS clean: 201 scanned, 442 skipped |

aggregate は Phase A（`e182b59b` / re-freeze `5179ade5`）と **byte
同一** — merge commit の build output が freeze candidate と完全に
一致することを実測で確認。tag が名指す commit の main push run の
manifest のみが `--release-tag` を満たす（phase-A manifest では
`RELEASE_TAG_COMMIT_MISMATCH` になる契約どおり）。

## Scope note

- attested scope は `github-actions-production-build-output` のみ。
  Cloudflare Workers Builds が deploy した bytes は本 attestation
  の対象外（owner decision 2026-10-19、attestation §8）。
- GitHub Release `v0.22.0` には SBOM（`sbom.cdx.json`、933
  components 系）を添付。attestation manifest 自体の Release 添付は
  release-owner 操作として別途実施可能。
