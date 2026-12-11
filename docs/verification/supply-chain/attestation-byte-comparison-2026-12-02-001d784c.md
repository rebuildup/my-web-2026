# Phase A attestation + byte comparison — v0.21.0 candidate 001d784c

- Date: 2026-12-02 (JST)
- Candidate: `release-0-21-0` head `001d784c3f6dd24e4eaca01f522f3d0dd0fc3492`
  （#1420–#1429 GitHub プロフィール README 再設計および #1431 依存関係セキュリティ監査解消 + 日付境界テスト修正の統合 head = v0.21.0 コード凍結候補）
- Freeze run: [46781058009](https://github.com/rebuildup/my-web-2026/actions/runs/46781058009)
  （`workflow_dispatch` on `release-0-21-0`、conclusion **success**）
- 先行記録: [v0.20.1 f45f1333](./attestation-byte-comparison-2026-12-01-f45f1333.md)

## Commands executed

```bash
gh run download 46781058009 \
  -n artifact-attestation-001d784c3f6dd24e4eaca01f522f3d0dd0fc3492 \
  -D .tmp/release-manifest/001d784c3f6dd24e4eaca01f522f3d0dd0fc3492
gh run download 46781058009 \
  -n cf-build-output-001d784c3f6dd24e4eaca01f522f3d0dd0fc3492 \
  -D .tmp/release-bytes/001d784c3f6dd24e4eaca01f522f3d0dd0fc3492
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/001d784c3f6dd24e4eaca01f522f3d0dd0fc3492/0.21.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/001d784c3f6dd24e4eaca01f522f3d0dd0fc3492
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/001d784c3f6dd24e4eaca01f522f3d0dd0fc3492 \
     --manifest=.tmp/release-manifest/001d784c3f6dd24e4eaca01f522f3d0dd0fc3492/0.21.0/artifact-attestation.json
```

local checkout は `release-0-21-0` head `001d784c`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `001d784c3f6dd24e4eaca01f522f3d0dd0fc3492`、tree clean、project `my-web-2026@0.21.0`、lockfile digest `5754b5dcddd4c655199e98de08c72c9577184522ad8a91390f38a5ea91a915af`（918 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,135,597 byte(s), aggregate `sha256:6d38150207115da8cb9ec80b5c98b93d38819a91ebd0ed53261b1c18ec0eb0eb`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

v0.20.1 最終候補 `f45f1333`（635 file(s), 49,138,650 byte(s),
aggregate `sha256:6688857d…`）との差分は -3,053 bytes — #1393 の
GitHub プロフィール SVG レンダラ刷新（L GAUGE / v31 統一ゲージ・
書体統一・アイコン導入）および `package.json` 0.21.0 反映による
shipped bytes の差分として期待どおり。secrets scan は clean。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
