# Phase A attestation + byte comparison — v0.26.7 candidate 373fc3545

- Date: 2026-12-29 (JST)
- Candidate: `release-0-26-7` head
  `373fc35450f840453b78ad4046b14950e4dc1e7d`
  （PR #1751 の公開対象: #1748 全公開ページ刷新 + #1473 Notion
  ordered-body v2 ingest + 公開ページ欠陥修正を含む枝の先端）
- Freeze run:
  [52459331945](https://github.com/rebuildup/my-web-2026/actions/runs/52459331945)
  （`workflow_dispatch` on `release-0-26-7`、`github.sha` = candidate、
  conclusion **success**）
- 先行記録:
  [v0.26.6 Phase A 41a4f95ca](./attestation-byte-comparison-2026-12-28-41a4f95ca.md)
  / [v0.26.6 Phase B 9af32c8f8](./attestation-byte-comparison-2026-12-28-9af32c8f8.md)

## Commands executed

```bash
gh workflow run ci.yml --ref release-0-26-7   # freeze dispatch
gh run download 52459331945 \
  -n artifact-attestation-373fc35450f840453b78ad4046b14950e4dc1e7d \
  -D .tmp/release-manifest/373fc35450f840453b78ad4046b14950e4dc1e7d
gh run download 52459331945 \
  -n cf-build-output-373fc35450f840453b78ad4046b14950e4dc1e7d \
  -D .tmp/release-bytes/373fc35450f840453b78ad4046b14950e4dc1e7d
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/373fc35450f840453b78ad4046b14950e4dc1e7d/0.26.7/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/373fc35450f840453b78ad4046b14950e4dc1e7d
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/373fc35450f840453b78ad4046b14950e4dc1e7d \
     --manifest=.tmp/release-manifest/373fc35450f840453b78ad4046b14950e4dc1e7d/0.26.7/artifact-attestation.json
```

local checkout は `release-0-26-7-prep` worktree（HEAD =
`373fc3545` = freeze 対象 commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、643 file records、`Source commit: 373fc35450f840453b78ad4046b14950e4dc1e7d`、tree clean、project `my-web-2026@0.26.7`、lockfile digest `e56f8e670a54006eea85c4c068f80b299cd8b52be838a9841f9e7fd2a621c21d`（887 resolved package versions）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 643 file(s), 44,042,546 byte(s), aggregate `sha256:1647308b78393a8ca3933148f7f08e0a3ca10ad6b04b57e2314758129021b5e3`; SECRETS clean: 200 file(s) scanned, 443 skipped as non-text or oversized |

## Candidate CI（同一 SHA の全量検証）

| run | workflow | conclusion |
| --- | --- | --- |
| [52457057629](https://github.com/rebuildup/my-web-2026/actions/runs/52457057629) | CI（push on `release-0-26-7`） | **success** |
| [52457064950](https://github.com/rebuildup/my-web-2026/actions/runs/52457064950) | CI（PR #1751） | **success** — validate 17m6s（Playwright E2E 308 passed / 2 skipped / 0 failed を含む） |
| [52457064846](https://github.com/rebuildup/my-web-2026/actions/runs/52457064846) | browser compat | **success** |
| [52457064849](https://github.com/rebuildup/my-web-2026/actions/runs/52457064849) | viewport regression | **success** |
| [52457064950](https://github.com/rebuildup/my-web-2026/actions/runs/52457064950) | storybook axe | **success** |

`e2e` shard / `e2e build` は base=`main` の PR では設計上 skip
（`ci.yml` の `github.base_ref != 'main'` 条件）。Playwright E2E 本体は
`validate` job 内で実行済み。

Operator gates on the same candidate（値は一切出力・記録していない）:

| gate | verdict |
| --- | --- |
| `pnpm run r2:media:audit`（production read-only、`infisical run --env=prod -- infisical run --env=dev` 経由） | **PASS** — verdict=OK、230/230 keys inside allowlist（v0.26.6 の 180 から +50 = #1473 live sync が投入した `portfolio/notion/*` key を含む、全て allowlist 内）、enumeration=complete、diff=none |
| `pnpm run infisical:check:cf --execute --require-live-worker` | **PASS** — `[execute] all checks OK`。Infisical runtime contract (4-name) + Build Output binding contract (3-name) + live Worker `final` contract auto-detected 一致 |
| `pnpm run secrets:status:check --observation=.tmp/cf-secrets-373fc3545.txt` | **PASS** — verdict=OK、rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` / `CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` / `RELEASE_SMOKE_ADMIN_PASSWORD` の UNEXPECTED 5 件、v0.19.0〜v0.26.6 と同一の non-fatal set）。transcript `.tmp/cf-secrets-373fc3545.txt`（status-only） |

`validate:release`（89 gates）の local 実行は実施していない — 同一
SHA で PR CI `validate` job（全 suite + Playwright E2E）と freeze run
（attested-bytes obligations）が success しており、CI 証跡を正本と
する。local 再実行は operator 端末の global `core.hooksPath` が
fixture commit を遮断する既知の環境要因（v0.26.6 記録と同根）を
踏むだけで新情報を生まない。

## v0.26.7 固有の補足

- Worker 契約面の差分なし（runtime secret / binding / migration /
  wrangler 設定は不変）。live Worker は既に `final` contract と一致
  — deploy 前の transition 段階は不要。
- R2 key-set は 230 keys（v0.26.6 比 +50）。増分は #1473 Notion
  ordered-body ingest の live sync が `portfolio/notion/<sha>` 配下へ
  投入した media で、全て `PUBLIC_MEDIA_PREFIXES` 内。allowlist 外
  key なし。
- production の `portfolio/notion/*` 参照は現行 D1 の legacy
  `portfolio/<slug>/…` r2Key を維持しているため、本 release の
  deploy 前後で public media の 404 状態は変わらない（15 keys の
  pre-deploy gap は既知・継続監視）。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。merge → tag → GitHub Release publish は
人間ゲートのまま。
