# Release step 9 operator gate — v0.26.2 candidate e5bab05e5

- Date: 2026-12-23 (JST)
- Candidate: `release-0-26-2` head `e5bab05e5dabc8030e4f4c3ff2f65aa6696afa10`
  （freeze candidate `8b86e1a5b` + Phase A 記録 commit。証跡 docs のみの差分）
- Freeze run: [51263662616](https://github.com/rebuildup/my-web-2026/actions/runs/51263662616)（success）
- Phase A 記録: [`attestation-byte-comparison-2026-12-23-8b86e1a5b.md`](../supply-chain/attestation-byte-comparison-2026-12-23-8b86e1a5b.md)
- 先行記録: [v0.24.0 5f69577f](./release-step-9-operator-gate-2026-12-17-v0240-5f69577f.md)

## Results

| tier | check | verdict | gate |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK`（180/180 allowlist 内） | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 1 / Tier 2 / Tier 3 すべて OK） | **PASS** |
| B-2 | secret 名 parity 分類（`check-secret-rotation-status --observation`） | `verdict=OK`、`drift_failures=0` | **PASS** |
| C | `pnpm run validate:release`（87 ゲート、candidate `e5bab05e5`） | **PASS（87/87 step）** | **PASS** |

## A. R2 key-set audit

`infisical run --env=prod --path=/ -- pnpm run r2:media:audit`
（Infisical prod の `CLOUDFLARE_R2_API_TOKEN` をプロセス内注入）。
verdict=OK、180/180 keys inside allowlist、prefix source
`src/cloudflare/media/visibility.ts`。v0.26.1 と同一の key 集合。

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
binding contract、`validate:release` が生成した
`.cloudflare/output/v0` を実測）・Tier 3（live Worker、
`wrangler secret list` 経由の `final` contract 自動検出）の
**3 層すべて PASS**。

実行形態と credential 経路（値は記録しない、v0.24.0 記録と同一）:

- `INFISICAL_TOKEN`: `infisical user get token --plain
  --domain=https://secrets.rebuildup.dev` の CLI session token
  を Bearer として `https://secrets.rebuildup.dev` が受理することを
  確認し、そのまま `--execute` の事前認証 token として供給。
- `CLOUDFLARE_API_TOKEN`: Infisical **dev** env の Worker-scoped
  token を `infisical run --env=dev --path=/` でプロセス env へ
  注入し、Tier 3（live Worker secret name 一覧）まで到達。

observation 入力は B-1 の `--execute` transcript
（`.tmp/cf-secrets-prod.txt`、operator side 保持、名前のみで
値を含まない）。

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
advisory warn で、v0.24.0 / v0.26.1 記録と同じ状態。
`BETTER_AUTH_SECRETS` は calendar:90d cadence で
`WITHIN_CADENCE`（due 2027-02-17）。

## C. validate:release（step 8）

`QUALITY_GATES_JOBS=1 pnpm run validate:release` on `e5bab05e5`:
**87/87 PASS**。内訳のうち release 固有の確認:

- gate 19 `cf:config:drift:check`: verdict=MATCH（bindings 17 /
  secrets 5 names / routes 1 / build_commands 2 / header_rules 9、
  findings=0）
- gate 45 `pnpm run test`: vitest 264 files / 4038 tests pass +
  script tests 246 files 全 pass
- gate 86 `artifact:attestation:check`: local production build の
  manifest で PASS（source `e5bab05e5`、lockfile `f3b760f9…`、
  pnpm 12.30.1、656 files / 43,949,807 bytes / aggregate
  `sha256:cede800c…` — local build のため freeze artifact
  `sha256:d03fabe5…` とは bytes が異なる。Phase A の照合対象は
  GitHub Actions build であり本 local build は attestation の
  対象外）

**環境注意（再現条件の記録）**: 初回実行は gate 45 の
`scripts/_projects/sync-push.test.mjs` で 5 件 fail
（`src refspec sync does not match any`）。原因は global
git hook（`core.hooksPath=/Users/rebui/.config/guard/hooks`、
`~/.gitconfig.local`）が test fixture の一時 repo 内 commit にも
発火し commit が失敗するため。CI には global hook が存在しない
ため環境起因の flake であり、製品 tree の問題ではない。
`GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath
GIT_CONFIG_VALUE_0=<empty dir>` を付けた再実行で 87/87 PASS
（fixture commit が hook を bypass するだけで gate 内容は同一。
製品側の変更・hook bypass commit は一切なし）。

## Builder pnpm version（Issue #1625 補足）

- 仕組みの実測: repo 内で `PNPM_VERSION=12.3.4 corepack pnpm
  --version`（node 22 corepack）→ **12.30.1** を解決。
  `package.json#packageManager` が `PNPM_VERSION` env より優先
  されることを Corepack 経路で確認（runbook 記載の official
  spec と一致）。
- 実 build log での確認は **post-merge のみ可能**:
  Workers Builds は `main` push のみで起動し v0.26.2 の build は
  未存在。また Infisical dev の `CLOUDFLARE_API_TOKEN` は
  `/accounts/{id}/builds/*` で HTTP 403（Workers Builds read
  scope なし）のため、merge 後の production build log 確認は
  dashboard または Builds-read 権限を持つ token が必要。
  merge→deploy の流れで build log の pnpm version 行を確認する
  operator step として残す（release blocker ではない —
  監督判断どおり）。
