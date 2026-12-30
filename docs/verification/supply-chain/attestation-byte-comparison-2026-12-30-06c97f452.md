# Phase A attestation + byte comparison — v0.26.7 candidate 06c97f452

- Date: 2026-12-30 (JST)
- Candidate: `release-0-26-7` head
  `06c97f45260b8a017e580adb138cb340c83fd857`
  （PR #1783「公開対象を基本6経路・代表作品・確認済みツールに限定する」
  の merge commit。#1781 の最小公開ベースライン: publication.json による
  pages `/` `/about` `/portfolio` `/links` `/contact` `/privacy`、
  projects `ube-kosen-map` `ido-bata-server-bot` `reel-2025` `ugoita`、
  tools `text-counter` への縮退を含む枝の先端）
- Freeze run:
  [52659045557](https://github.com/rebuildup/my-web-2026/actions/runs/52659045557)
  （`workflow_dispatch` on `release-0-26-7`、`github.sha` = candidate、
  conclusion **success**、14m13s）
- 先行記録:
  [v0.26.7 Phase A 373fc3545](./attestation-byte-comparison-2026-12-29-373fc3545.md)
  — あの記録の後に #1783 が merge され head が `06c97f452` へ進んだため、
  本記録が現行 head に対する Phase A となる。`373fc3545` の記録は
  旧 candidate の証跡として残す。

## Commands executed

```bash
gh workflow run ci.yml --ref release-0-26-7   # freeze dispatch
SHA=06c97f45260b8a017e580adb138cb340c83fd857
RUN=52659045557
gh run download $RUN -n artifact-attestation-$SHA \
  -D .tmp/release-manifest/$SHA
gh run download $RUN -n cf-build-output-$SHA \
  -D .tmp/release-bytes/$SHA
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/$SHA/0.26.7/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/$SHA \
     --source-sha=$SHA
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/$SHA \
     --manifest=.tmp/release-manifest/$SHA/0.26.7/artifact-attestation.json
```

local checkout は `1781` worktree（ticket branch head は release head
`06c97f452` に包含済み）で実行したため、release head 以外の commit を
照合する規則に従い `--source-sha=06c97f45260b8a017e580adb138cb340c83fd857`
を付与した（`docs/release.md` §9.1）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、391 file records、`Source commit: 06c97f45260b8a017e580adb138cb340c83fd857`、tree clean、project `my-web-2026@0.26.7`、lockfile digest `38be66c0c594ccfaa589b599e69f9070f74b078a7e13c4c35bd1e84c3583d8d3`（887 resolved package versions）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 391 file(s), 31,597,986 byte(s), aggregate `sha256:386486e767cec7b4218ccfaeec7b192f946711a22926247f342b4ab280d9c2b9`; SECRETS clean: 152 file(s) scanned, 239 skipped as non-text or oversized |

## Candidate CI（同一 SHA の検証）

| run | workflow | conclusion |
| --- | --- | --- |
| [52659045557](https://github.com/rebuildup/my-web-2026/actions/runs/52659045557) | CI（`workflow_dispatch` freeze on `release-0-26-7`） | **success** — `validate:release` 全 gate |
| [52659041970](https://github.com/rebuildup/my-web-2026/actions/runs/52659041970) | CI（PR #1783 → `release-0-26-7`） | **success** — validate 12m32s（Playwright E2E 含む） |
| [52659041943](https://github.com/rebuildup/my-web-2026/actions/runs/52659041943) | browser compat | **success** |
| [52659041984](https://github.com/rebuildup/my-web-2026/actions/runs/52659041984) | viewport regression | **success** |
| [52659041970](https://github.com/rebuildup/my-web-2026/actions/runs/52659041970) | storybook axe | **success** |
| [52659034930](https://github.com/rebuildup/my-web-2026/actions/runs/52659034930) | CI（push on `release-0-26-7`） | cancelled — merge 後の重複実行として supersede |

`e2e` shard / `e2e build` は PR #1783（base=`release-0-26-7`）では
`ui-change` label により実行済み（全 shard success）。freeze run は
`validate:release` を実行し browser suite の重複は設計上 skip。

Operator gates on the same candidate（値は一切出力・記録していない）:

| gate | verdict |
| --- | --- |
| `pnpm run r2:media:audit`（production read-only、`infisical run --env=prod` 経由） | **PASS** — verdict=OK、230/230 keys inside allowlist、enumeration=complete、diff=none |
| `pnpm run infisical:check:cf --execute --require-live-worker` | **PASS** — `[execute] all checks OK`。Infisical runtime contract (4-name) + Build Output binding contract (3-name) + live Worker `final` contract auto-detected 一致。transcript `.tmp/cf-secrets-06c97f452.txt`（status-only） |
| `pnpm run secrets:status:check --observation=.tmp/cf-secrets-06c97f452.txt` | **PASS** — verdict=OK、rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` / `CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` / `RELEASE_SMOKE_ADMIN_PASSWORD` の UNEXPECTED 5 件、v0.19.0〜v0.26.6 と同一の non-fatal set） |

`validate:release`（89 gates）の local 実行は実施していない — 同一
SHA で freeze run が success しており、CI 証跡を正本とする
（v0.26.6 / v0.26.7-373fc3545 記録と同じ判断）。

## v0.26.7 固有の補足

- Worker 契約面の差分なし（runtime secret / binding / migration /
  wrangler 設定は不変）。live Worker は既に `final` contract と一致
  — deploy 前の transition 段階は不要。
- R2 key-set は 230 keys（v0.26.6 比 +50）。増分は #1473 Notion
  ordered-body ingest の live sync が `portfolio/notion/<sha>` 配下へ
  投入した media で、全て `PUBLIC_MEDIA_PREFIXES` 内。allowlist 外
  key なし。
- publication 縮退により未公開 project の `portfolio/*` media key は
  `/media/<key>` で fail-closed 404 になるが、R2 object 自体は
  bucket に残る（key-set audit は object の存在のみを検査し、
  公開判定は Worker 側の publication record が担う）。公開対象
  4 projects の media は全て snapshot + D1 の publication record
  から承認されることを local preview で実測確認済み
  （`ido-bata-server-bot` cover `portfolio/notion/ef227abf…` を含む
  196 snapshot keys の sweep で、公開対象外の 404 は全て
  未公開 project 由来）。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。merge → tag → GitHub Release publish は
人間ゲートのまま。
