# Release step 9 operator gate — v0.24.0 candidate 5f69577f

- Date: 2026-12-17 (JST)
- Candidate: `release-0-24-0` head `5f69577f9e42ddfa0a9baf417fe981cd20403007`
  （最終 head は review 対応 commit `5251b235f` + 証跡 docs commit。
  operator gate の対象は secret/binding 契約であり、a11y 修正は
  それらを変更しない。`5251b235f` に対する freeze `50059145332`
  で Phase A を再検証済み — 下記「v0.24.0 候補固有の補足」参照）
- Freeze run: [50037579772](https://github.com/rebuildup/my-web-2026/actions/runs/50037579772)（success）
  ＋ review-fix head 再 freeze: [50059145332](https://github.com/rebuildup/my-web-2026/actions/runs/50059145332)（success）
- Phase A 記録: [`attestation-byte-comparison-2026-12-17-5f69577f.md`](../supply-chain/attestation-byte-comparison-2026-12-17-5f69577f.md)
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
[r2-key-set] reason=-
[r2-key-set] keys_total=180 keys_inside_allowlist=180 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
[r2-key-set] printed=verdict,counts,reason-codes only (no object key, no key fragment, no credential)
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
binding contract、freeze run `50037579772` の成果物を
`.cloudflare/output/v0` に symlink 配置
`.tmp/freeze-5f69577f9e42ddfa0a9baf417fe981cd20403007/build-output`）・
Tier 3（live Worker、`wrangler secret list` 経由の `final` contract
自動検出）の **3 層すべて PASS**。

実行形態と credential 経路（値は記録しない、v0.22.0 記録と同一）:

- `INFISICAL_TOKEN`: `infisical user get token --plain
  --domain=https://secrets.rebuildup.dev` の CLI session token
  を Bearer として `https://secrets.rebuildup.dev` が受理することを
  確認し、そのまま `--execute` の事前認証 token として供給。
  **`--plain` が必須**: 付けないと整形済みテキスト（空白含む）が返り
  `Authorization` header 構築で `Invalid character in header content`
  になる（本セッションで実測）。
- `CLOUDFLARE_API_TOKEN`: Infisical **dev** env に格納されている
  Worker-scoped token をプロセス env へ注入（prod アカウントの
  live Worker secret name 一覧の読み取りに成功）。
  **運用注意**: `INFISICAL_TOKEN` を先に export すると
  `infisical secrets get` がその token を優先して失敗するため、
  `CLOUDFLARE_API_TOKEN` の取得を先に行う必要がある（v0.22.0 記録
  と同じ制約を再確認）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] observation=observed environment=prod captured_at=- age_days=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

runtime_required 5 件すべて `MATCH`。contract 外の 5 件
（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` /
`CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` /
`RELEASE_SMOKE_ADMIN_PASSWORD`）は `unowned` / `UNEXPECTED` の
advisory warn で、v0.22.0 記録と同じ状態。

observation 入力は B-1 の `--execute` transcript
（`.tmp/cf-secrets-prod.txt`、operator side 保持、
名前のみで値を含まない）。

## v0.24.0 候補 5f69577f 固有の補足

- 本候補は #1516（v0.23.1 統合退行の修復）のみを含む patch 級
  リリース。runtime secret contract・binding 構成・deploy 経路に
  変更はなく、freeze run `50037579772` の Build Output が
  `secrets.required` 5 名契約どおりであることを B-1 Tier 2 が
  実測で確認済み。
- `pnpm run validate:release`（87 ゲート）: `QUALITY_GATES_JOBS=1`
  の serial 実行で **PASS（87/87 step）**。既定の並列実行では
  `pnpm run test` の contract 系が 5s timeout で 2 度 fail
  （`id-surface` / `status-contract` / `embed-privacy`、
  cold start 17–29s の高負荷フレーク。単独 `pnpm run test` は
  256 files / 3998 tests + script tests 244 files すべて pass）。
  serial 実行で test gate も pass（337.68s）し、bundle:budget・
  deploy dry-run・attestation 再生成を含む全ゲートが green。
- freeze run `50037579772` は 1 attempt で success
  （rerun なし）。証跡 commit `043a1eac` に対する再 freeze
  `50050098884` も success で byte 同一性を確認済み
  （Phase A 記録の Re-freeze 節）。
- PR #1530 review thread 対応で `5251b235f`（AnalyticsConsent
  tooltip hoverable 化 + PageHero `lang="en"`）を追加 push し、
  freeze `50059145332` で `artifact:attestation:check` /
  `artifact:bytes:check` とも PASS（656 files /
  49,444,188 bytes / aggregate `sha256:23dc7f45…`）。
  secret/binding 契約に変更がないため step 9 の 3 tier 判定は
  `5251b235f` にもそのまま適用される。
