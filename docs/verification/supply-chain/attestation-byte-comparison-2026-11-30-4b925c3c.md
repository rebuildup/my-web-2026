# Phase B attestation + byte comparison — v0.20.0（tag `v0.20.0`）

- Date: 2026-11-30 (JST)
- Tag: `v0.20.0` → merge commit `4b925c3c771f0466bbd294c4fe43958b2cd0c9d1`
  （release PR #1402 merge on `main`）
- Phase B run: [46411056754](https://github.com/rebuildup/my-web-2026/actions/runs/46411056754)
  （`main` push run on the tag target commit、conclusion **success**）
- Phase A candidate records: round 5
  [0fc4f27d](./attestation-byte-comparison-2026-11-30-0fc4f27d.md)
  （freeze run 46405031934）ほか round 1〜4

## Commands executed

```bash
gh run download 46411056754 \
  -n artifact-attestation-4b925c3c771f0466bbd294c4fe43958b2cd0c9d1 \
  -D .tmp/release-manifest/4b925c3c771f0466bbd294c4fe43958b2cd0c9d1
gh run download 46411056754 \
  -n cf-build-output-4b925c3c771f0466bbd294c4fe43958b2cd0c9d1 \
  -D .tmp/release-bytes/4b925c3c771f0466bbd294c4fe43958b2cd0c9d1
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/4b925c3c771f0466bbd294c4fe43958b2cd0c9d1/0.20.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/4b925c3c771f0466bbd294c4fe43958b2cd0c9d1 \
     --release-tag=v0.20.0
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/4b925c3c771f0466bbd294c4fe43958b2cd0c9d1 \
     --manifest=.tmp/release-manifest/4b925c3c771f0466bbd294c4fe43958b2cd0c9d1/0.20.0/artifact-attestation.json
```

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `4b925c3c`、release tag `v0.20.0`、project `my-web-2026@0.20.0`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,138,587 byte(s), aggregate `sha256:35ce68a93a78414854d260931ea4670248aae1e959a5be972590dac621d48c47`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

**Phase A（round 5 `0fc4f27d`）と byte 完全一致** — freeze 後の
head 差分は `docs/verification/**` の記録 commit のみで、merge
commit の CI Build Output は候補と同一 bytes を再現した。

## Release assets

- `sbom.cdx.json` — `pnpm run sbom:build` @ tag `v0.20.0`
  （938 components、`sbom:check` PASS）
- `artifact-attestation-v0.20.0.json` — 本 run の
  `artifact-attestation.json` を規約名で upload（公開 asset と
  manifest の同一性は filename 変更のみ）
