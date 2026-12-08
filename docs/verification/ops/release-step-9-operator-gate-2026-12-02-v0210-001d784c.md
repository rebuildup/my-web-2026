# release step 9（operator ゲート）実行記録 — v0.21.0 候補 001d784c

- 対象: release ブランチ `release-0-21-0` の freeze 対象 commit
  `001d784c3f6dd24e4eaca01f522f3d0dd0fc3492`（#1393 GitHub プロフィール
  README 刷新一式・#1430 依存関係セキュリティ監査解消・`aude-skills`
  v0.15.0 同期の統合 head）
- 状態: **実施済み**。agent が operator 権限のある環境（本機の
  Infisical CLI ログイン済みセッション + Infisical `prod` / `dev`
  のプロセス内注入）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.20.1 f45f1333](./release-step-9-operator-gate-2026-12-01-v0201-f45f1333.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK`（180/180 allowlist 内、`diff=none`） | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（`drift_failures=0` / `overdue=0` / `advisory=5`） | **PASS** |
| freeze | CI run [46781058009](https://github.com/rebuildup/my-web-2026/actions/runs/46781058009) `workflow_dispatch` @ `001d784c` | （[Phase A 記録](../supply-chain/attestation-byte-comparison-2026-12-02-001d784c.md)を参照） | **PASS** |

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

exit 0。v0.20.1 と同一の 180 keys。本リリースの変更は R2 key 空間に
影響しない。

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

Tier 2 は freeze run `46781058009` のダウンロード済み Build Output
（`cf-build-output-001d784c…`）に対して検査し、Tier 3（live Worker
binding 観測）まで実施。transcript は
`.tmp/cf-secrets-prod-001d784c.txt`（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] now=2026-12-02
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

v0.20.1 と同一の `advisory=5`、`drift_failures=0`、`overdue=0`。

## 実行上の注記

- v0.20.1 と同一の credential 取得経路（`infisical run --env=prod` で
  R2 audit、`infisical run --env=dev` のプロセス内で CLI セッション
  トークンを `INFISICAL_TOKEN` として受け渡して `check-cf-secrets`
  を実行。値は一切表示・ファイル出力・記録していない）。

## v0.21.0 固有の補足

- 製品コード差分は `src/http/github-profile/` の SVG レンダラ刷新
  （#1393）のみで、secret・binding・外部 API・R2 key 空間・配信基盤
  （事前生成・静的配信・LKG・同期・監視）の契約面に変更なし。
- 依存関係保守（#1430 / PR #1431）により `Dependency advisory audit`
  は blocking 0 / stale exception 0 で PASS 済み。
- 最終承認ゲートとして `#1393` の実画像視覚受入および
  `release-0-21-0 → main` の正式公開（merge / tag / Release）は
  人間の明示承認待ちのまま維持する。
