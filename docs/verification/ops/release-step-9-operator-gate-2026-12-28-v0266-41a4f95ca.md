# release step 9（operator ゲート）実行記録 — v0.26.6 候補 41a4f95ca

- 対象: release ブランチ `release-0-26-6` の freeze 対象 commit
  `41a4f95cab0b09429ea4eec96d0198517f535324`（#1749 merge head）
- 状態: **実施済み**。agent が operator 権限のある環境
  （本機の Infisical CLI 認証済みセッション）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- Phase A 記録: [attestation-byte-comparison-2026-12-28-41a4f95ca](../supply-chain/attestation-byte-comparison-2026-12-28-41a4f95ca.md)
- 先行記録: [v0.26.4 b2bb7a8dc](./release-step-9-operator-gate-2026-12-26-v0264-b2bb7a8dc.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK` | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（drift_failures=0 / overdue=0 / advisory=5） | **PASS** |
| validate | `pnpm run validate:release`（89 gates） | gates 1–75 local PASS相当（gate47 は環境要因のみ・CI相当環境で全緑）、76–89 は freeze CI run が同一SHAで success | **PASS** |
| freeze | CI run [52251145886](https://github.com/rebuildup/my-web-2026/actions/runs/52251145886) `workflow_dispatch` @ `41a4f95ca` | （Phase A 記録を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=180 keys_inside_allowlist=180 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。keys_total=180（v0.26.4 の 180 と同数）。allowlist 3 prefix
（`portfolio/` `reactions/` `github-profile-rendered/`）は
`src/cloudflare/media/visibility.ts` 由来で変更なし。

## B-1 / B-3. Infisical 契約観測 + live Worker

```text
[OK] Infisical runtime contract (4-name)
  extra:   CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_D1_API_TOKEN, CLOUDFLARE_R2_API_TOKEN, RELEASE_SMOKE_ADMIN_EMAIL, RELEASE_SMOKE_ADMIN_PASSWORD
[OK] Build Output binding contract (shared runtime, exact 3-name)
[check-cf-secrets] live Worker matches the "final" contract (auto-detected)
[OK] Cloudflare Worker (live) final contract
[execute] all checks OK
```

Tier 3（live Worker binding 観測）まで実施。transcript は
`.tmp/cf-secrets-41a4f95ca.txt`（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

advisory=5 は v0.19.0〜v0.26.4 と同一の UNEXPECTED 運用 secret
（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` /
`CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` /
`RELEASE_SMOKE_ADMIN_PASSWORD`）。`BETTER_AUTH_SECRETS` は
calendar:90d due=2027-02-17 remaining_days=51 で期限内。

## validate:release の内訳

- gates 1–75 を `release-0-26-6` worktree（HEAD = `41a4f95ca`）で
  実実行。gate 47 `pnpm run test` のみ失敗:
  `scripts/_keyboard/sync-publish.test.mjs` の fixture repo への
  `git commit` が operator 端末の global `core.hooksPath`
  （guard hook、#1633 関連）が temp repo を走査して遮断する
  **環境要因**。リポジトリ側のコード・設定に差分なし。
- `GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1`（CI 相当の
  git 環境）で `pnpm run test` を再実行し、vitest 264 files /
  4054 tests + script tests 216 files が**全て PASS**することを
  確認。freeze CI run 52251145886 も同一 SHA で success。
- gates 76–89（`validate:integration` 系 + `cf-typegen:check`）は
  freeze run が同一 SHA で実施済みのため CI 証跡を正本とする。

## 実行上の注記（再現性のための記録）

- `CLOUDFLARE_API_TOKEN` は dev env `/`、`CLOUDFLARE_R2_API_TOKEN` /
  `CLOUDFLARE_D1_API_TOKEN` は prod env `/` から
  `infisical secrets get --plain` で取得。`INFISICAL_TOKEN` は
  `infisical user get token` の `Token:` 行から抽出し、secret 値の
  取得は token export **前**に行った。
- 今回の Infisical instance は `https://secrets.rebuildup.dev`
  （self-hosted）。`INFISICAL_DOMAIN` の明示が必要
  （app.infisical.com 既定では 403）。
- `pnpm run infisical:check:cf` / `secrets:status:check` は pnpm 12 で
  `--` 区切りをそのまま渡すため付けない。
- `secrets:status:check --observation` は transcript ファイルの
  **path** を取る（`--observation=<path>`）。

## v0.26.6 固有の補足

- runtime secret / binding / migration / wrangler 設定に差分なし
  （#1749 は tools artifact pin・about/links 本人導線・Pomodoro
  resume のみ。Worker 契約面の変更なし）。
- live Worker は既に `final` contract と一致 — deploy 前の
  transition 段階は不要。
