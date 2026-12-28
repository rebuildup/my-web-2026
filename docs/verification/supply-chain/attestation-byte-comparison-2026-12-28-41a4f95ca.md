# Phase A attestation + byte comparison — v0.26.6 candidate 41a4f95ca

- Date: 2026-12-28 (JST)
- Candidate: `release-0-26-6` head
  `41a4f95cab0b09429ea4eec96d0198517f535324`
  （#1749 の公開対象: 本人 links 修正 + Pomodoro resume を含む枝の先端）
- Freeze run:
  [52251145886](https://github.com/rebuildup/my-web-2026/actions/runs/52251145886)
  （`workflow_dispatch` on `release-0-26-6`、`github.sha` = candidate、
  conclusion **success**）
- 先行記録:
  [v0.26.4 fb97ff05a](./attestation-byte-comparison-2026-12-26-fb97ff05a.md)

## Commands executed

```bash
gh run download 52251145886 \
  -n artifact-attestation-41a4f95cab0b09429ea4eec96d0198517f535324 \
  -D .tmp/release-manifest/41a4f95cab0b09429ea4eec96d0198517f535324
gh run download 52251145886 \
  -n cf-build-output-41a4f95cab0b09429ea4eec96d0198517f535324 \
  -D .tmp/release-bytes/41a4f95cab0b09429ea4eec96d0198517f535324
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/41a4f95cab0b09429ea4eec96d0198517f535324/0.26.6/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/41a4f95cab0b09429ea4eec96d0198517f535324
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/41a4f95cab0b09429ea4eec96d0198517f535324 \
     --manifest=.tmp/release-manifest/41a4f95cab0b09429ea4eec96d0198517f535324/0.26.6/artifact-attestation.json
```

local checkout は `release-0-26-6` head `41a4f95ca`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、660 file records、`Source commit: 41a4f95cab0b09429ea4eec96d0198517f535324`、project `my-web-2026@0.26.6`、lockfile digest `e56f8e670a54006eea85c4c068f80b299cd8b52be838a9841f9e7fd2a621c21d`（887 resolved package versions）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 660 file(s), 43,994,238 byte(s), aggregate `sha256:176c8ec32cd01d51ddef9e5944cd93da41c9726bded04c43fb133d332bac8852`; SECRETS clean: 217 file(s) scanned, 443 skipped as non-text or oversized |

Operator gates on the same candidate（値は一切出力・記録していない）:

| gate | verdict |
| --- | --- |
| `pnpm run r2:media:audit`（production read-only） | **PASS** — verdict=OK、180/180 keys inside allowlist（prefixes from `src/cloudflare/media/visibility.ts`）、enumeration=complete、diff=none |
| `pnpm run infisical:check:cf --execute --require-live-worker` | **PASS** — `[execute] all checks OK`。Infisical runtime contract (4-name) + Build Output binding contract (3-name) + live Worker `final` contract auto-detected 一致（Tier 3 live Worker 観測込み）。transcript `.tmp/cf-secrets-41a4f95ca.txt`（status-only） |
| `pnpm run secrets:status:check --observation=.tmp/cf-secrets-41a4f95ca.txt` | **PASS** — verdict=OK、rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` / `CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` / `RELEASE_SMOKE_ADMIN_PASSWORD` の UNEXPECTED 5 件、v0.19.0〜v0.26.4 と同一の non-fatal set）。BETTER_AUTH_SECRETS は calendar:90d due=2027-02-17 remaining=51d |

`pnpm run validate:release`（89 gates）の local 実行状況:

- gates 1–75 まで全て実行。唯一の失敗は gate 47 `pnpm run test`
  の `scripts/_keyboard/sync-publish.test.mjs` 2 件で、原因は
  **operator 端末の global `core.hooksPath`（guard hook）が
  fixture の temp repo commit を遮断する環境要因**。コード・
  テスト・リポジトリ設定に差分はなく、CI 非存在の hook のみが
  原因（#1633 の guard v0.2.0 収束作業と同根の既知論点）。
- 同一 SHA で `GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1`
  （CI 相当の git 環境）にて `pnpm run test` を再実行:
  vitest 264 files / 4054 tests + script tests 216 files
  **全て PASS**。
- gates 76–89（`validate:integration` 系: build → bundle budget →
  secret scan → attestation 等 + `cf-typegen:check`）は freeze run
  52251145886 が同一 SHA で success 済みのため、CI 証跡を正本と
  する。local 再実行は build コストのみで新情報を生まない。

## served-bytes 対応の補足（visual verification の前提）

visual 証跡は「attested frozen bytes を実際に serve した状態」で
取得する。確認済みの対応関係:

- preview server（`vite preview`、release-0266-capture worktree、
  port 4199）は `.tmp/release-bytes/41a4f95ca…` の Build Output を
  配信。`GET /assets/BrandGlyph-CZ6DYiS5.js` の応答 bytes が
  artifact 内 `workers/default/assets/assets/BrandGlyph-CZ6DYiS5.js`
  と **byte-identical**（diff 照合済み）。
- D1 / R2 は production の公開面データと同一内容を local persist
  state（`.tmp/d1state`）へ同期してから撮影（portfolio_project 60 /
  portfolio_media 133 / portfolio_link 111 / reactions 138 /
  github_*_snapshot / discord_presence_snapshot / access_* /
  reaction_emoji_catalog、R2 public prefix 全 180 key）。
  認証・管理系テーブル（account/session/user/apikey/verification/
  management_*）は同期対象外 — 公開面は参照しない。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。merge → tag → GitHub Release publish は
人間ゲートのまま。
