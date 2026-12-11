# release step 9（operator ゲート）実行記録 — v0.18.1 候補 fbfeb433

- 対象: release ブランチ `release-0-18-1` の freeze 対象 commit
  `fbfeb433`（PR #1351 merge 後の head = 最終候補。#1349 Identity
  aux-module 再構成 + release cut `e4be8f42` + publication evidence
  修復 `49ccb399` を全て含む）
- 状態: **実施済み**。agent が operator 権限のある環境
  （本機の Infisical CLI 認証済みセッション）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.18.0 a5863f74](./release-step-9-operator-gate-2026-11-29-v0180-a5863f74.md)、
  [v0.17.0 2ef09c67](./release-step-9-operator-gate-2026-11-28-v0170-2ef09c67.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK` | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（drift_failures=0 / overdue=0 / advisory=5） | **PASS** |
| freeze | CI run [46200596103](https://github.com/rebuildup/my-web-2026/actions/runs/46200596103) `workflow_dispatch` @ `fbfeb433` | （Phase A 記録を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=163 keys_inside_allowlist=163 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=2 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。v0.18.0 と同一の 163 keys、allowlist 差分なし
（#1349 は SVG 描画コードのみで Worker binding・R2 資産に
差分を持ち込まない）。

## B-1 / B-3. Infisical 契約観測 + live Worker

```text
[OK] Infisical runtime contract (4-name)
  extra:   CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_D1_API_TOKEN, CLOUDFLARE_R2_API_TOKEN, RELEASE_SMOKE_ADMIN_EMAIL, RELEASE_SMOKE_ADMIN_PASSWORD
[OK] Build Output binding contract (shared runtime, exact 3-name)
[check-cf-secrets] live Worker matches the "final" contract (auto-detected)
[OK] Cloudflare Worker (live) final contract
[execute] all checks OK
```

Tier 3（live Worker binding 観測）まで実施 — v0.18.0 と同じ
`final contract` 一致。transcript は `.tmp/cf-secrets-prod-fbfeb433.txt`
（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

v0.18.0 と同一の advisory=5（`UNEXPECTED` の運用 secret 5 件は契約外だが
既知・記録済み）。

## 実行上の注記（再現性のための記録）

- `CLOUDFLARE_API_TOKEN` は dev env `/`、`CLOUDFLARE_R2_API_TOKEN` は
  prod env `/` から `infisical secrets get --plain` で取得
  （`INFISICAL_API_URL=https://secrets.rebuildup.dev/api` を CLI に
  明示。script 側は `/api` を自前で付けるため unset して既定値を使用）。
- `pnpm run infisical:check:cf` は pnpm 12 では `--` 区切りを
  script へそのまま渡すため付けない（`unknown argument: --` で
  fail する）。`secrets:status:check` の `--observation=` も同様。
- `INFISICAL_TOKEN` は `infisical user get token` の `Token:` 行から
  `awk '/^Token: /{print $2}'` で抽出。secret 値の取得は
  `INFISICAL_TOKEN` の export **前**に行う制約は v0.16.0〜v0.18.0 と同じ。
- exec 経由の環境変数はコマンドを跨いで保持されないため、
  token 取得と gate 実行は同一コマンド内で完結させた。
- ローカル disk が 100% に達し artifact download が失敗したため、
  `~/Library/Caches/{cargo-xwin,Homebrew}`（再生成可能な cache）を
  削除して復旧。他セッションの worktree・`.tmp` には触れていない。

## v0.18.1 固有の補足（最終候補 fbfeb433 時点）

- runtime secret / binding / migration / wrangler 設定に差分なし
- リリース内容は `/identity` SVG の構図変更（#1349）と
  portfolio release-assets の version staging のみで、
  配信・secret・binding の契約面に変更を持ち込まない
- リリース途中で `publication:write` を submodule 未初期化の
  worktree で実行した偽 delta（tool 同梱 external URL の欠落）を
  検出し、submodule 初期化後に main の記録と byte 同一であることを
  確認して復元した（`49ccb399`）。最終候補の publication
  snapshot は main と同一内容。
