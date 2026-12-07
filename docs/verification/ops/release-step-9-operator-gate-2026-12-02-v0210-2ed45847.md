# release step 9（operator ゲート）実行記録 — v0.21.0 候補 2ed45847

- 対象: release ブランチ `release-0-21-0` の freeze 対象 commit
  `2ed45847d322670e02469b4c7837a2f3a1a87826`（#1440 merge commit —
  #1441 v35 タイポグラフィスケール再設計 + #1440 v34 局所アンビエント
  計器モーション統合後の v0.21.0 最終リリース候補 head）
- 状態: **A / B-1 / B-2 / freeze すべて実施済み・PASS**
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.21.0 30528d3a](./release-step-9-operator-gate-2026-12-02-v0210-30528d3a.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。
観測 transcript は `.tmp/cf-secrets-prod.txt`（names / verdicts のみ、
operator 側・非コミット）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK`（180/180 allowlist 内、`diff=none`） | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 1 / Tier 2 / Tier 3 すべて OK） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（`drift_failures=0` / `overdue=0`） | **PASS** |
| freeze | CI run [46882746710](https://github.com/rebuildup/my-web-2026/actions/runs/46882746710) `workflow_dispatch` @ `2ed45847` | （[Phase A 記録](../supply-chain/attestation-byte-comparison-2026-12-02-2ed45847.md)を参照） | **PASS** |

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

exit 0。先行候補 30528d3a / 437b6dda と同一の 180 keys。

実行形態: `infisical run --env=prod --path=/ -- pnpm run r2:media:audit`
（Infisical prod の `CLOUDFLARE_R2_API_TOKEN` をプロセス内注入）。

## B-1. Infisical 契約観測 + live Worker

```text
[check-cf-secrets] environment=prod
[check-cf-secrets] account=c6ab6651a5d4d6d0d07686bbd3c3d56f worker=my-web-2026
[check-cf-secrets] deploy-time secret bindings=[BETTER_AUTH_SECRETS,DISCORD_PRESENCE_USER_ID,GITHUB_README_STATS_PAT_1,GOOGLE_ANALYTICS_MEASUREMENT_ID,MY_WEB_2026_CONSUMER_API_KEY] (from Build Output, mode=production)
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
binding contract）・Tier 3（live Worker、`final` contract 自動検出）
の 3 層すべて PASS。Infisical prod の `extra` 5 件は contract 外の
運用 secret であり FAIL 条件ではない（runtime contract は 4-name
必須 + extra 許容）。

実行形態と credential 経路（値は記録しない）:

- `INFISICAL_TOKEN`: `infisical user get token` の CLI session token
  を Bearer として `https://secrets.rebuildup.dev/api/v3/secrets/raw`
  が受理することを確認し、そのまま `--execute` の事前認証 token と
  して供給（Universal Auth client credentials は不要だった）。
- `CLOUDFLARE_API_TOKEN`: Infisical **dev** env に格納されている
  Worker-scoped token をプロセス env へ注入（prod アカウントの live
  Worker secret name 一覧の読み取りに成功。値は stdout / ファイルに
  出力していない）。
- Build Output は freeze run の成果物を `.cloudflare/output/v0` に
  配置済み（`.tmp/release-bytes/2ed45847…` symlink）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

runtime_required 5 件すべて `MATCH`（BETTER_AUTH_SECRETS /
DISCORD_PRESENCE_USER_ID / GITHUB_README_STATS_PAT_1 /
GOOGLE_ANALYTICS_MEASUREMENT_ID / MY_WEB_2026_CONSUMER_API_KEY）、
audit_only の BETTER_AUTH_SECRET も `MATCH`。contract 外の 5 件は
`unowned` / `UNEXPECTED` の advisory warn（drift_failures に
カウントされない運用 secret）。

## v0.21.0 候補 2ed45847 固有の補足

- PR #1440（#1439 v34 モーション）+ PR #1441（#1393 v35 タイポグラフィ）
  の製品コード差分は `src/http/github-profile/`（`design.ts` /
  `bands.ts` / `motion.ts` 他）と proof スクリプトに限定され、secret・
  binding・外部 API・R2 key 空間・配信基盤に変更なし — B の全層 PASS
  と整合。
- operator gate（A / B-1 / B-2）と freeze は本候補で完了。
  残る人間承認ゲート:
  - #1393 の実画像・実動画による最終視覚受入
    （[v35-final-readme 証跡](../github-profile/v35-final-readme/README.md)）
  - PR #1432（`release-0-21-0 → main`）の正式公開
    （merge / tag `v0.21.0` / GitHub Release）は人間の明示承認待ち
    のまま維持する。
