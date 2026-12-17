# Phase A attestation + byte comparison — v0.24.0 candidate 5f69577f

- Date: 2026-12-17 (JST)
- Candidate: `release-0-24-0` head `5f69577f9e42ddfa0a9baf417fe981cd20403007`
  （#1516 v0.23.1 統合退行の修復 — PR #1529 の merge commit `7d6e84845`
  と bundle budget 再導出 commit を含む head）
- Freeze run: [50037579772](https://github.com/rebuildup/my-web-2026/actions/runs/50037579772)
  （`workflow_dispatch` on `release-0-24-0`、conclusion **success**）

## Commands executed

```bash
gh run download 50037579772 \
  -n artifact-attestation-5f69577f9e42ddfa0a9baf417fe981cd20403007 \
  -D .tmp/freeze-5f69577f9e42ddfa0a9baf417fe981cd20403007/attestation
gh run download 50037579772 \
  -n cf-build-output-5f69577f9e42ddfa0a9baf417fe981cd20403007 \
  -D .tmp/freeze-5f69577f9e42ddfa0a9baf417fe981cd20403007/build-output
node scripts/check-artifact/attestation.mjs \
  --manifest=.tmp/freeze-5f69577f9e42ddfa0a9baf417fe981cd20403007/attestation/0.24.0/artifact-attestation.json \
  --artifact-dir=.tmp/freeze-5f69577f9e42ddfa0a9baf417fe981cd20403007/build-output \
  --source-sha=5f69577f9e42ddfa0a9baf417fe981cd20403007
node scripts/check-build/output-artifact.mjs \
  --artifact-dir=.tmp/freeze-5f69577f9e42ddfa0a9baf417fe981cd20403007/build-output \
  --manifest=.tmp/freeze-5f69577f9e42ddfa0a9baf417fe981cd20403007/attestation/0.24.0/artifact-attestation.json
```

local checkout は `release-0-24-0` head `5f69577f9`（= freeze 対象 commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、656 file records、source commit `5f69577f9e42ddfa0a9baf417fe981cd20403007`、tree clean、project `my-web-2026@0.24.0`、lockfile digest `3020cb2b9af82533f6f6029427a9cc95bcff0752678bef64375999c26df81f3a`（917 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 656 file(s), 49,442,111 byte(s), aggregate `sha256:9d84b8f0e304b8a13f7fdad6456cb33baaaae4301c091bcfec2d9c7c1d8710e7`; SECRETS clean: 213 file(s) scanned, 443 skipped |

v0.22.0 候補（643 file(s), 49,268,494 byte(s), aggregate
`sha256:61b73b46…`、lockfile digest `afe7958b…` / 918 resolved）とは
**byte 非同一** — #1516 の UI 復元（Panda 抽出漏れ修復・HeroFlow
全幅化・リアクションチップ状態・同意バー/フッター/カウンタ再構成）
を含み shipped bytes に影響する。lockfile digest も
`3020cb2b…` / 917 resolved に変化しており、v0.22.0 以降の
中間リリースを含む依存差分を反映している（#1516 自体は依存追加なし）。

## Re-freeze on evidence head 043a1eac

Phase A / step 9 記録 commit（`043a1eac`、docs のみ）を含む
release head で再度 freeze run を実行し、byte 同一性を確認した。

- Freeze run: [50050098884](https://github.com/rebuildup/my-web-2026/actions/runs/50050098884)
  （`workflow_dispatch` on `release-0-24-0`、conclusion **success**）
- 成果物: `artifact-attestation-043a1eac129935177c3df32b69ef7baa453bffe7` / `cf-build-output-043a1eac129935177c3df32b69ef7baa453bffe7`
- `artifact:attestation:check` / `artifact:bytes:check`: **PASS**
- aggregate `sha256:9d84b8f0e304b8a13f7fdad6456cb33baaaae4301c091bcfec2d9c7c1d8710e7`
  —— `5f69577f9` と **byte 同一**（656 files / 49,442,111 bytes）。
  証跡 docs の追加は shipped bytes に影響しないことが実測で確認できた。

## Re-freeze on review-fix head 5251b235f

PR #1530 の未解決 review thread 対応として a11y 修正
（`5251b235f`、AnalyticsConsent tooltip の hoverable 化 +
PageHero `titleEn` の `lang="en"`）を含む head で freeze を
再実行した。code 変更を含むため byte は `5f69577f9` と非同一。

- Freeze run: [50059145332](https://github.com/rebuildup/my-web-2026/actions/runs/50059145332)
  （`workflow_dispatch` on `release-0-24-0`、conclusion **success**）
- 成果物: `artifact-attestation-5251b235f903ff4a9fda77b0e9197045e994f06a` / `cf-build-output-5251b235f903ff4a9fda77b0e9197045e994f06a`
- `artifact:attestation:check`: **PASS** — source commit
  `5251b235f903ff4a9fda77b0e9197045e994f06a`、656 file records、
  lockfile digest 不変（`3020cb2b…` / 917 resolved）
- `artifact:bytes:check`: **PASS** — 656 file(s),
  49,444,188 byte(s), aggregate
  `sha256:23dc7f4585c6cde69b0a4c6b52a8e7131806ba346603f26abf9fd94cb0a48498`;
  SECRETS clean（213 file(s) scanned）
- `5f69577f9`（49,442,111 B / `sha256:9d84b8f0…`）との差分は
  a11y 修正 2 file の shipped bytes への反映分のみ。

## Re-freeze on final head d9a2f0b05

review-fix 記録 commit（`d9a2f0b05`、docs のみ）を含む
release head — merge 対象の最終 candidate — で freeze を再実行し、
byte 同一性を確認した。

- Freeze run: [50065399555](https://github.com/rebuildup/my-web-2026/actions/runs/50065399555)
  （`workflow_dispatch` on `release-0-24-0`、conclusion **success**）
- 成果物: `artifact-attestation-d9a2f0b0555303fc28355dd7008bd9d1a5d67b9e` / `cf-build-output-d9a2f0b0555303fc28355dd7008bd9d1a5d67b9e`
- `artifact:attestation:check`: **PASS** — source commit
  `d9a2f0b0555303fc28355dd7008bd9d1a5d67b9e`、tree clean、656 file
  records、lockfile digest 不変（`3020cb2b…` / 917 resolved）、
  unsigned
- `artifact:bytes:check`: **PASS** — 656 file(s),
  49,444,188 byte(s), aggregate
  `sha256:23dc7f4585c6cde69b0a4c6b52a8e7131806ba346603f26abf9fd94cb0a48498`;
  SECRETS clean（213 file(s) scanned）
- aggregate は `5251b235f` と **byte 同一**。`d9a2f0b05` の変更は
  本記録と step 9 operator gate 記録の docs のみであり、shipped
  bytes に影響しないことが実測で確認できた。

## Re-freeze on record head f709da458

本記録の d9a2f0b05 節追記 commit（`f709da458`、docs のみ）を含む
release head で freeze を再実行し、byte 同一性を確認した。

- Freeze run: [50071908599](https://github.com/rebuildup/my-web-2026/actions/runs/50071908599)
  （`workflow_dispatch` on `release-0-24-0`、conclusion **success**）
- 成果物: `artifact-attestation-f709da4588ecc3a35b06efb88427e4e0b6c5eaf8` / `cf-build-output-f709da4588ecc3a35b06efb88427e4e0b6c5eaf8`
- `artifact:attestation:check`: **PASS** — source commit
  `f709da4588ecc3a35b06efb88427e4e0b6c5eaf8`、tree clean、656 file
  records、lockfile digest 不変（`3020cb2b…` / 917 resolved）、
  unsigned
- `artifact:bytes:check`: **PASS** — 656 file(s),
  49,444,188 byte(s), aggregate
  `sha256:23dc7f4585c6cde69b0a4c6b52a8e7131806ba346603f26abf9fd94cb0a48498`;
  SECRETS clean（213 file(s) scanned）
- aggregate は `5251b235f` / `d9a2f0b05` と **byte 同一**。

## Scope note

- attested scope は `github-actions-production-build-output` のみ。
  Phase B はタグ対象 commit の **CI run が生成した同一成果物**と
  manifest の byte 照合であり、Cloudflare へ配備されたバイトとの
  同一性は保証しない（`docs/release.md` §9.1）。配備済みバイトは
  attestation の対象外であり、post-deploy smoke は稼働状態の確認で
  あって byte 同一性の検証ではない。
- 本記録は freeze run `50037579772` の成果物に対する Phase A。
  release PR merge 後の main push run に対する Phase B は別記録。
