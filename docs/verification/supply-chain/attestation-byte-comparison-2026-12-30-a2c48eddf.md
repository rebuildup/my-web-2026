# Phase A attestation + byte comparison — v0.26.7 candidate a2c48eddf

- Date: 2026-12-30 (JST)
- Candidate: `release-0-26-7` head
  `a2c48eddf40aeb3c32ae0b8536bbf615a7300f55`
  （PR #1784「#1781 監督レビュー指摘の最終縮退を適用する」
  の merge commit。#1781 comment-8207572437 の最終縮退指示:
  `ido-bata-server-bot` の非公開化と Home works showcase
  （`#works` ギャラリー / `WorkGallery` 系 / `HeroFlow` 背景）の
  撤去。publication.json は pages `/` `/about` `/portfolio`
  `/links` `/contact` `/privacy`、projects `ube-kosen-map`
  `reel-2025` `ugoita`、tools `text-counter`）
- Freeze run:
  [52669210009](https://github.com/rebuildup/my-web-2026/actions/runs/52669210009)
  （`workflow_dispatch` on `release-0-26-7`、`github.sha` =
  candidate、conclusion **success**、validate 8m11s）
- 先行記録:
  [v0.26.7 Phase A 06c97f452](./attestation-byte-comparison-2026-12-30-06c97f452.md)
  — あの記録の後に #1784 が merge され head が `a2c48eddf` へ
  進んだため、本記録が現行 head に対する Phase A となる。
  `06c97f452` の記録は旧 candidate の証跡として残す。

## Commands executed

```bash
gh workflow run ci.yml --ref release-0-26-7   # freeze dispatch
SHA=a2c48eddf40aeb3c32ae0b8536bbf615a7300f55
RUN=52669210009
gh run download $RUN -n artifact-attestation-$SHA \
  -D .tmp/freeze-a2c48eddf/
gh run download $RUN -n cf-build-output-$SHA \
  -D .tmp/freeze-a2c48eddf/
node scripts/check-artifact/attestation.mjs \
  --manifest=.tmp/freeze-a2c48eddf/artifact-attestation-$SHA/0.26.7/artifact-attestation.json \
  --artifact-dir=.tmp/freeze-a2c48eddf/cf-build-output-$SHA \
  --source-sha=$SHA
node scripts/check-build/output-artifact.mjs \
  --artifact-dir=.tmp/freeze-a2c48eddf/cf-build-output-$SHA \
  --manifest=.tmp/freeze-a2c48eddf/artifact-attestation-$SHA/0.26.7/artifact-attestation.json
```

local checkout は `1781` worktree（ticket branch head `66fa064a5`
は release head `a2c48eddf` に包含済み）で実行したため、release
head 以外の commit を照合する規則に従い
`--source-sha=a2c48eddf40aeb3c32ae0b8536bbf615a7300f55` を付与した
（`docs/release.md` §9.1）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、391 file records、`Source commit: a2c48eddf40aeb3c32ae0b8536bbf615a7300f55`、tree clean、project `my-web-2026@0.26.7`、lockfile digest `38be66c0c594ccfaa589b599e69f9070f74b078a7e13c4c35bd1e84c3583d8d3`（887 resolved package versions）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 391 file(s), 31,545,093 byte(s), aggregate `sha256:711d41a18a5325bcbed44753221f6e092271f22bf1e547d5fc7f3ecf93186dc6`; SECRETS clean: 152 file(s) scanned, 239 skipped as non-text or oversized |

## Candidate CI（同一 SHA の検証）

| run | workflow | conclusion |
| --- | --- | --- |
| [52669210009](https://github.com/rebuildup/my-web-2026/actions/runs/52669210009) | CI（`workflow_dispatch` freeze on `release-0-26-7`） | **success** — `validate:release` 全 gate（validate 8m11s） |
| [52667434912](https://github.com/rebuildup/my-web-2026/actions/runs/52667434912) | CI（PR #1784 → `release-0-26-7`） | **success** — validate |
| [52667389316](https://github.com/rebuildup/my-web-2026/actions/runs/52667389316) | CI（push on ticket branch `1781`） | **success** — validate |
| [52669165922](https://github.com/rebuildup/my-web-2026/actions/runs/52669165922) | CI（push on `release-0-26-7`） | **success** — merge 後の重複実行（freeze run が同一 SHA で success） |
| [52669165939](https://github.com/rebuildup/my-web-2026/actions/runs/52669165939) | viewport regression | **success** |
| [52669165925](https://github.com/rebuildup/my-web-2026/actions/runs/52669165925) | browser compat | **success** |
| [52669165922](https://github.com/rebuildup/my-web-2026/actions/runs/52669165922) | storybook axe | **success** |
| [52669157637](https://github.com/rebuildup/my-web-2026/actions/runs/52669157637) | CI（push on `release-0-26-7`、先行分） | cancelled — merge 後の重複実行として supersede |

`e2e` shard / `e2e build` は PR #1784 では `ui-change` label 非対象の
ため skip。browser suite の実測は local Playwright（worktree 1781、
同一 build）で 41 tests pass + freeze run の `validate:release`
（`smoke-routes` を含む）で代替。freeze run は `validate:release`
を実行し browser suite の重複は設計上 skip（06c97f452 記録と同じ
構造）。

## v0.26.7 固有の補足（a2c48eddf）

- publication 縮退の最終形: `ido-bata-server-bot` は projects
  から除外され `/portfolio/ido-bata-server-bot` は 404（fresh
  capture で実測、`evidence-0267-a2c48eddf` branch の
  `0267-frozen-a2c48eddf/`）。Home の works showcase は DOM から
  撤去され、scrollH は 3031/2954 → 2314/2537（1280/390）。
- attested Build Output artifact に
  `workers/default/assets/tools/text-counter/app/` が含まれることを
  確認（`artifact:bytes:check` の 391 file 集合内）。Tool bundle の
  local preview 配信は `sync-cf/build-output.mjs` 実行 + preview
  再起動が必要 — capture 時の console 404 はこの同期漏れによる
  計測 artifact で、再起動後に iframe 実動作（統計描画）を両幅で
  再検証済み。
- Worker 契約面の差分なし（runtime secret / binding / migration /
  wrangler 設定は不変）。R2 key-set・media publication record の
  構造も不変 — 未公開 project 由来 media key は引き続き
  fail-closed 404。

## Operator gates（step 9）

同一 candidate（値は一切出力・記録していない）:

| gate | verdict |
| --- | --- |
| `pnpm run r2:media:audit`（production read-only、`infisical run --env=prod` 経由） | **PASS** — verdict=OK、230/230 keys inside allowlist、enumeration=complete、diff=none |
| `pnpm run infisical:check:cf --execute --require-live-worker`（`infisical run --env=dev` で `CLOUDFLARE_API_TOKEN` を供給し、`INFISICAL_TOKEN` は operator の CLI session から供給） | **PASS** — `[execute] all checks OK`。Infisical runtime contract (4-name) + Build Output binding contract (3-name) + live Worker `final` contract auto-detected 一致。transcript `.tmp/cf-secrets-a2c48eddf.txt`（status-only） |
| `pnpm run secrets:status:check --observation=.tmp/cf-secrets-a2c48eddf.txt` | **PASS** — verdict=OK、rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` / `CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` / `RELEASE_SMOKE_ADMIN_PASSWORD` の UNEXPECTED 5 件、v0.19.0〜v0.26.7-06c97f452 と同一の non-fatal set） |

`validate:release`（89 gates）の local 実行は実施していない — 同一
SHA で freeze run が success しており、CI 証跡を正本とする
（v0.26.6 / v0.26.7-373fc3545 / v0.26.7-06c97f452 記録と同じ判断）。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。merge → tag → GitHub Release publish は
人間ゲートのまま。
