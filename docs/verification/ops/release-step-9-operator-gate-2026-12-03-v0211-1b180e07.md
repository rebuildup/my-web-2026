# release step 9（operator ゲート）実行記録 — v0.21.1 候補 1b180e07

- 対象: release ブランチ `release-0-21-1` の freeze 対象 commit
  `1b180e07558381f3623bfeb766f16e478a9eed39`（#1451 / PR #1454
  README 画像 URL generation-scoped versioning 採用の統合 head）
- 状態: **A / B-1 / B-2 / freeze すべて実施済み・PASS**
  （B-1 は **Tier 3 live Worker まで実施** — v0.21.0 で確立した
  credential 経路を再利用）
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.21.1 eb7ab76f](./release-step-9-operator-gate-2026-12-03-v0211-eb7ab76f.md)
  （Tier 3 SKIP だった前回記録）/ [v0.21.0 51c20bc7](./release-step-9-operator-gate-2026-12-03-v0210-51c20bc7.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。
観測 transcript は `.tmp/cf-secrets-prod-1b180e07.txt`（names /
verdicts のみ、operator 側・非コミット）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK`（180/180 allowlist 内、`diff=none`） | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 1 / Tier 2 / Tier 3 すべて OK） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（`drift_failures=0` / `overdue=0` / `advisory=5`） | **PASS** |
| freeze | CI run [47025223832](https://github.com/rebuildup/my-web-2026/actions/runs/47025223832) `workflow_dispatch` @ `1b180e07` | （[Phase A 記録](../supply-chain/attestation-byte-comparison-2026-12-03-1b180e07.md)を参照） | **PASS** |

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

exit 0。先行候補と同一の 180 keys。

実行形態: `infisical run --env=prod --path=/ -- pnpm run r2:media:audit`
（Infisical prod の `CLOUDFLARE_R2_API_TOKEN` をプロセス内注入）。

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
`final` contract 自動検出）の **3 層すべて PASS**。前回記録
（eb7ab76f）で SKIP だった Tier 3 を今回は credential 経路で
実施した。

実行形態と credential 経路（値は記録しない、v0.21.0 記録と同一）:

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
  配置済み（`.tmp/release-bytes/1b180e07…` symlink）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

runtime_required 5 件すべて `MATCH`。contract 外の 5 件は
`unowned` / `UNEXPECTED` の advisory warn で、v0.21.0 / 前回記録と
同じ状態。

## v0.21.1 候補 1b180e07 固有の補足

- PR #1454（README URL versioning）の差分は `scripts/`（Build
  Output 非同梱の tooling）・`browser/`・`docs/`・`package.json` の
  scripts 節のみ。Phase A の aggregate digest が先行候補と
  byte 同一（`sha256:22059894…`）であることと整合 — shipped
  bytes・secret・binding・外部 API・R2 key 空間に変更なし。
- operator gate（A / B-1 / B-2・Tier 3 込み）と freeze は本候補で
  完了。残る人間承認ゲート:
  - PR #1453（`release-0-21-1 → main`）の正式公開
    （merge / tag `v0.21.1` / GitHub Release）は人間の明示承認待ち
    のまま維持する。
  - release deploy 後の運用: `pnpm run profile:readme:sync` による
    rebuildup/rebuildup README の `v` bump（generation が
    `v1-509951166da58623` に進んでいるため必須。deploy 前に
    実行してはならない — ADR-0028 §2.3）。その後 Smoke #2 で
    README pin・origin marker・camo marker の 3 層を確認する。
