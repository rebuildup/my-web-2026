# release step 9（operator ゲート）実行記録 — v0.20.0 候補 fd30048c

- 対象: release ブランチ `release-0-20-0` の freeze 対象 commit
  `fd30048c`（round 4 最終候補 — round 3 `056b4aab` に ops 更新保証
  runbook 再設計・監査 script 修正を統合した head）
- 状態: **実施済み**。agent が operator 権限のある環境
  （本機の Infisical CLI ログイン済みセッション）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.20.0 round 3 `056b4aab`](./release-step-9-operator-gate-2026-11-30-v0200-056b4aab.md)、
  [v0.20.0 round 2 `c605b1b7`](./release-step-9-operator-gate-2026-11-30-v0200-c605b1b7.md)、
  [v0.19.0 `497baa36`](./release-step-9-operator-gate-2026-11-29-v0190-497baa36.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK` | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`check-secret-rotation-status --observation`） | `OK`（drift_failures=0 / overdue=0 / advisory=5） | **PASS** |
| freeze | CI run [46399791477](https://github.com/rebuildup/my-web-2026/actions/runs/46399791477) `workflow_dispatch` @ `fd30048c` | （Phase A 記録を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=180 keys_inside_allowlist=180 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。round 1〜3 と同一の 180 keys。round 3→4 の差分は
runbook・docs・script のみで key 空間・secret 契約に影響なし。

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
`.tmp/cf-secrets-prod-fd30048c.txt`（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

round 1〜3・v0.19.0 と同一の advisory=5。

## 実行上の注記

- credential 取得経路: `infisical run --env=prod` で R2 audit、
  `infisical run --env=dev` + `.tmp/operator-gate-check.mjs` で
  session token + `CLOUDFLARE_API_TOKEN` をプロセス内供給
  （値は一切表示・記録していない）。round 1 と同一経路。

## v0.20.0 固有の補足

- round 3 → round 4 の差分は `docs/runbook/sync-jobs-runtime.md`
  （ops 更新手順を per-tag release dir + atomic `current` symlink へ
  再設計 — 更新失敗時に前回正常版が稼働し続けることを構造的に保証）、
  `docs/visual/github-profile-readme.md`、監査 script のみ。
  secret・binding・外部 API の契約面に変更なし。
- shipped bytes は round 3 と完全一致（Phase A 記録
  `attestation-byte-comparison-2026-11-30-fd30048c.md`、digest
  `sha256:35ce68a9…`）。
- ops 環境側では同日中に `~/work/my-web-2026-ops` を
  `releases/v0.19.0` + `current` symlink 構成へ移行済みで、
  plist 3 件を `current` 経由に更新・再登録し、discord-presence の
  `pushed` を確認済み（本 runbook の Layout/Job contract 通り）。
