# release step 9（operator ゲート）実行記録 — v0.20.0 候補 4e3d7fbb

- 対象: release ブランチ `release-0-20-0` の freeze 対象 commit
  `4e3d7fbb`（#1396 ops 環境分離・#1397 v24 構図証跡・#1401
  proposal H 実装の統合 head = round 1 最終候補）
- 状態: **実施済み**。agent が operator 権限のある環境
  （本機の Infisical CLI ログイン済みセッション + Infisical `dev`
  の `CLOUDFLARE_API_TOKEN`）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.19.0 497baa36](./release-step-9-operator-gate-2026-11-29-v0190-497baa36.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK` | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（drift_failures=0 / overdue=0 / advisory=5） | **PASS** |
| freeze | CI run [46335422165](https://github.com/rebuildup/my-web-2026/actions/runs/46335422165) `workflow_dispatch` @ `4e3d7fbb` | （Phase A 記録を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=180 keys_inside_allowlist=180 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。v0.19.0 の 163 keys から **+17** — #1331 の rendered
variant 事前生成資産（`/github-profile/*` rendered SVG）が R2 に
追加された分で、全件 allowlist 内。#1393/#1394 の差分は key 空間に
影響しない。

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
`.tmp/cf-secrets-prod-4e3d7fbb.txt`（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

v0.19.0 と同一の advisory=5。

## 実行上の注記

- v0.19.0 round 4 と同一の credential 取得経路
  （`infisical run --env=prod` で R2 audit、`infisical run --env=dev`
  + `.tmp/operator-gate-check.mjs` で session token +
  `CLOUDFLARE_API_TOKEN` をプロセス内供給。値は一切
  表示・記録していない）。

## v0.20.0 固有の補足

- #1394（ops 環境分離）の差分は launchd plist の `cd` 先と runbook
  のみで、secret・binding・外部 API の契約面に変更なし。
  sync ジョブは既に `~/work/my-web-2026-ops`（v0.19.0 tag pin）で
  運用中であり、v0.20.0 公開後に ops checkout の tag を更新する
  手順は `docs/runbook/sync-jobs-runtime.md` に記録済み。
- #1393 の SVG renderer 変更は request-time の markup のみで、
  secret・binding・外部 API に影響なし。shipped bytes の差分は
  Phase A 記録（`attestation-byte-comparison-2026-11-30-4e3d7fbb.md`）
  の digest `sha256:c5cebfd4…` で照合済み。
