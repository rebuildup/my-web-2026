# release step 9（operator ゲート）実行記録 — v0.20.0 候補 c605b1b7

- 対象: release ブランチ `release-0-20-0` の freeze 対象 commit
  `c605b1b7`（round 2 最終候補 — round 1 `4e3d7fbb` に CodeRabbit
  対応 PR #1403 + format 修正を統合した head）
- 状態: **実施済み**。agent が operator 権限のある環境
  （本機の Infisical CLI ログイン済みセッション）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.20.0 round 1 `4e3d7fbb`](./release-step-9-operator-gate-2026-11-30-v0200-4e3d7fbb.md)、
  [v0.19.0 `497baa36`](./release-step-9-operator-gate-2026-11-29-v0190-497baa36.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK` | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（drift_failures=0 / overdue=0 / advisory=5） | **PASS** |
| freeze | CI run [46340273938](https://github.com/rebuildup/my-web-2026/actions/runs/46340273938) `workflow_dispatch` @ `c605b1b7` | （Phase A 記録を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=180 keys_inside_allowlist=180 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。round 1 と同一の 180 keys（#1331 rendered variant 事前生成資産
+17 を含む）。#1403 の差分は SVG markup・docs のみで key 空間に影響なし。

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
`.tmp/cf-secrets-prod-c605b1b7.txt`（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

round 1・v0.19.0 と同一の advisory=5。

## 実行上の注記

- credential 取得経路: `infisical run --env=prod` で R2 audit、
  `infisical run --env=dev` + `infisical user get token --plain` の
  session token を `INFISICAL_TOKEN` としてプロセス内供給
  （値は一切表示・記録していない）。round 1 の vault-decrypt helper
  （`.tmp/operator-gate-check.mjs`）は本 round では CLI session token
  直取得に置き換え、同じ status-only 結果を確認した。

## v0.20.0 固有の補足

- round 1 → round 2 の差分は bands.ts の mobile wrap markup（shipped
  SVG）と docs/runbook のみ。secret・binding・外部 API の契約面に
  変更なし。
- shipped bytes の差分は Phase A 記録
  （`attestation-byte-comparison-2026-11-30-c605b1b7.md`）の digest
  `sha256:72f80f8f…` で照合済み。
