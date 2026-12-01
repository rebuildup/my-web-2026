# Phase A attestation + byte comparison — v0.20.1 candidate f45f1333

- Date: 2026-12-01 (JST)
- Candidate: `release-0-20-1` head `f45f13338c7940ccdbd177150829171a22b44bc4`
  （#1416 mobile 集計行修正・#1417 §29.8 収束評価・cut commit
  `92245557`・step 9/Phase A 記録 commit の統合 head = v0.20.1
  最終候補）
- Freeze run: [46562601032](https://github.com/rebuildup/my-web-2026/actions/runs/46562601032)
  （`workflow_dispatch` on `release-0-20-1`、conclusion **success**）
- 先行記録: [v0.20.0 fd30048c](./attestation-byte-comparison-2026-11-30-fd30048c.md)

## Commands executed

```bash
gh run download 46562601032 \
  -n artifact-attestation-f45f13338c7940ccdbd177150829171a22b44bc4 \
  -D .tmp/release-manifest/f45f13338c7940ccdbd177150829171a22b44bc4
gh run download 46562601032 \
  -n cf-build-output-f45f13338c7940ccdbd177150829171a22b44bc4 \
  -D .tmp/release-bytes/f45f13338c7940ccdbd177150829171a22b44bc4
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/f45f13338c7940ccdbd177150829171a22b44bc4/0.20.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/f45f13338c7940ccdbd177150829171a22b44bc4
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/f45f13338c7940ccdbd177150829171a22b44bc4 \
     --manifest=.tmp/release-manifest/f45f13338c7940ccdbd177150829171a22b44bc4/0.20.1/artifact-attestation.json
```

local checkout は `release-0-20-1` head `f45f1333`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `f45f1333`、tree clean、project `my-web-2026@0.20.1`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,138,650 byte(s), aggregate `sha256:6688857dd040da82f08c45ee9f81b99b5691a812c32e1ea69ab3e3917b2533f9`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

v0.20.0 最終候補 `fd30048c`（635 file(s), 49,138,587 byte(s),
aggregate `sha256:35ce68a9…`）との差分は +63 bytes — #1416 の
mobile SVG renderer 変更と version bump による shipped bytes の
差分として期待どおり。secrets scan は clean。

round 1（`5ed6b4c0`、記録 commit 前の code candidate）と
**byte 完全一致** — records-only 差分が shipped bytes に影響しない
ことを照合で確認（aggregate digest 同一 `sha256:6688857d…`）。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
