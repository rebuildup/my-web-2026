# Release step 8/9 operator gate — v0.26.4 candidate b2bb7a8dc

- Date: 2026-12-26 (JST)
- Candidate: `release-0-26-4` head `b2bb7a8dc5de28f95237cebb14e7ae39ece07a19`
  （freeze candidate `fb97ff05a` + Phase A 記録 commit。証跡 docs のみの差分）
- Freeze run: [51800692161](https://github.com/rebuildup/my-web-2026/actions/runs/51800692161)（success）
- Phase A 記録: [`attestation-byte-comparison-2026-12-26-fb97ff05a.md`](../supply-chain/attestation-byte-comparison-2026-12-26-fb97ff05a.md)
- 先行記録: [v0.26.2 e5bab05e5](./release-step-9-operator-gate-2026-12-23-v0262-e5bab05e5.md)

## Results

| tier | check | verdict | gate |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK`（180/180 allowlist 内） | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 1 / Tier 2 / Tier 3 すべて OK） | **PASS** |
| B-2 | secret 名 parity 分類（`check-secret-rotation-status --observation`） | `verdict=OK`、`drift_failures=0` | **PASS** |
| C | `pnpm run validate:release`（89 ゲート、candidate `b2bb7a8dc`） | **PASS（89/89 step）** | **PASS** |

## A. R2 key-set audit

`infisical run --env=prod -- pnpm run r2:media:audit`
（Infisical prod の `CLOUDFLARE_R2_API_TOKEN` をプロセス内注入）。
verdict=OK、180/180 keys inside allowlist、prefix source
`src/cloudflare/media/visibility.ts`、enumeration=complete、diff=none。
v0.26.2 と同一の key 集合。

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

exit 0。Tier 1（Infisical prod name drift）・Tier 2（`validate:release`
が生成した `.cloudflare/output/v0` の Build Output を実測）・
Tier 3（live Worker、`final` contract 自動検出）の
**3 層すべて PASS**。

実行形態と credential 経路（値は記録しない、v0.26.2 記録と同一）:

- `INFISICAL_TOKEN`: `infisical user get token --plain
  --domain=https://secrets.rebuildup.dev` の CLI session token
  を `--execute` の事前認証 token として供給。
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
advisory warn で、v0.24.0〜v0.26.2 記録と同じ状態。
`BETTER_AUTH_SECRETS` は calendar:90d cadence で
`WITHIN_CADENCE`（due 2027-02-17）。

## C. validate:release（step 8）

`GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath
GIT_CONFIG_VALUE_0=<empty dir> QUALITY_GATES_JOBS=1
VITEST_MAX_WORKERS=4 pnpm run validate:release` on `b2bb7a8dc`:
**89/89 PASS**。内訳のうち release 固有の確認:

- gate 21 `cf:config:drift:check`: verdict=MATCH（bindings 17 /
  secrets 5 names / routes 1 / build_commands 2 / header_rules 9、
  findings=0）
- gate 47 `pnpm run test`: vitest 262 files / 4028 tests pass
  （325s）+ script tests 216 file(s) 全 pass
- gate 88 `artifact:attestation:check`: local production build の
  manifest で PASS（source `b2bb7a8dc`、659 files / 43,996,061 bytes /
  aggregate `sha256:40161475…` — local build のため freeze artifact
  `sha256:f3717f5c…` とは bytes が異なる。Phase A の照合対象は
  GitHub Actions build であり本 local build は attestation の
  対象外）

**環境注意（再現条件の記録）**: 本 step は計 5 回実行し、4 回の
環境起因 flake を経て 89/89 PASS に到達した。いずれも製品 tree の
問題ではない:

1. 既定 `QUALITY_GATES_JOBS=4` の初回: gate 47 で
   `src/portfolio/load.query-budget.test.ts` の `beforeAll`
   hook timeout（10s）。workerd pool の D1 migration が並列負荷下で
   timeout。単独再実行は 13.8s で pass。
2. `QUALITY_GATES_JOBS=1` の 2 回目: vitest は全 pass したが
   script-tests の `scripts/_projects/sync-push.test.mjs` で 5 件 fail
   （`src refspec sync does not match any`）。v0.26.2 記録と同一の
   環境起因 flake — global git hook
   （`core.hooksPath=/Users/rebui/.config/guard/hooks`）が test
   fixture の一時 repo 内 commit に発火するため。CI には global
   hook が存在しない。`GIT_CONFIG_*` で hooksPath を空 dir に
   差し替えて以降の実行では再現しない（gate 内容は同一。
   製品側の変更・hook bypass commit は一切なし）。
3. hooksPath 修正後の 3 回目: vitest の contract SSR test 2 件が
   ~5s で fail（`structured-data` / `embed-privacy`）。当時の
   load average ~10（他 worktree の dev server / workerd が残存）
   による timeout flake で、2 file の単独再実行は 32/32 pass。
   `VITEST_MAX_WORKERS=4`（vitest の test file 並列度を 10→4 に制限。
   gate 内容・対象は同一で並列度のみの環境 knob）を追加。
4. 4 回目: vitest / script-tests は全 pass したが gate 76
   `build:tools` で `ENOSPC: No space left on device`。
   ディスク残量 ~1.5GB しかなく外部 tool の install が書き込めず。
   owner 承認のもと `.tmp/worktrees/` の stale worktree 13 本
   （出荷済み release 5・merge 済み ticket 5・detached scratch 3、
   計 ~13GB）を撤去し `pnpm store prune` 済みの状態で 15GB 確保後、
   5 回目が 89/89 PASS。
