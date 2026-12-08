# Release step 9 operator gate — v0.22.0 candidate e182b59b

- Date: 2026-12-08 (JST)
- Candidate: `release-0-22-0` head `e182b59b9b7984668d3b75ec0fa63e091685c61c`
- Freeze run: [48051437321](https://github.com/rebuildup/my-web-2026/actions/runs/48051437321)（success）
- Phase A 記録: [`attestation-byte-comparison-2026-12-08-e182b59b.md`](../supply-chain/attestation-byte-comparison-2026-12-08-e182b59b.md)
- 先行記録: [v0.21.2 471c7e4f](./release-step-9-operator-gate-2026-12-03-v0212-471c7e4f.md)

## Results

| tier | check | verdict | gate |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK`（180/180 allowlist 内、`diff=none`） | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 1 / Tier 2 / Tier 3 すべて OK） | **PASS** |
| B-2 | secret 名 parity 分類（`check-secret-rotation-status --observation`） | `verdict=OK`、`drift_failures=0` | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] source=production target=production bucket=my-web-2026
[r2-key-set] verdict=OK
[r2-key-set] keys_total=180 keys_inside_allowlist=180 keys_outside_allowlist=0
[r2-key-set] diff=none
```

実行形態: `infisical run --env=prod --path=/ -- pnpm run r2:media:audit`
（Infisical prod の `CLOUDFLARE_R2_API_TOKEN` をプロセス内注入）。
先行候補と同一の 180 keys。

## B-1. Infisical 契約観測 + live Worker

```text
[check-cf-secrets] environment=prod
[check-cf-secrets] account=c6ab6651a5d4d6d0d07686bbd3c3d56f worker=my-web-2026
[check-cf-secrets] deploy-time secret bindings=["BETTER_AUTH_SECRETS","DISCORD_PRESENCE_USER_ID","GITHUB_README_STATS_PAT_1","GOOGLE_ANALYTICS_MEASUREMENT_ID","MY_WEB_2026_CONSUMER_API_KEY"] (from Build Output, mode=production)
[check-cf-secrets] mode=execute
[check-cf-secrets] worker contract=auto
[check-cf-secrets] require live worker=true
[execute] Using pre-authenticated INFISICAL_TOKEN from parent process
[execute] Listing Infisical prod secrets...
[OK] Infisical runtime contract (4-name)
  extra:   CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_D1_API_TOKEN, CLOUDFLARE_R2_API_TOKEN, RELEASE_SMOKE_ADMIN_EMAIL, RELEASE_SMOKE_ADMIN_PASSWORD
[OK] Build Output binding contract (shared runtime, exact 3-name)
[check-cf-secrets] live Worker matches the "final" contract (auto-detected)
[OK] Cloudflare Worker (live) final contract
[execute] all checks OK
```

exit 0。Tier 1（Infisical prod name drift）・Tier 2（Build Output
binding contract、freeze run `48051437321` の成果物を
`.cloudflare/output/v0` に配置して実測）・Tier 3（live Worker、
`wrangler secret list` 経由の `final` contract 自動検出）の
**3 層すべて PASS**。

実行形態と credential 経路（値は記録しない、v0.21.2 記録と同一）:

- `INFISICAL_TOKEN`: `infisical user get token` の CLI session token
  を Bearer として `https://secrets.rebuildup.dev` が受理することを
  確認し、そのまま `--execute` の事前認証 token として供給。
- `CLOUDFLARE_API_TOKEN`: Infisical **dev** env に格納されている
  Worker-scoped token をプロセス env へ注入（prod アカウントの
  live Worker secret name 一覧の読み取りに成功）。
  **運用注意**: `INFISICAL_TOKEN` を先に export すると
  `infisical secrets get` がその token を優先して失敗するため、
  `CLOUDFLARE_API_TOKEN` の取得を先に行う必要がある（v0.21.2 記録
  と同じ制約を再確認）。
- Build Output は freeze run `48051437321` の成果物を
  `.cloudflare/output/v0` に symlink 配置
  （`.tmp/freeze-e182b59b/build-output`）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] observation=observed environment=prod
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

runtime_required 5 件すべて `MATCH`。contract 外の 5 件
（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` /
`CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` /
`RELEASE_SMOKE_ADMIN_PASSWORD`）は `unowned` / `UNEXPECTED` の
advisory warn で、v0.21.2 記録と同じ状態。

observation 入力は B-1 の `--execute` transcript
（`.tmp/step9-cf-secrets-transcript.txt`、operator side 保持、
名前のみで値を含まない）。

## v0.22.0 候補 e182b59b 固有の補足

- 本候補は #1462 Management API（`/api/v1/management/*`、
  D1 migration `0014_management.sql`、management rate-limit
  bindings）を初めて production 経路に載せる。deploy 時に
  `wrangler.production.jsonc` の `migrations_dir: "migrations"`
  経由で pending migration（0011–0014）が適用される手順は
  docs/release.md の既存経路どおり。migration の remote 適用
  自体は tag 発行後の deploy で行われ、本ゲートの対象外。
- #1464 の全面リストラクチャで `scripts/` 配下の品質ゲートが
  subdirectory 化されたため、freeze 初回 attempt
  （`ffe89462`）は `bundle:budget:check` の stale path で失敗、
  `90596e52` attempt は E2E の prod-spec glob 不整合で失敗した。
  いずれも PR #1467 / #1468 で是正し、本 freeze で完走を確認。
- freeze run `48051437321` は Issue closure audit の GitHub API
  504（一時障害）で初回 attempt が失敗し、`--failed` rerun で
  success。rerun 対象 step 以外の gate 結果は初回 attempt と
  同一 head `e182b59b` に対するもの。
