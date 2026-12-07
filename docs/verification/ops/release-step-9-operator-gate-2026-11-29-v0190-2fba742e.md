# release step 9（operator ゲート）実行記録 — v0.19.0 候補 2fba742e（round 5）

- 対象: release ブランチ `release-0-19-0` の freeze 対象 commit
  `2fba742e`（PR #1387 merge 後の head = 最終候補。round 4
  `497baa36` + v22-motion 証跡の `<img>` 埋め込み再生成と撮影
  harness 永続化を含む）
- 状態: **実施済み**。agent が operator 権限のある環境
  （本機の Infisical CLI ログイン済みセッション + Infisical `dev`
  の `CLOUDFLARE_API_TOKEN`）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.19.0 round 4 497baa36](./release-step-9-operator-gate-2026-11-29-v0190-497baa36.md)、
  [v0.19.0 round 3 ab818719](./release-step-9-operator-gate-2026-11-29-v0190-ab818719.md)、
  [v0.19.0 round 2 1386da41](./release-step-9-operator-gate-2026-11-29-v0190-1386da41.md)、
  [v0.19.0 round 1 6915e2eb](./release-step-9-operator-gate-2026-11-29-v0190-6915e2eb.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK` | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（drift_failures=0 / overdue=0 / advisory=5） | **PASS** |
| freeze | CI run [46277827149](https://github.com/rebuildup/my-web-2026/actions/runs/46277827149) `workflow_dispatch` @ `2fba742e` | （Phase A 記録を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=163 keys_inside_allowlist=163 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。round 1〜4 と同一結果（163 keys / allowlist 3 prefix /
outside 0）。#1387 の差分は evidence docs・capture script・
package.json script のみで、R2 key 空間・binding に差分なし。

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
`.tmp/cf-secrets-prod-2fba742e.txt`（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

round 1〜4 と同一の advisory=5。

## 実行上の注記

- round 4 と同一の credential 取得経路
  （`infisical run --env=prod` で R2 audit、`infisical run --env=dev`
  + `.tmp/operator-gate-check.mjs` で session token +
  `CLOUDFLARE_API_TOKEN` をプロセス内供給。値は一切
  表示・記録していない）。`pnpm run X -- --flag` は pnpm 12 で
  `--` が転送されないため、`secrets:status:check` は
  `node scripts/check-secret/rotation-status.mjs --observation=…`
  を直接実行した。

## v0.19.0 固有の補足（最終候補 2fba742e 時点）

- round 4 記録の補足は全て有効。#1387 の差分は evidence・
  harness・script 登録のみで、secret・binding・外部 API・R2 key
  空間の契約面に変更なし。shipped bytes は round 2 以降不変
  （Phase A digest `sha256:20ca1e97…` で 4 連続一致）。
