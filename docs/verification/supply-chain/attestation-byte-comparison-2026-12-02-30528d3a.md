# Phase A attestation + byte comparison — v0.21.0 candidate 30528d3a

- Date: 2026-12-02 (JST)
- Candidate: `release-0-21-0` head `30528d3ab40e039ba387bbbcee1a04b883ab1cd4`
  （PR #1438 / Issue #1437 `tar@8.0.2` セキュリティ監査解消および PR #1436 / Issue #1435 Discord 状態重複解消・30fps 連続動画モーション検証・意味論整合統合後の v0.21.0 コード凍結候補）
- Freeze run: [46828049217](https://github.com/rebuildup/my-web-2026/actions/runs/46828049217)
  （`workflow_dispatch` on `release-0-21-0`、conclusion **success**）
- 先行候補記録: [v0.21.0 437b6dda](./attestation-byte-comparison-2026-12-02-437b6dda.md)（v32 候補） / [v0.21.0 001d784c](./attestation-byte-comparison-2026-12-02-001d784c.md)（v31 差戻し前）

## Commands executed

```bash
gh run download 46828049217 \
  -n artifact-attestation-30528d3ab40e039ba387bbbcee1a04b883ab1cd4 \
  -D .tmp/release-manifest/30528d3ab40e039ba387bbbcee1a04b883ab1cd4
gh run download 46828049217 \
  -n cf-build-output-30528d3ab40e039ba387bbbcee1a04b883ab1cd4 \
  -D .tmp/release-bytes/30528d3ab40e039ba387bbbcee1a04b883ab1cd4
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/30528d3ab40e039ba387bbbcee1a04b883ab1cd4/0.21.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/30528d3ab40e039ba387bbbcee1a04b883ab1cd4
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/30528d3ab40e039ba387bbbcee1a04b883ab1cd4 \
     --manifest=.tmp/release-manifest/30528d3ab40e039ba387bbbcee1a04b883ab1cd4/0.21.0/artifact-attestation.json
```

local checkout は `release-0-21-0` head `30528d3a`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `30528d3ab40e039ba387bbbcee1a04b883ab1cd4`、tree clean、project `my-web-2026@0.21.0`、lockfile digest `afe7958b2e7b1d7cb4c77f178dc3d34e941cda9536859b5af78f3ba1954c5392`（918 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,144,442 byte(s), aggregate `sha256:27a248c56a67f6c45e5fa9cc2e3a15fe8d74773be2f0730fedebafaa65ecf66f`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

v32 候補 `437b6dda`（635 file(s), 49,145,547 byte(s), aggregate
`sha256:1a7b6d50…`）との差分は -1,105 bytes — #1435 のインライン Discord
バッジ削除＋右側ヘッダ統合および `calculateRank` 未丸め整理による shipped
bytes の差分として期待どおり。lockfile digest は #1437（`tar@8.0.2`）反映。
secrets scan は clean。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
