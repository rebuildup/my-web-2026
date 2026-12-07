# release step 9（operator ゲート）実行記録 — v0.20.0 候補 0fc4f27d

- 対象: release ブランチ `release-0-20-0` の freeze 対象 commit
  `0fc4f27d`（round 5 最終候補 — round 4 `fd30048c` に runbook 更新
  手順の部分失敗対策強化を統合した head）
- 状態: **実施済み**。agent が operator 権限のある環境
  （本機の Infisical CLI ログイン済みセッション）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.20.0 round 4 `fd30048c`](./release-step-9-operator-gate-2026-11-30-v0200-fd30048c.md)、
  [v0.20.0 round 3 `056b4aab`](./release-step-9-operator-gate-2026-11-30-v0200-056b4aab.md)、
  [v0.19.0 `497baa36`](./release-step-9-operator-gate-2026-11-29-v0190-497baa36.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK` | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`check-secret-rotation-status --observation`） | `OK`（drift_failures=0 / overdue=0 / advisory=5） | **PASS** |
| freeze | CI run [46405031934](https://github.com/rebuildup/my-web-2026/actions/runs/46405031934) `workflow_dispatch` @ `0fc4f27d` | （Phase A 記録を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=180 keys_inside_allowlist=180 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。round 1〜4 と同一の 180 keys。round 4→5 の差分は runbook の
みで key 空間・secret 契約に影響なし。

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
`.tmp/cf-secrets-prod-0fc4f27d.txt`（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

round 1〜4・v0.19.0 と同一の advisory=5。

## 実行上の注記

- credential 取得経路: `infisical run --env=prod` で R2 audit、
  `infisical run --env=dev` + `.tmp/operator-gate-check.mjs` で
  session token + `CLOUDFLARE_API_TOKEN` をプロセス内供給
  （値は一切表示・記録していない）。round 1 と同一経路。

## v0.20.0 固有の補足

- round 4 → round 5 の差分は `docs/runbook/sync-jobs-runtime.md`
  のみ（更新手順の abort ゲート・atomic flip・daemon 検証/rollback
  強化）。secret・binding・外部 API の契約面に変更なし。
- shipped bytes は round 3・4 と完全一致（Phase A 記録
  `attestation-byte-comparison-2026-11-30-0fc4f27d.md`、digest
  `sha256:35ce68a9…`）。
- ops 環境の `releases/` + `current` symlink 構成は本 round の
  runbook 記述と一致する形で適用済み（plist は `current` 経由）。
