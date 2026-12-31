# Phase A attestation + byte comparison — v0.26.9 candidate ba2e87ea5

- Date: 2026-12-31 (JST)
- Candidate: `release-0-26-9` head
  `ba2e87ea5f4707d82c5a661fae0587b99bc01172`
  （公開ページの既存機能復元: リアクションと共有、作品の再読込・
  履歴復帰、欠落検出検査。DB migration なし。
  #1787 / #1798 / #1801 は本候補に含めない）
- Freeze run:
  [52922873448](https://github.com/rebuildup/my-web-2026/actions/runs/52922873448)
  （`workflow_dispatch` on `release-0-26-9`、`github.sha` =
  candidate、conclusion **success**）
- Superseded freeze: run
  [52886428366](https://github.com/rebuildup/my-web-2026/actions/runs/52886428366)
  on `3a965da67` — 凍結後にレビュー指摘対応
  （`ba2e87ea5` fix(reactions): U+FE0F 異体字 selector を跨ぐ
  無効化 glyph の再登録防止）と証跡 docs commit が乗ったため、
  現候補では再 freeze を実施した。旧記録
  `attestation-byte-comparison-2026-12-31-3a965da67.md` は本記録で
  置き換え。

## Commands executed

```bash
gh workflow run ci.yml --ref release-0-26-9   # freeze dispatch
SHA=ba2e87ea5f4707d82c5a661fae0587b99bc01172
RUN=52922873448
gh run download $RUN -n artifact-attestation-$SHA \
  -D .tmp/release-manifest/$SHA/
gh run download $RUN -n cf-build-output-$SHA \
  -D .tmp/release-bytes/$SHA/
# Tier 2 用に .cloudflare/output/v0 を本 freeze の Build Output へ張り替え
pnpm run artifact:attestation:check \
  --manifest=.tmp/release-manifest/$SHA/0.26.9/artifact-attestation.json \
  --artifact-dir=.tmp/release-bytes/$SHA
pnpm run artifact:bytes:check \
  --artifact-dir=.tmp/release-bytes/$SHA \
  --manifest=.tmp/release-manifest/$SHA/0.26.9/artifact-attestation.json
```

local checkout は `0268-release` worktree（HEAD = release head
`ba2e87ea5` と一致）のため `--source-sha` は不要
（`docs/release.md` §9.1）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、393 file records、`Source commit: ba2e87ea5f4707d82c5a661fae0587b99bc01172`、tree clean、project `my-web-2026@0.26.9`、lockfile digest `70fd23bec144d0df243e9cd818b30e5623dc1e078a5bc92e1e2a21feae509bf0`（887 resolved package versions）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 393 file(s), 31,654,336 byte(s), aggregate `sha256:3959d2597a09d116b6bbba738653d4ca454121ba62de846320ac0c00cce43a36`; SECRETS clean: 154 file(s) scanned, 239 skipped as non-text or oversized |

## Candidate CI（同一 SHA の検証）

| run | workflow | conclusion |
| --- | --- | --- |
| [52922873448](https://github.com/rebuildup/my-web-2026/actions/runs/52922873448) | CI（`workflow_dispatch` freeze on `release-0-26-9`） | **success** — `validate:release` 全 gate（Step 8 含む） |
| [52921857849](https://github.com/rebuildup/my-web-2026/actions/runs/52921857849) | CI（PR #1799 → `main`） | **success** — validate 内 Playwright E2E + Storybook axe |
| [52921857814](https://github.com/rebuildup/my-web-2026/actions/runs/52921857814) | browser compat | **success** |
| [52921857756](https://github.com/rebuildup/my-web-2026/actions/runs/52921857756) | viewport regression | **success** |
| [52921852657](https://github.com/rebuildup/my-web-2026/actions/runs/52921852657) | CI（push on `release-0-26-9`） | cancelled → rerun — freeze dispatch が同一 concurrency group (`refs/heads/release-0-26-9`) を共有するため初回 run を cancel。PR run が同一 SHA を包含検証済み |

分割 E2E ジョブ（`e2e (${{ matrix.shard }}/4)` / `e2e build`）は
release PR では `validate` ジョブ内の Playwright suite が実施する
構成で、別ジョブとしては skip — v0.26.7 記録と同じ構造。

## Operator gates（step 9）

同一 candidate（値は一切出力・記録していない）:

| gate | verdict |
| --- | --- |
| `pnpm run r2:media:audit`（production read-only、`infisical run --env=prod --path=/` 経由で `CLOUDFLARE_R2_API_TOKEN` をプロセス内注入） | **PASS** — verdict=OK、230/230 keys inside allowlist、allowlist_prefixes=3（`src/cloudflare/media/visibility.ts` 由来）、enumeration=complete、diff=none。本 freeze 差分は reactions 検証ロジックのみで media key-set に影響なし |
| `pnpm run infisical:check:cf --execute --require-live-worker --environment=prod`（`INFISICAL_TOKEN` は operator の CLI session（`infisical user get token`）から供給、`CLOUDFLARE_API_TOKEN` は Infisical dev env `/` の Worker-scoped token をプロセス env へ注入。Build Output は **freeze run 52922873448** の成果物を `.cloudflare/output/v0` に symlink 配置して再実施） | **PASS** — `[execute] all checks OK`。Infisical runtime contract (4-name) + Build Output binding contract (exact 3-name) + live Worker `final` contract auto-detected 一致。Tier 1 / Tier 2 / Tier 3 すべて OK。transcript `.tmp/step9-cf-secrets-transcript.txt`（status-only） |
| `pnpm run secrets:status:check --observation=.tmp/step9-cf-secrets-transcript.txt` | **PASS** — verdict=OK、rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` / `CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` / `RELEASE_SMOKE_ADMIN_PASSWORD` の UNEXPECTED 5 件、v0.19.0〜v0.26.7 と同一の non-fatal set） |

`validate:release` の local 実実行は行っていない — 同一 SHA で
freeze run が success しており、CI 証跡を正本とする
（v0.26.6 / v0.26.7 記録と同じ判断）。

実行上の注記（v0.26.6 記録と同じ制約を再確認）:

- `CLOUDFLARE_API_TOKEN` の取得は `INFISICAL_TOKEN` export **前**に
  行う（export 後は `infisical secrets get` が session token を優先
  して失敗する）。
- `pnpm run infisical:check:cf` / `secrets:status:check` は pnpm 12 で
  `--` 区切りをそのまま渡すため付けない。
- `secrets:status:check --observation` は transcript ファイルの
  **path** を取る（`--observation=<path>`）。
- freeze の `workflow_dispatch` と `release-*` への push は同一
  concurrency group（`refs/heads/release-0-26-9`）を共有するため、
  freeze 中の push run は cancel される。順序は push 検証完了 →
  freeze dispatch、または cancel 後の rerun で解消する。

## v0.26.9 固有の補足

- Worker 契約面の差分なし（runtime secret / binding / migration /
  wrangler 設定は不変）。DB migration なし。R2 key-set は
  230 keys（v0.26.7 と同数）で allowlist 内。
- `ba2e87ea5` は PR #1799 の CodeRabbit 指摘対応: 無効化した絵文字が
  U+FE0F 異体字 selector の違いで別 slug として再登録される欠陥を、
  `isSameEmojiGlyph`（glyph 同一性比較）で修正。回帰テスト追加済み。
- 依存監査: #1809 / #1810 で js-yaml・ws の High を解消済み。
  freeze run の `Dependency advisory audit` step 成功、
  `dependency-advisory-report-ba2e87ea5…` artifact 添付。
- #1593 短縮通知文の owner 承認（PR #1799
  comment-8242796406）を `quality/text/editorial-approvals.json`
  の `1593-compact-notice` record へ反映（decision=approved、
  provenance=owner-review、ownerConfirmation=confirmed）。
  fingerprint は変更集合が不変のため据え置き。
- live Worker は既に `final` contract と一致 — deploy 前の
  transition 段階は不要。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。merge → tag → GitHub Release publish は
人間ゲートのまま（owner 承認は PR #1799
comment-8242796406 で当該候補に対して取得済み）。
