# release step 9（operator ゲート）実行記録 — v0.20.1 候補 f45f1333

- 対象: release ブランチ `release-0-20-1` の freeze 対象 commit
  `f45f13338c7940ccdbd177150829171a22b44bc4`（#1416 mobile 集計行
  修正・#1417 §29.8 収束評価・cut commit の統合 head）
- 状態: **実施済み**。agent が operator 権限のある環境
  （本機の Infisical CLI ログイン済みセッション + Infisical `dev`
  の `CLOUDFLARE_API_TOKEN`）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.20.0 fd30048c](./release-step-9-operator-gate-2026-11-30-v0200-fd30048c.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK` | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（drift_failures=0 / overdue=0 / advisory=5） | **PASS** |
| freeze | CI run [46562601032](https://github.com/rebuildup/my-web-2026/actions/runs/46562601032) `workflow_dispatch` @ `f45f1333` | （Phase A 記録を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=180 keys_inside_allowlist=180 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。v0.20.0 と同一の 180 keys。#1416 の差分は request-time の
SVG markup のみで R2 key 空間に影響しない。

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
`.tmp/cf-secrets-prod-f45f1333.txt`（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

v0.20.0 と同一の advisory=5。

## 実行上の注記

- v0.20.0 と同一の credential 取得経路
  （`infisical run --env=prod` で R2 audit、`infisical run --env=dev`
  + `.tmp/operator-gate-check.mjs` で session token +
  `CLOUDFLARE_API_TOKEN` をプロセス内供給。値は一切
  表示・記録していない）。

## v0.20.1 固有の補足

- #1416 の差分は `src/http/github-profile/data/bands.ts` の mobile
  aggregate 行 label 幅とその test、および docs/verification 証跡
  のみ。secret・binding・外部 API・R2 key 空間の契約面に変更なし。
- cut commit は `package.json` version と
  `release-assets/portfolio/0.20.1/`（0.20.0 から version 参照のみ
  差し替え）のみで、publication surface は無変更
  （105 public URLs, +0/-0 を `publication:check` で確認）。
