# Phase B attestation + byte comparison — v0.18.1 tag target f67310d8

- Date: 2026-11-29 (JST)
- Tag: `v0.18.1` → merge commit `f67310d8333b71f87f0bcd22a8c7bed56e3d1638`
  （release PR #1352 merge、`main`）
- Phase B run: [46216308249](https://github.com/rebuildup/my-web-2026/actions/runs/46216308249)
  （`main` push run on the merge commit、conclusion **success**、
  validate 11m39s + storybook axe 2m25s — attestation manifest と
  Cloudflare Build Output を保持）
- Phase A record: `attestation-byte-comparison-2026-11-29-fbfeb433.md`
  （candidate `fbfeb433`、freeze run 46200596103）

## Commands executed

```bash
gh run download 46216308249 \
  -n artifact-attestation-f67310d8333b71f87f0bcd22a8c7bed56e3d1638 \
  -D .tmp/release-manifest/f67310d8
gh run download 46216308249 \
  -n cf-build-output-f67310d8333b71f87f0bcd22a8c7bed56e3d1638 \
  -D .tmp/release-bytes/f67310d8
git fetch --tags
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/f67310d8/0.18.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/f67310d8 \
     --release-tag="v0.18.1"
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/f67310d8 \
     --manifest=.tmp/release-manifest/f67310d8/0.18.1/artifact-attestation.json
```

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `f67310d8`、release tag `v0.18.1` → 同一 commit / version `0.18.1` 一致、tree clean、project `my-web-2026@0.18.1`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,112,255 byte(s), aggregate `sha256:8595ad57e4a2d94ecca83e719edf734a3fb1fe6dbed54d5eccaa1bba2ee14aa6`（**Phase A と同一 digest** — freeze 後の差分は docs 記録のみで build output bytes に影響なし）; SECRETS clean: 193 text file(s) scanned, 442 skipped |

## Notes

- Phase A（candidate `fbfeb433`）と Phase B（tag target `f67310d8`）の
  digest が一致したため、freeze 後に merge された差分（release 記録
  docs のみ）が CI Build Output の bytes に影響しないことを byte 照合で
  確認した。照合対象は GitHub Actions が保持する Build Output であり、
  Cloudflare にデプロイされた bytes は attestation の対象外（未検証）
  である — これは Phase A 記録および release.md §9.1 の契約どおり。
- GitHub Release assets: `sbom.cdx.json` + `artifact-attestation-v0.18.1.json`
  （Phase B manifest、tag target commit の run 由来）。公開 asset と
  CI run の manifest は byte 一致を確認済み
  （`cmp` MATCH、2026-11-29）。初回 upload 時に asset 名が
  `attestation-v0.18.1.json` となっていたため規約名へ付け替えた
  （内容は同一、CodeRabbit review 指摘への対応）。
