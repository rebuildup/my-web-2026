# Phase A attestation + byte comparison — v0.26.10 candidate ef96c5605

- Date: 2026-12-31 (JST)
- Candidate: `release-0-26-10` head
  `ef96c5605abc9b4b98230bbe0739e57f144f0211`
  （CodeRabbit 第 2 ラウンド指摘対応後の再凍結候補。`356b39661`
  以降の差分は `ef96c5605` のみ — `PortfolioBody` の code block を
  固定 fence 経由の Markdown 再解析から `CodeBlock` 直接描画へ変更し、
  内側の fence 行で wrapper が閉じて未承認リンク宛先が live
  Markdown 化する経路を閉塞。回帰 test 追加）
- Freeze run:
  [52951456494](https://github.com/rebuildup/my-web-2026/actions/runs/52951456494)
  （`workflow_dispatch` on `release-0-26-10`、`github.sha` =
  candidate、conclusion **success**）
- 本記録 commit は docs-only であり build output に影響しない
  （v0.26.9 の `a44d66fa4`、前回記録 `beb955193` と同じ扱い）。
  Phase B は merge commit の `main` push run の manifest で
  byte 同一性を別途証明する。
- 先行 freeze 記録
  `attestation-byte-comparison-2026-12-31-356b39661.md`（および
  さらに前の `684d94fff` 記録）は旧候補の証跡としてそのまま残す
  （head 移動により本候補へ置き換え）。

## Commands executed

```bash
gh workflow run ci.yml --ref release-0-26-10   # freeze dispatch
SHA=ef96c5605abc9b4b98230bbe0739e57f144f0211
RUN=52951456494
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
`ef96c5605` と一致）のため `--source-sha` は不要
（`docs/release.md` §9.1）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、393 file records、`Source commit: ef96c5605abc9b4b98230bbe0739e57f144f0211`、tree clean、project `my-web-2026@0.26.10`、lockfile digest `70fd23bec144d0df243e9cd818b30e5623dc1e078a5bc92e1e2a21feae509bf0`（887 resolved package version(s)）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 393 file(s), 31,659,450 byte(s), aggregate `sha256:ed1d2f6e95d328a422b38033cc24547fb9c1c861da49fc49f58a2014d76ccb80`; SECRETS clean: 154 file(s) scanned, 239 skipped as non-text or oversized |

## Candidate CI（同一 SHA の検証）

| run | workflow | conclusion |
| --- | --- | --- |
| [52951456494](https://github.com/rebuildup/my-web-2026/actions/runs/52951456494) | CI（`workflow_dispatch` freeze on `release-0-26-10`） | **success** — `validate:release` 全 gate（Step 8 含む） |
| [52948445217](https://github.com/rebuildup/my-web-2026/actions/runs/52948445217) | CI（push on `release-0-26-10`） | **success** — `release_push_fast` により `validate:fast` のみ（初回 run は concurrency group `ci-CI-refs/heads/release-0-26-10` で workflow_dispatch freeze と相互キャンセルされ cancelled、rerun で success） |
| [52948451546](https://github.com/rebuildup/my-web-2026/actions/runs/52948451546) | CI（PR #1811 → `main`） | **success** — `validate:integration` 全 88 gate + storybook axe（15m50s） |
| [52948451516](https://github.com/rebuildup/my-web-2026/actions/runs/52948451516) | browser compat | **success** |
| [52948451526](https://github.com/rebuildup/my-web-2026/actions/runs/52948451526) | viewport regression | **success** |

分割 E2E ジョブ（`e2e (${{ matrix.shard }}/4)` / `e2e build`）は
release PR では `validate` ジョブ内の Playwright suite が実施する
構成で、別ジョブとしては skip — v0.26.7〜v0.26.9 記録と同じ構造。

旧候補 SHA の run（`684d94fff` / `071c5add7` / `aa01fe213` /
`356b39661` / `2a60f04b7`）は head 移動により本候補の証拠に含めない。
`356b39661` の freeze（52943736527）は成功していたが、その後の
`ef96c5605` が src/ を変更したため build output が変わり、本 freeze
で置き換えた。

## Operator gates（step 9）

同一 candidate（値は一切出力・記録していない）:

| gate | verdict |
| --- | --- |
| `pnpm run r2:media:audit`（production read-only、`infisical run --env=prod --path=/` 経由で `CLOUDFLARE_R2_API_TOKEN` をプロセス内注入。2026-12-31 JST に本 candidate worktree で実行） | **PASS** — verdict=OK、keys_total=230 / inside_allowlist=230 / outside=0、allowlist_prefixes=3、enumeration=complete、diff=none |
| `pnpm run infisical:check:cf --execute --require-live-worker --environment=prod`（`INFISICAL_TOKEN` は operator の CLI session から供給、`CLOUDFLARE_API_TOKEN` は Infisical dev env `/` の Worker-scoped token をプロセス env へ注入。Build Output は freeze run 52951456494 の成果物を `.cloudflare/output/v0` に配置して実施） | **PASS** — `[execute] all checks OK`。Infisical runtime contract (4-name) + Build Output binding contract (exact 3-name) + live Worker `final` contract auto-detected 一致。Tier 1 / Tier 2 / Tier 3 すべて OK。transcript `.tmp/step9-cf-secrets-transcript.txt`（status-only） |
| `pnpm run secrets:status:check --observation=.tmp/step9-cf-secrets-transcript.txt`（本記録作成時に実行） | **PASS** — verdict=OK、required 5 rows すべて drift=MATCH。UNEXPECTED 5 件（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` / `CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` / `RELEASE_SMOKE_ADMIN_PASSWORD`）は v0.19.0〜v0.26.9 と同一の non-fatal set |

`validate:release` の local 実実行は行っていない — 同一 SHA で
freeze run が success しており、CI 証跡を正本とする
（v0.26.6〜v0.26.9 記録と同じ判断）。

## Frozen-candidate visual verification（Issue #1731）

- 判定記録: PR #1811
  [comment-8250209353](https://github.com/rebuildup/my-web-2026/pull/1811#issuecomment-8250209353)
  — **PASS（機械比較）**。実施 session のモデルは画像を直接 view
  できないため、実 PNG の pixel 差分 + DOM metrics + bodyText 照合
  による機械的比較で判定したことが記録上明記されている
  （docs/release.md §候補検証 step 4 が求める「supervisor が実画像を
  開く」目視確認は未実施 — CodeRabbit 指摘を受け、本記録でも
  同じ限定を明記する）。
- 証跡 branch: `evidence-0-26-10-candidate` @ `1f5c726a2`
  `docs/verification/release-0-26-10-candidate-aa01fe213/`（実画像
  22 枚 + INDEX.md + capture-summary.json + pixel-diff.json）
- `aa01fe213` → `ef96c5605` の差分再判定: `071c5add7`（publication
  contract / sync runner）、`aa01fe213`（render-contract excluded）、
  `356b39661`（publication surface snapshot JSON 1 行）、
  `2a60f04b7`（Phase A doc）、`ef96c5605`（code block の literal
  render 化 + test）。描画出力への影響は `ef96c5605` のみが
  理論上あり得るが、変更経路（`bodyBlocks` の `code`）を使う公開
  コンテンツは bundle snapshot・本番 D1 publication の双方に
  現時点で存在しない（snapshot.json 内 `type:'code'` block 0 件、
  `portfolio_publication` は初回 sync まで空）ため、全公開経路の
  表示は不変。機械比較証跡の再利用はこの根拠で正当化される。
- **未検証として残すもの**: 実画像 22 枚の人間による目視確認。
  release.md step 4 の supervisor 目視は owner の公開承認判断に
  含めて確認を依頼する（merge / tag / Release の人間ゲートと同じ
  承認ポイント）。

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
  `publishedRecords` 承認集合照合（`links` / link・video ブロック・
  本文 Markdown inline link の宛先を renderer と同じ lexer で照合）、
  `validated` の digest 先行確認・rollback の current 非依存化・
  served-generation 前置照合、`PortfolioBody` code block の literal
  render（fence 注入による未承認リンク混入の閉塞）、reader 2 箇所の
  bundle fallback、runbook、contract/component tests。
- 依存監査: freeze run の `Dependency advisory audit` step 成功
  （v0.26.9 で js-yaml・ws の High は解消済み）。
- live Worker は既に `final` contract と一致 — deploy 前の
  transition 段階は不要。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。merge → tag → GitHub Release publish は
人間ゲートのまま。
