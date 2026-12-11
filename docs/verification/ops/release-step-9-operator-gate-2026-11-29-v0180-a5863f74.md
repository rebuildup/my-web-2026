# release step 9（operator ゲート）実行記録 — v0.18.0 候補 a5863f74

- 対象: release ブランチ `release-0-18-0` の freeze 対象 commit
  `a5863f74`（PR #1335 merge 後の head = 最終候補。#1314 identity
  分割 + v20 review 局所修正、#1333 stack static delivery、
  AGENTS.md worktree 運用ルールを全て含む）
- 状態: **実施済み**。agent が operator 権限のある環境
  （本機の Infisical CLI 認証済みセッション）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.17.0 2ef09c67](./release-step-9-operator-gate-2026-11-28-v0170-2ef09c67.md)、
  [v0.16.0 dd4f5ebc](./release-step-9-operator-gate-2026-11-28-v0160-dd4f5ebc.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK` | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（drift_failures=0 / overdue=0 / advisory=5） | **PASS** |
| freeze | CI run [46169610508](https://github.com/rebuildup/my-web-2026/actions/runs/46169610508) `workflow_dispatch` @ `a5863f74` | （Phase A 記録を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=163 keys_inside_allowlist=163 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=2 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。v0.17.0 と同一の 163 keys、allowlist 差分なし
（#1314/#1333 は Worker binding・R2 資産に差分を持ち込まない。
stack static asset は `public/` のコミット済みファイルで R2
オブジェクトではない）。

## B-1 / B-3. Infisical 契約観測 + live Worker

```text
[OK] Infisical runtime contract (4-name)
  extra:   CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_D1_API_TOKEN, CLOUDFLARE_R2_API_TOKEN, RELEASE_SMOKE_ADMIN_EMAIL, RELEASE_SMOKE_ADMIN_PASSWORD
[OK] Build Output binding contract (shared runtime, exact 3-name)
[check-cf-secrets] live Worker matches the "final" contract (auto-detected)
[OK] Cloudflare Worker (live) final contract
[execute] all checks OK
```

Tier 3（live Worker binding 観測）まで実施 — v0.17.0 と同じ
`final contract` 一致。transcript は `.tmp/cf-secrets-prod-a5863f74.txt`
（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

v0.17.0 と同一の advisory=5（`UNEXPECTED` の運用 secret 5 件は契約外だが
既知・記録済み）。

## 実行上の注記（再現性のための記録）

- `CLOUDFLARE_API_TOKEN` は dev env `/` のみに、
  `CLOUDFLARE_R2_API_TOKEN` は prod env `/` のみに存在する構成は
  v0.17.0 と同一（今回も同じ配置を確認）。
- Infisical の接続先は self-hosted `https://secrets.rebuildup.dev/api`
  （`INFISICAL_API_URL` を明示。未指定だと app.infisical.com を叩いて
  403 になる）。`infisical secrets get` には `--projectId`
  （`.infisical.json#workspaceId`）が必要。
- `INFISICAL_TOKEN` は `infisical user get token` の `Token:` 行から
  `awk '/^Token: /{print $2}'` で抽出。secret 値の取得は
  `INFISICAL_TOKEN` の export **前**に行う制約は v0.16.0/v0.17.0 と同じ。
- `pnpm run secrets:status:check` は `--observation=`（pnpm の `--`
  区切りを付けない）で渡す。
- exec 経由の環境変数はコマンドを跨いで保持されないため、
  token 取得と gate 実行は同一コマンド内で完結させた。

## v0.18.0 固有の補足（最終候補 a5863f74 時点）

- runtime secret / binding / migration / wrangler 設定に差分なし
- リリース内容は github-profile surface の変更（identity 分割・
  stack static asset 化）と AGENTS.md の運用ルール明文化のみで、
  配信・secret・binding の契約面に変更を持ち込まない
- `/github-profile/stack/*.svg` は `public/` の静的資産として
  `/github-profile/*` の既存 `Cache-Control: public, max-age=86400`
  が適用される（`public/_headers`、works webp と同一ポリシー）
