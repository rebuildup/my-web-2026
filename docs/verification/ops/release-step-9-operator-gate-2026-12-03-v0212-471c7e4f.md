# Release step 9 operator gate — v0.21.2 candidate 471c7e4f

- Date: 2026-12-03 (JST)
- Candidate: `release-0-21-2` head `471c7e4f6d06747478e4a0c82e740c52dc2a2a8a`
- Freeze run: [47067278808](https://github.com/rebuildup/my-web-2026/actions/runs/47067278808)（success）
- Phase A 記録: [`attestation-byte-comparison-2026-12-03-471c7e4f.md`](../supply-chain/attestation-byte-comparison-2026-12-03-471c7e4f.md)
- 先行記録: [v0.21.1 1b180e07](./release-step-9-operator-gate-2026-12-03-v0211-1b180e07.md)
  （Tier 3 SKIP だった前回記録）/ [v0.21.1 eb7ab76f](./release-step-9-operator-gate-2026-12-03-v0211-eb7ab76f.md)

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
binding contract、freeze 成果物を `.cloudflare/output/v0` に配置
して実測）・Tier 3（live Worker、`wrangler secret list` 経由の
`final` contract 自動検出）の **3 層すべて PASS**。

実行形態と credential 経路（値は記録しない、v0.21.1 記録と同一）:

- `INFISICAL_TOKEN`: `infisical user get token` の CLI session token
  を Bearer として `https://secrets.rebuildup.dev` が受理することを
  確認し、そのまま `--execute` の事前認証 token として供給。
- `CLOUDFLARE_API_TOKEN`: Infisical **dev** env に格納されている
  Worker-scoped token をプロセス env へ注入（prod アカウントの
  live Worker secret name 一覧の読み取りに成功）。
  **運用注意**: `INFISICAL_TOKEN` を先に export すると
  `infisical secrets get` がその token を優先して失敗するため、
  `CLOUDFLARE_API_TOKEN` の取得を先に行う必要がある（今回実測）。
- Build Output は freeze run の成果物を `.cloudflare/output/v0` に
  配置済み（`.tmp/release-bytes/471c7e4f…` symlink）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

runtime_required 5 件すべて `MATCH`。contract 外の 5 件は
`unowned` / `UNEXPECTED` の advisory warn で、v0.21.1 記録と
同じ状態。

## v0.21.2 候補 471c7e4f 固有の補足

- #1457 の差分は `src/http/stats/`（ingest LKG merge）・
  `src/http/github-profile/snapshot-health.ts`・
  `scripts/prod-smoke-github-profile.mjs`・stack SVG
  （render-contract generation 更新）・docs を含む。shipped bytes
  に影響するため Phase A aggregate は v0.21.1 と非同一
  （`sha256:6598ad5e…`、635 files / 49,155,217 bytes）。
- render-contract generation は `v1-22fc9f0a82f0a66e`。deploy 後に
  `pnpm run profile:readme:sync` で公開 README の `v=` ピンを更新
  する（ADR-0028 §2.3 の確立済み手順。sync script のみの差分を
  含む先行リリースと異なり今回は shipped bytes が変わるため、
  README pin 更新は deploy 完了後が必須）。
- operator gate（A / B-1 / B-2）と freeze は本候補で全 PASS。
  merge / tag / publish は人間ゲート。
