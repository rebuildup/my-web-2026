# Phase B attestation + byte comparison — v0.21.1 tag target 2bcdf616

- Date: 2026-12-03 (JST)
- Tag: [`v0.21.1`](https://github.com/rebuildup/my-web-2026/releases/tag/v0.21.1)
  → merge commit `2bcdf616bb757c106b3b2ed053b122882c0b19d6`
  （release PR #1453 merge commit）
- Run: [47051619987](https://github.com/rebuildup/my-web-2026/actions/runs/47051619987)
  — `push` event on `main`、`github.sha` = tag target、conclusion
  **success**（§9.1 指定の run 選択条件をそのまま満たす。v0.21.0 の
  ような outage 代替は不要だった）

## Commands executed

```bash
gh run download 47051619987 \
  -n artifact-attestation-2bcdf616bb757c106b3b2ed053b122882c0b19d6 \
  -D .tmp/attestation-2bcdf616bb757c106b3b2ed053b122882c0b19d6
gh run download 47051619987 \
  -n cf-build-output-2bcdf616bb757c106b3b2ed053b122882c0b19d6 \
  -D .tmp/release-bytes/2bcdf616bb757c106b3b2ed053b122882c0b19d6
git fetch --tags origin tag v0.21.1
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/attestation-2bcdf616bb757c106b3b2ed053b122882c0b19d6/0.21.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/2bcdf616bb757c106b3b2ed053b122882c0b19d6 \
     --release-tag=v0.21.1
pnpm run artifact:bytes:check \
  -- --manifest=.tmp/attestation-2bcdf616bb757c106b3b2ed053b122882c0b19d6/0.21.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/2bcdf616bb757c106b3b2ed053b122882c0b19d6
```

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check --release-tag=v0.21.1` | **PASS** — tag→commit・tag→version（`my-web-2026@0.21.1`）一致を含む全項目。635 file records、lockfile digest `afe7958b…`（918 resolved）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,150,109 byte(s), aggregate `sha256:22059894900822eef5e7ac16cb71805d5565e17134948d6c90010f5e538cdeb0`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

Phase A の全候補（`eb7ab76f` / `7be4cbcb` / `1b180e07` / `f755381e` /
`0523a88f` / `51a1d548`）と **byte 同一** —— merge commit の build
output が freeze 候補と完全一致することを照合で確認。

## GitHub Release 添付

- `artifact-attestation-v0.21.1.json` — 本 run の
  `artifact-attestation.json`（tag 検証済み phase-B manifest）
- `sbom.cdx.json` — 933 components（`pnpm run sbom:build`、
  `release-assets/supply-chain/0.21.1/`、gitignored 成果物）

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract,
owner decision 2026-10-19)。deploy 実測は
`docs/verification/release/0.21.1-post-deploy.md` を参照。
