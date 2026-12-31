# Phase A attestation + byte comparison — v0.26.10 candidate 684d94fff

- Date: 2026-12-31 (JST)
- Candidate: `release-0-26-10` head
  `684d94fff062ec18663116eeb2df56bf5b7a3aeb`
  （#1798 merge commit — 既公開の作品を Notion から定期的に本番へ
  反映する。migration `0015_portfolio_publication.sql` を含む）
- Freeze run:
  [52931114648](https://github.com/rebuildup/my-web-2026/actions/runs/52931114648)
  （`workflow_dispatch` on `release-0-26-10`、`github.sha` =
  candidate、conclusion **success**）
- 本記録 commit は docs-only であり build output に影響しない
  （v0.26.9 の `a44d66fa4` と同じ扱い）。Phase B は merge commit の
  `main` push run の manifest で byte 同一性を別途証明する。

## Commands executed

```bash
gh workflow run ci.yml --ref release-0-26-10   # freeze dispatch
SHA=684d94fff062ec18663116eeb2df56bf5b7a3aeb
RUN=52931114648
gh run download $RUN -n artifact-attestation-$SHA \
  -D .tmp/release-manifest/$SHA/
gh run download $RUN -n cf-build-output-$SHA \
  -D .tmp/release-bytes/$SHA/
pnpm run artifact:attestation:check \
  --manifest=.tmp/release-manifest/$SHA/0.26.10/artifact-attestation.json \
  --artifact-dir=.tmp/release-bytes/$SHA
pnpm run artifact:bytes:check \
  --artifact-dir=.tmp/release-bytes/$SHA \
  --manifest=.tmp/release-manifest/$SHA/0.26.10/artifact-attestation.json
```

local checkout は `02610-release` worktree（HEAD = release head
`684d94fff` と一致）のため `--source-sha` は不要
（`docs/release.md` §9.1）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、393 file records、`Source commit: 684d94fff062ec18663116eeb2df56bf5b7a3aeb`、tree clean、project `my-web-2026@0.26.10`、lockfile digest `70fd23bec144d0df243e9cd818b30e5623dc1e078a5bc92e1e2a21feae509bf0`（887 resolved package version(s)）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 393 file(s), 31,657,131 byte(s), aggregate `sha256:bb36da68498938a2da327d215113dea8f0eff51713e0f24cb87d5d7555caacb0`; SECRETS clean: 154 file(s) scanned, 239 skipped as non-text or oversized |

## Candidate CI（同一 SHA の検証）

| run | workflow | conclusion |
| --- | --- | --- |
| [52931114648](https://github.com/rebuildup/my-web-2026/actions/runs/52931114648) | CI（`workflow_dispatch` freeze on `release-0-26-10`） | **success** — `validate:release` 全 gate（Step 8 含む） |
| [52929370806](https://github.com/rebuildup/my-web-2026/actions/runs/52929370806) | CI（push on `release-0-26-10`、#1798 merge） | **success** — `release_push_fast` により `validate:fast` のみ（E2E / axe は push leg の対象外。同一 tree は freeze run と PR #1811 run が full validate 済み） |
| [52931183620](https://github.com/rebuildup/my-web-2026/actions/runs/52931183620) | CI（PR #1811 → `main`） | **success** — validate |
| [52931184165](https://github.com/rebuildup/my-web-2026/actions/runs/52931184165) | browser compat | **success** |
| [52931183601](https://github.com/rebuildup/my-web-2026/actions/runs/52931183601) | viewport regression | **success** |
| [52929308706](https://github.com/rebuildup/my-web-2026/actions/runs/52929308706) | CI（push `eef0e40bb` docs commit） | cancelled — 後続 freeze dispatch が同一 concurrency group を共有するため。#1798 merge push run が同一 tree を包含検証済み |

分割 E2E ジョブ（`e2e (${{ matrix.shard }}/4)` / `e2e build`）は
release PR では `validate` ジョブ内の Playwright suite が実施する
構成で、別ジョブとしては skip — v0.26.7〜v0.26.9 記録と同じ構造。

## Operator gates（step 9）

同一 candidate（値は一切出力・記録していない）:

| gate | verdict |
| --- | --- |
| `pnpm run r2:media:audit`（production read-only、`infisical run --env=prod --path=/` 経由で `CLOUDFLARE_R2_API_TOKEN` をプロセス内注入。2026-12-31 JST に本 candidate worktree で再実行） | **PASS** — verdict=OK、keys_total=230 / inside_allowlist=230 / outside=0、allowlist_prefixes=3、enumeration=complete、diff=none |
| `pnpm run infisical:check:cf --execute --require-live-worker --environment=prod`（`INFISICAL_TOKEN` は operator の CLI session から供給、`CLOUDFLARE_API_TOKEN` は Infisical dev env `/` の Worker-scoped token をプロセス env へ注入。Build Output は freeze run 52931114648 の成果物を `.cloudflare/output/v0` に配置して実施） | **PASS** — `[execute] all checks OK`。Infisical runtime contract (4-name) + Build Output binding contract (exact 3-name) + live Worker `final` contract auto-detected 一致。Tier 1 / Tier 2 / Tier 3 すべて OK。transcript `.tmp/step9-cf-secrets-transcript.txt`（status-only） |
| `pnpm run secrets:status:check --observation=.tmp/step9-cf-secrets-transcript.txt`（本記録作成時に再実行） | **PASS** — verdict=OK、required 5 rows すべて drift=MATCH。UNEXPECTED 5 件（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` / `CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` / `RELEASE_SMOKE_ADMIN_PASSWORD`）は v0.19.0〜v0.26.9 と同一の non-fatal set |

`validate:release` の local 実実行は行っていない — 同一 SHA で
freeze run が success しており、CI 証跡を正本とする
（v0.26.6〜v0.26.9 記録と同じ判断）。

## Frozen-candidate visual verification（Issue #1731）

- 判定記録: PR #1811
  [comment-8249395794](https://github.com/rebuildup/my-web-2026/pull/1811#issuecomment-8249395794)
  — **PASS**
- 証跡 branch: `evidence-0-26-10-candidate` @ `63601599e`
  `docs/verification/release-0-26-10-candidate/`（実画像 22 枚 +
  INDEX.md + capture-summary.json + pixel-diff.json）
- 条件: `MY_WEB_2026_DATA_SOURCE=production-readonly` dev server
  （本番 D1/R2 read、write 拒否）vs `https://rebuildup.dev` v0.26.9、
  PC1280/SP390・fullPage・lazy load 済み。14/22 pair pixel 完全一致、
  残差分は live data / 非決定的 canvas のみ。本リリースに描画層の
  変更は含まれない。

## v0.26.10 固有の補足

- **DB migration あり**: `0015_portfolio_publication.sql`。
  runbook `docs/runbook/sync/notion-portfolio.md` の順序
  （① migration → ② reader release → ③ ops/current 切替）に従い、
  **①は 2026-12-31 JST に本番 D1 へ適用済み**
  （`infisical run --env=prod --path=/ -- pnpm run
  db:migrate:apply:production`、`db:migrate:list:production` で
  0015 のみ pending を確認後に apply、status ✅）。空テーブルのため
  現行 v0.26.9 reader には影響なし。②の deploy がこの release。
- Worker 契約面の差分なし（runtime secret / binding / wrangler
  設定は不変）。`portfolio_publication` は新規 table のみ。
- 変更内容: Notion → D1 の scheduled sync runner
  （`scripts/sync/operations/portfolio.mjs`、slots 09:25/21:25 JST、
  `--execute`/`--status`/`--rollback`）、d1 driver、
  `publishedProjects`/`readPublication` reader fallback、
  `publishedRecords` 承認集合照合、runbook、contract tests。
- 依存監査: freeze run の `Dependency advisory audit` step 成功
  （v0.26.9 で js-yaml・ws の High は解消済み）。
- live Worker は既に `final` contract と一致 — deploy 前の
  transition 段階は不要。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。merge → tag → GitHub Release publish は
人間ゲートのまま。
