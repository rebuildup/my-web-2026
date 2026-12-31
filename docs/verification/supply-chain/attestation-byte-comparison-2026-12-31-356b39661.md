# Phase A attestation + byte comparison — v0.26.10 candidate 356b39661

- Date: 2026-12-31 (JST)
- Candidate: `release-0-26-10` head
  `356b3966131bd19d73d1250ad869679f1a093304`
  （レビュー指摘対応後の再凍結候補。`684d94fff` 以降の差分は
  `071c5add7` publication contract / sync runner 検証強化、
  `aa01fe213` render-contract excluded 追加、`356b39661`
  publication surface snapshot 再記録の 3 commit — いずれも
  CodeRabbit / CI gate 対応）
- Freeze run:
  [52943736527](https://github.com/rebuildup/my-web-2026/actions/runs/52943736527)
  （`workflow_dispatch` on `release-0-26-10`、`github.sha` =
  candidate、conclusion **success**）
- 本記録 commit は docs-only であり build output に影響しない
  （v0.26.9 の `a44d66fa4`、前回記録 `beb955193` と同じ扱い）。
  Phase B は merge commit の `main` push run の manifest で
  byte 同一性を別途証明する。
- 先行 freeze 記録
  `attestation-byte-comparison-2026-12-31-684d94fff.md` は
  旧候補 `684d94fff` の証跡としてそのまま残す（head 移動により
  本候補へ置き換え）。

## Commands executed

```bash
gh workflow run ci.yml --ref release-0-26-10   # freeze dispatch
SHA=356b3966131bd19d73d1250ad869679f1a093304
RUN=52943736527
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
`356b39661` と一致）のため `--source-sha` は不要
（`docs/release.md` §9.1）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、393 file records、`Source commit: 356b3966131bd19d73d1250ad869679f1a093304`、tree clean、project `my-web-2026@0.26.10`、lockfile digest `70fd23bec144d0df243e9cd818b30e5623dc1e078a5bc92e1e2a21feae509bf0`（887 resolved package version(s)）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 393 file(s), 31,659,567 byte(s), aggregate `sha256:26e3eddcd57d64468bd7d00fb9c4dbfbe281b8e65929a1bcbf9f5acb2f63796a`; SECRETS clean: 154 file(s) scanned, 239 skipped as non-text or oversized |

## Candidate CI（同一 SHA の検証）

| run | workflow | conclusion |
| --- | --- | --- |
| [52943736527](https://github.com/rebuildup/my-web-2026/actions/runs/52943736527) | CI（`workflow_dispatch` freeze on `release-0-26-10`） | **success** — `validate:release` 全 gate（Step 8 含む） |
| [52940649947](https://github.com/rebuildup/my-web-2026/actions/runs/52940649947) | CI（push on `release-0-26-10`） | **success** — `release_push_fast` により `validate:fast` のみ |
| [52940655689](https://github.com/rebuildup/my-web-2026/actions/runs/52940655689) | CI（PR #1811 → `main`） | **success** — `validate:integration` 全 88 gate + storybook axe |
| [52940655717](https://github.com/rebuildup/my-web-2026/actions/runs/52940655717) | browser compat | **success** |
| [52940655740](https://github.com/rebuildup/my-web-2026/actions/runs/52940655740) | viewport regression | **success** |

分割 E2E ジョブ（`e2e (${{ matrix.shard }}/4)` / `e2e build`）は
release PR では `validate` ジョブ内の Playwright suite が実施する
構成で、別ジョブとしては skip — v0.26.7〜v0.26.9 記録と同じ構造。

旧候補 SHA の run（`684d94fff` / `071c5add7` / `aa01fe213`）は
head 移動により本候補の証拠に含めない。`aa01fe213` の freeze
（52939994221）は `publication:check` の stale evidence で
failure — `356b39661` で snapshot を再記録して解消済み。

## Operator gates（step 9）

同一 candidate（値は一切出力・記録していない）:

| gate | verdict |
| --- | --- |
| `pnpm run r2:media:audit`（production read-only、`infisical run --env=prod --path=/` 経由で `CLOUDFLARE_R2_API_TOKEN` をプロセス内注入。2026-12-31 JST に本 candidate worktree で再実行） | **PASS** — verdict=OK、keys_total=230 / inside_allowlist=230 / outside=0、allowlist_prefixes=3、enumeration=complete、diff=none |
| `pnpm run infisical:check:cf --execute --require-live-worker --environment=prod`（`INFISICAL_TOKEN` は operator の CLI session から供給、`CLOUDFLARE_API_TOKEN` は Infisical dev env `/` の Worker-scoped token をプロセス env へ注入。Build Output は freeze run 52943736527 の成果物を `.cloudflare/output/v0` に配置して実施） | **PASS** — `[execute] all checks OK`。Infisical runtime contract (4-name) + Build Output binding contract (exact 3-name) + live Worker `final` contract auto-detected 一致。Tier 1 / Tier 2 / Tier 3 すべて OK。transcript `.tmp/step9-cf-secrets-transcript.txt`（status-only） |
| `pnpm run secrets:status:check --observation=.tmp/step9-cf-secrets-transcript.txt`（本記録作成時に再実行） | **PASS** — verdict=OK、required 5 rows すべて drift=MATCH。UNEXPECTED 5 件（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` / `CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` / `RELEASE_SMOKE_ADMIN_PASSWORD`）は v0.19.0〜v0.26.9 と同一の non-fatal set |

`validate:release` の local 実実行は行っていない — 同一 SHA で
freeze run が success しており、CI 証跡を正本とする
（v0.26.6〜v0.26.9 記録と同じ判断）。

## Frozen-candidate visual verification（Issue #1731）

- 判定記録: PR #1811
  [comment-8250209353](https://github.com/rebuildup/my-web-2026/pull/1811#issuecomment-8250209353)
  — **PASS**（`aa01fe213` 時点の再判定。`356b39661` との差分は
  publication surface snapshot の JSON 1 行のみで build output に
  影響しない）
- 証跡 branch: `evidence-0-26-10-candidate` @ `1f5c726a2`
  `docs/verification/release-0-26-10-candidate-aa01fe213/`（実画像
  22 枚 + INDEX.md + capture-summary.json + pixel-diff.json）
- 条件: `MY_WEB_2026_DATA_SOURCE=production-readonly` dev server
  （本番 D1/R2 read、write 拒否）vs `https://rebuildup.dev` v0.26.9
  および前回候補 `684d94fff` の capture、PC1280/SP390・fullPage・
  lazy load 済み。vs prod 16/22 pair pixel 完全一致 + live-data
  差分のみ、vs 前回候補 19/22 pair 完全一致 — 今回のコード差分は
  表示へ影響しない。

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
  `publishedRecords` 承認集合照合（`links` / link・video ブロック
  に加え本文 Markdown inline link の宛先も lexer 正規化で照合）、
  `validated` の digest 先行確認・rollback の current 非依存化・
  served-generation 前置照合、runbook、contract tests。
- 依存監査: freeze run の `Dependency advisory audit` step 成功
  （v0.26.9 で js-yaml・ws の High は解消済み）。
- live Worker は既に `final` contract と一致 — deploy 前の
  transition 段階は不要。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。merge → tag → GitHub Release publish は
人間ゲートのまま。
