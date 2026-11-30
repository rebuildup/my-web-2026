# Phase A attestation + byte comparison — v0.20.0 candidate 056b4aab

- Date: 2026-11-30 (JST)
- Candidate: `release-0-20-0` head `056b4aabf830361677f23ce4aaa2a3bde22069b9`
  （round 3 候補 — round 2 `c605b1b7` に vitals 実データ・コンパクトさ
  回復 PR #1404（bands.ts footnote 短縮 + gap 詰め + router.test.ts +
  v22-motion 証跡再生成 + §29.6 寸法表更新）と lint 修正を統合した head）
- Freeze run: [46351607657](https://github.com/rebuildup/my-web-2026/actions/runs/46351607657)
  （`workflow_dispatch` on `release-0-20-0`、conclusion **success**）
- 先行 round: [c605b1b7 round 2](./attestation-byte-comparison-2026-11-30-c605b1b7.md)、
  [4e3d7fbb round 1](./attestation-byte-comparison-2026-11-30-4e3d7fbb.md)

## Commands executed

```bash
gh run download 46351607657 \
  -n artifact-attestation-056b4aabf830361677f23ce4aaa2a3bde22069b9 \
  -D .tmp/release-manifest/056b4aabf830361677f23ce4aaa2a3bde22069b9
gh run download 46351607657 \
  -n cf-build-output-056b4aabf830361677f23ce4aaa2a3bde22069b9 \
  -D .tmp/release-bytes/056b4aabf830361677f23ce4aaa2a3bde22069b9
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/056b4aabf830361677f23ce4aaa2a3bde22069b9/0.20.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/056b4aabf830361677f23ce4aaa2a3bde22069b9
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/056b4aabf830361677f23ce4aaa2a3bde22069b9 \
     --manifest=.tmp/release-manifest/056b4aabf830361677f23ce4aaa2a3bde22069b9/0.20.0/artifact-attestation.json
```

local checkout は `release-0-20-0` head `056b4aab`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `056b4aab`、tree clean、project `my-web-2026@0.20.0`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,138,587 byte(s), aggregate `sha256:35ce68a93a78414854d260931ea4670248aae1e959a5be972590dac621d48c47`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

round 2（49,138,590 bytes / `sha256:72f80f8f…`）から **−3 bytes** —
PR #1404 の vitals footnote 短縮（`contributed projects` →
`contributed repos`、−3 文字）と strip→footnote gap 詰め
（`SPACE.s4`→`SPACE.s2`）による shipped SVG 差分。docs・verification
証跡・test のみの差分は bytes に影響しない。差分方向・規模は変更
内容と整合。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
