# Phase B attestation + byte comparison — v0.19.0 tag target 97c23420

- Date: 2026-11-29 (JST)
- Tag: `v0.19.0` → merge commit `97c23420e83e91bafc78d9630e3dbf3ef5f4a95e`
  （release PR #1368 merge、`main`）
- Phase B run: [46287310727](https://github.com/rebuildup/my-web-2026/actions/runs/46287310727)
  （`main` push run on the merge commit、conclusion **success** —
  attestation manifest と Cloudflare Build Output を保持）
- Phase A record: `attestation-byte-comparison-2026-11-29-94d50740.md`
  （candidate `94d50740`、freeze run 46283468312、round 6）

## Commands executed

```bash
gh run download 46287310727 \
  -n artifact-attestation-97c23420e83e91bafc78d9630e3dbf3ef5f4a95e \
  -D .tmp/release-manifest/97c23420e83e91bafc78d9630e3dbf3ef5f4a95e
gh run download 46287310727 \
  -n cf-build-output-97c23420e83e91bafc78d9630e3dbf3ef5f4a95e \
  -D .tmp/release-bytes/97c23420e83e91bafc78d9630e3dbf3ef5f4a95e
git fetch --tags
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/97c23420e83e91bafc78d9630e3dbf3ef5f4a95e/0.19.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/97c23420e83e91bafc78d9630e3dbf3ef5f4a95e \
     --release-tag="v0.19.0"
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/97c23420e83e91bafc78d9630e3dbf3ef5f4a95e \
     --manifest=.tmp/release-manifest/97c23420e83e91bafc78d9630e3dbf3ef5f4a95e/0.19.0/artifact-attestation.json
```

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `97c23420`、release tag `v0.19.0` → 同一 commit / version `0.19.0` 一致、tree clean、project `my-web-2026@0.19.0`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,128,915 byte(s), aggregate `sha256:20ca1e97367946ff475090791ceb2e6329794d8c052ac42f09d7cf4ea330fe78`（**Phase A と同一 digest** — freeze 後の差分は docs 記録のみで build output bytes に影響なし）; SECRETS clean: 193 text file(s) scanned, 442 skipped |

## Notes

Phase A（round 6、candidate `94d50740`）から Phase B（merge commit
`97c23420`）までの差分は release 記録 docs のみで、build output
bytes は完全一致（`sha256:20ca1e97…`、round 2 以降 6 連続一致）。
GitHub Release assets: `sbom.cdx.json` +
`artifact-attestation-v0.19.0.json`（本 manifest の byte 同一コピー、
公開 asset と CI manifest の一致は release 作成時に同一ファイルから
upload）。

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
