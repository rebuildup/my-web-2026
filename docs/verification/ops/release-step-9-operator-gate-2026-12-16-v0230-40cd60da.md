# Release step 9 operator gate — v0.23.0 candidate 40cd60da

- Date: 2026-12-16 (JST)
- Candidate: `release-0-23-0` head `40cd60da38b148c05b0448e28f59fed0c461f715`
- Freeze run: [49687991476](https://github.com/rebuildup/my-web-2026/actions/runs/49687991476)（success）
- Phase A 記録: [`attestation-byte-comparison-2026-12-16-40cd60da.md`](../supply-chain/attestation-byte-comparison-2026-12-16-40cd60da.md)
- 先行記録: [v0.22.0 e182b59b](./release-step-9-operator-gate-2026-12-08-v0220-e182b59b.md)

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
v0.22.0 と同一の 180 keys。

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
binding contract、freeze run `49687991476` の成果物を
`.cloudflare/output/v0` に symlink 配置して実測）・Tier 3（live
Worker、`wrangler secret list` 経由の `final` contract 自動検出）の
**3 層すべて PASS**。

credential 経路は v0.22.0 記録と同一（値は記録しない）:

- `INFISICAL_TOKEN`: `infisical user get token` の CLI session token。
- `CLOUDFLARE_API_TOKEN`: Infisical **dev** env の Worker-scoped
  token をプロセス env へ注入。`INFISICAL_TOKEN` を先に export すると
  `infisical secrets get` が失敗する既知の順序制約を再確認したため、
  取得を先に行った。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] observation=observed environment=prod
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

runtime_required 5 件すべて `MATCH`。contract 外の 5 件
（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` /
`CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` /
`RELEASE_SMOKE_ADMIN_PASSWORD`）は `UNEXPECTED` として warn のみで
`drift_failures` に計上されない — v0.22.0 と同一の分類。

実行形態:

```bash
pnpm run infisical:check:cf --execute | tee .tmp/cf-secrets-prod.txt
pnpm run secrets:status:check --observation=.tmp/cf-secrets-prod.txt
```
