# release step 9（operator ゲート）実行記録 — v0.21.0 候補 437b6dda

- 対象: release ブランチ `release-0-21-0` の freeze 対象 commit
  `437b6dda1d1e236e262617b14542a9364be876c6`（#1393 GitHub プロフィール
  README 刷新一式・#1430 依存関係セキュリティ監査解消・#1433 v31 差戻し
  是正＋上流 `calculateRank` 復元統合 head）
- 状態: **実施済み**。agent が operator 権限のある環境（本機の
  Infisical CLI ログイン済みセッション + Infisical `prod` / `dev`
  のプロセス内注入）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.21.0 001d784c](./release-step-9-operator-gate-2026-12-02-v0210-001d784c.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK`（180/180 allowlist 内、`diff=none`） | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 2 Build Output・Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（`drift_failures=0` / `overdue=0` / `advisory=5`） | **PASS** |
| freeze | CI run [46794722073](https://github.com/rebuildup/my-web-2026/actions/runs/46794722073) `workflow_dispatch` @ `437b6dda` | （[Phase A 記録](../supply-chain/attestation-byte-comparison-2026-12-02-437b6dda.md)を参照） | **PASS** |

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

exit 0。v0.20.1 / v0.21.0 候補 `001d784c` と同一の 180 keys。

## B-1 / B-3. Infisical 契約観測 + live Worker

```text
[check-cf-secrets] environment=prod
[check-cf-secrets] account=c6ab6651a5d4d6d0d07686bbd3c3d56f worker=my-web-2026
[check-cf-secrets] deploy-time secret bindings=["BETTER_AUTH_SECRETS","DISCORD_PRESENCE_USER_ID","GITHUB_README_STATS_PAT_1","GOOGLE_ANALYTICS_MEASUREMENT_ID","MY_WEB_2026_CONSUMER_API_KEY"] (from Build Output, mode=production)
[OK] Infisical runtime contract (4-name)
  extra:   CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_D1_API_TOKEN, CLOUDFLARE_R2_API_TOKEN, RELEASE_SMOKE_ADMIN_EMAIL, RELEASE_SMOKE_ADMIN_PASSWORD
[OK] Build Output binding contract (shared runtime, exact 3-name)
[check-cf-secrets] live Worker matches the "final" contract (auto-detected)
[OK] Cloudflare Worker (live) final contract
[execute] all checks OK
```

Tier 2 は freeze run `46794722073` のダウンロード済み Build Output
（`cf-build-output-437b6dda…`）に対して検査し、Tier 3（live Worker
binding 観測）まで実施。transcript は
`.tmp/cf-secrets-prod-437b6dda.txt`（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] now=2026-12-02
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

`drift_failures=0`、`overdue=0`、`advisory=5`。

## v0.21.0 候補 437b6dda 固有の補足

- PR #1434（#1433）の製品コード差分は `src/http/github-profile/`・
  `src/http/github-readme-stats/stats-card-source.ts`・
  `src/vendor/github-readme-stats-fast/calculateRank.ts` のみで、
  secret・binding・外部 API・R2 key 空間・配信基盤に変更なし。
- 最終承認ゲートとして `#1393` の実画像視覚受入および
  PR #1432（`release-0-21-0 → main`）の正式公開（merge / tag / Release）は
  人間の明示承認待ちのまま維持する。
