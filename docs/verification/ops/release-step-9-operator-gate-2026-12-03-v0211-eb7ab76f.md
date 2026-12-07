# release step 9（operator ゲート）実行記録 — v0.21.1 候補 eb7ab76f

- 対象: release ブランチ `release-0-21-1` の freeze 対象 commit
  `eb7ab76f23133cec5b7f0bd77b8ef2f8a5d56ba0`（#1451 / PR #1452
  GitHub プロフィール SVG render-contract 世代識別の統合 head）
- 状態: **実施済み**。agent が operator 権限のある環境（本機の
  Infisical CLI ログイン済みセッション）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.21.0 30528d3a](./release-step-9-operator-gate-2026-12-02-v0210-30528d3a.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK`（180/180 allowlist 内、`diff=none`） | **PASS** |
| B-1 | Infisical prod 契約観測（`check-cf-secrets --execute --environment=prod`） | `all checks OK` | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（`drift_failures=0` / `overdue=0` / `advisory=5`） | **PASS** |
| freeze | CI run [47012469567](https://github.com/rebuildup/my-web-2026/actions/runs/47012469567) `workflow_dispatch` @ `eb7ab76f` | （[Phase A 記録](../supply-chain/attestation-byte-comparison-2026-12-03-eb7ab76f.md)を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] source=production target=production bucket=my-web-2026
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=180 keys_inside_allowlist=180 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。v0.21.0 と同一の 180 keys。

## B-1. Infisical 契約観測

```text
[check-cf-secrets] environment=prod
[check-cf-secrets] account=c6ab6651a5d4d6d0d07686bbd3c3d56f worker=my-web-2026
[check-cf-secrets] deploy-time secret bindings=["BETTER_AUTH_SECRETS","MY_WEB_2026_CONSUMER_API_KEY","GOOGLE_ANALYTICS_MEASUREMENT_ID","GITHUB_README_STATS_PAT_1","DISCORD_PRESENCE_USER_ID"] (no Build Output; using the shared contract)
[OK] Infisical runtime contract (4-name)
  extra:   CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_D1_API_TOKEN, CLOUDFLARE_R2_API_TOKEN, RELEASE_SMOKE_ADMIN_EMAIL, RELEASE_SMOKE_ADMIN_PASSWORD
[OK] Build Output binding contract (shared runtime, exact 3-name)
[execute] [NOTE] Tier 3 (live Worker) skipped: CLOUDFLARE_API_TOKEN not set. Set it to enable drift detection against actual bound Worker secrets.
[execute] all checks OK
```

Tier 2 は Build Output を download せず shared contract で検査
（binding 構成は v0.21.0 から不変の patch release で、freeze run の
`artifact:attestation:check` が Build Output binding contract を
別途証明済み）。Tier 3（live Worker binding 観測）は
`CLOUDFLARE_API_TOKEN` が Infisical prod に存在しないため skip —
v0.21.0 記録時と同じ credential 状態。transcript は status-only
（値なし）。

## B-2. secret 名 parity 分類

`secrets:status:check --observation=/tmp/cf-secrets-prod.txt`:

```text
[secret-status] verdict=OK reason=-
[secret-status] observation=observed environment=prod
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

5 つの runtime-required contract name は全て `MATCH`。
`UNEXPECTED` は Infisical prod にのみ存在する運用 token
（`CLOUDFLARE_*` / `RELEASE_SMOKE_*`）で、Worker contract 外の
管理用 credential として v0.21.0 と同じ状態。
