# Phase A attestation + byte comparison — v0.21.0 candidate 51c20bc7

- Date: 2026-12-03 (JST)
- Candidate: `release-0-21-0` head `51c20bc719f95fcf8c5dedb6f2fe18ea6a1e868e`
  （PR #1447 merge commit — #1446 Status 右側ブロックのコンパクト化
  （左右バランス改善）統合後の v0.21.0 コード凍結候補）
- Freeze run: [46920707887](https://github.com/rebuildup/my-web-2026/actions/runs/46920707887)
  （`workflow_dispatch` on `release-0-21-0`、conclusion **success**）
- 先行候補記録: [v0.21.0 2ed45847](./attestation-byte-comparison-2026-12-02-2ed45847.md)（v34+v35 統合候補） / [v0.21.0 30528d3a](./attestation-byte-comparison-2026-12-02-30528d3a.md)（v33 候補）

## Commands executed

```bash
SHA=51c20bc719f95fcf8c5dedb6f2fe18ea6a1e868e
gh api repos/rebuildup/my-web-2026/actions/artifacts/<attestation-id>/zip > /tmp/att.zip
unzip -o -q /tmp/att.zip -d .tmp/release-manifest/$SHA
gh api repos/rebuildup/my-web-2026/actions/artifacts/<build-output-id>/zip > /tmp/bo.zip
unzip -o -q /tmp/bo.zip -d .tmp/release-bytes/$SHA
ln -sfn $PWD/.tmp/release-bytes/$SHA .cloudflare/output/v0
node scripts/check-artifact/attestation.mjs \
  --manifest=.tmp/release-manifest/$SHA/0.21.0/artifact-attestation.json \
  --source-sha=$SHA
node scripts/check-build/output-artifact.mjs \
  --artifact-dir=.tmp/release-bytes/$SHA \
  --manifest=.tmp/release-manifest/$SHA/0.21.0/artifact-attestation.json
```

local checkout は `release-0-21-0` head `51c20bc7`（= freeze 対象
commit、branch `1448`）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `51c20bc719f95fcf8c5dedb6f2fe18ea6a1e868e`、tree clean、project `my-web-2026@0.21.0`、lockfile digest `afe7958b2e7b1d7cb4c77f178dc3d34e941cda9536859b5af78f3ba1954c5392`（918 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,148,770 byte(s), aggregate `sha256:6668c63ce7369fcac2b909ec8ea513bde23981cf92213306ffbb0fdd28576e2a`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

先行候補 `2ed45847`（635 file(s), 49,148,770 byte(s), aggregate
`sha256:16750561…`）との差分は aggregate digest のみ — #1446 の
`bands.ts` y 座標変更は shipped bundle のバイト数を変えない
（SVG は実行時生成）ため file 数・総バイト数は同一で、bundle 内容の
差分として digest が変化した。lockfile digest は不変（依存追加なし）。
secrets scan は clean。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B（merge commit の tag 対象 commit に対する `main` push run）は
release PR merge 後に別記録とする（`docs/release.md` Phase A/B 契約）。
