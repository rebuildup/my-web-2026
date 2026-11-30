# release step 9（operator ゲート）実行記録 — v0.20.0 候補 056b4aab

- 対象: release ブランチ `release-0-20-0` の freeze 対象 commit
  `056b4aab`（round 3 最終候補 — round 2 `c605b1b7` に vitals
  実データ・コンパクトさ回復 PR #1404 を統合した head）
- 状態: **実施済み**。agent が operator 権限のある環境
  （本機の Infisical CLI ログイン済みセッション）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/r2-media-key-set-audit.md`](../../runbook/r2-media-key-set-audit.md)、
  [`docs/runbook/secret-rotation-status.md`](../../runbook/secret-rotation-status.md)
- 先行記録: [v0.20.0 round 2 `c605b1b7`](./release-step-9-operator-gate-2026-11-30-v0200-c605b1b7.md)、
  [v0.20.0 round 1 `4e3d7fbb`](./release-step-9-operator-gate-2026-11-30-v0200-4e3d7fbb.md)、
  [v0.19.0 `497baa36`](./release-step-9-operator-gate-2026-11-29-v0190-497baa36.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK` | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`check-secret-rotation-status --observation`） | `OK`（drift_failures=0 / overdue=0 / advisory=5） | **PASS** |
| freeze | CI run [46351607657](https://github.com/rebuildup/my-web-2026/actions/runs/46351607657) `workflow_dispatch` @ `056b4aab` | （Phase A 記録を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=180 keys_inside_allowlist=180 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media-visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。round 1・round 2 と同一の 180 keys。#1404 の差分は
bands.ts markup・test・docs・証跡のみで key 空間に影響なし。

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
`.tmp/cf-secrets-prod-056b4aab.txt`（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

round 1・round 2・v0.19.0 と同一の advisory=5。

## 実行上の注記

- credential 取得経路: `infisical run --env=prod` で R2 audit、
  `infisical run --env=dev` + `.tmp/operator-gate-check.mjs` で
  session token + `CLOUDFLARE_API_TOKEN` をプロセス内供給
  （値は一切表示・記録していない）。round 1 と同一経路。
  補足: `INFISICAL_TOKEN` を `infisical run` の外側 env に置くと
  CLI が machine identity 扱いして `Project ID is required` で
  失敗するため、token は `infisical run` の内側 subshell で取得する
  必要がある（helper がこれを内包）。

## v0.20.0 固有の補足

- round 2 → round 3 の差分は bands.ts の vitals footnote/gap
  （shipped SVG）、router.test.ts、docs/visual、v22-motion 証跡、
  `scripts/audit-github-profile-motion-frames.mjs` の lint 修正のみ。
  secret・binding・外部 API の契約面に変更なし。
- shipped bytes の差分は Phase A 記録
  （`attestation-byte-comparison-2026-11-30-056b4aab.md`）の digest
  `sha256:35ce68a9…` で照合済み。
