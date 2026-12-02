# Phase A attestation + byte comparison — v0.21.0 candidate 2ed45847

- Date: 2026-12-02 (JST)
- Candidate: `release-0-21-0` head `2ed45847d322670e02469b4c7837a2f3a1a87826`
  （PR #1440 merge commit — #1441 v35 タイポグラフィスケール再設計 + #1440 v34 局所アンビエント計器モーション統合後の v0.21.0 コード凍結候補）
- Freeze run: [46882746710](https://github.com/rebuildup/my-web-2026/actions/runs/46882746710)
  （`workflow_dispatch` on `release-0-21-0`、conclusion **success**）
- 先行候補記録: [v0.21.0 30528d3a](./attestation-byte-comparison-2026-12-02-30528d3a.md)（v33 候補） / [v0.21.0 437b6dda](./attestation-byte-comparison-2026-12-02-437b6dda.md)（v32 候補）

## Commands executed

```bash
gh run download 46882746710 \
  -n artifact-attestation-2ed45847d322670e02469b4c7837a2f3a1a87826 \
  -D .tmp/release-manifest/2ed45847d322670e02469b4c7837a2f3a1a87826
gh run download 46882746710 \
  -n cf-build-output-2ed45847d322670e02469b4c7837a2f3a1a87826 \
  -D .tmp/release-bytes/2ed45847d322670e02469b4c7837a2f3a1a87826
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/2ed45847d322670e02469b4c7837a2f3a1a87826/0.21.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/2ed45847d322670e02469b4c7837a2f3a1a87826
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/2ed45847d322670e02469b4c7837a2f3a1a87826 \
     --manifest=.tmp/release-manifest/2ed45847d322670e02469b4c7837a2f3a1a87826/0.21.0/artifact-attestation.json
```

local checkout は `release-0-21-0` head `2ed45847`（= freeze 対象
commit、branch `1442`）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `2ed45847d322670e02469b4c7837a2f3a1a87826`、tree clean、project `my-web-2026@0.21.0`、lockfile digest `afe7958b2e7b1d7cb4c77f178dc3d34e941cda9536859b5af78f3ba1954c5392`（918 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,148,770 byte(s), aggregate `sha256:16750561e8dfb0174b8073d4ad5b315d5773eed2c48f7bf6340e3dfac775777b`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

v33 候補 `30528d3a`（635 file(s), 49,144,442 byte(s), aggregate
`sha256:27a248c5…`）との差分は +4,328 bytes — #1439/#1393 の
`src/http/github-profile/` タイポグラフィラダー・局所アンビエント
モーション・proof スクリプト群による shipped bytes の差分として期待
どおり。lockfile digest は不変（依存追加なし）。secrets scan は clean。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B（merge commit の tag 対象 commit に対する `main` push run）は
release PR merge 後に別記録とする（`docs/release.md` Phase A/B 契約）。
