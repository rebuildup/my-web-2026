# Phase A attestation + byte comparison — v0.26.2 candidate 8b86e1a5b

- Date: 2026-12-23 (JST)
- Candidate: `release-0-26-2` head
  `8b86e1a5ba6f2ddfb5dfb8451645be2954e47a65`
  （Issue #1625 security remediation — pnpm `12.3.4→12.30.1` pin 全面統一
  + `better-auth` / `@better-auth/api-key` `^1.7.7→^1.7.16` — を
  ticket PR #1626 で landing した head。GHSA-jg5c-8mvg-5wph /
  GHSA-q747-mqgr-4gh7 の remediation のみを含み、他の変更なし）
- Freeze run:
  [51263662616](https://github.com/rebuildup/my-web-2026/actions/runs/51263662616)
  （`workflow_dispatch` on `release-0-26-2`、`github.sha` = candidate、
  conclusion **success**）

## Commands executed

```bash
gh run download 51263662616 \
  -n artifact-attestation-8b86e1a5ba6f2ddfb5dfb8451645be2954e47a65 \
  -D .tmp/release-manifest/8b86e1a5ba6f2ddfb5dfb8451645be2954e47a65
gh run download 51263662616 \
  -n cf-build-output-8b86e1a5ba6f2ddfb5dfb8451645be2954e47a65 \
  -D .tmp/release-bytes/8b86e1a5ba6f2ddfb5dfb8451645be2954e47a65
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/8b86e1a5ba6f2ddfb5dfb8451645be2954e47a65/0.26.2/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/8b86e1a5ba6f2ddfb5dfb8451645be2954e47a65
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/8b86e1a5ba6f2ddfb5dfb8451645be2954e47a65 \
     --manifest=.tmp/release-manifest/8b86e1a5ba6f2ddfb5dfb8451645be2954e47a65/0.26.2/artifact-attestation.json
```

local checkout は `release-0-26-2` head `8b86e1a5b`（= freeze 対象
commit）で実行。`--source-sha` は checkout HEAD と一致するため不要
（HEAD = manifest の `source.commit`）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、656 file records、`Source commit: 8b86e1a5ba6f2ddfb5dfb8451645be2954e47a65`、tree clean、project `my-web-2026@0.26.2`、lockfile digest `f3b760f901014f4fba00dd35ac49a374f1595cacab35987aa34021a85fbc3f79`（925 resolved package versions）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 656 file(s), 43,949,532 byte(s), aggregate `sha256:d03fabe5fc45039f7f8b02fa226ec83c1983de5bbd038577052ef075b2660811`; SECRETS clean: 213 file(s) scanned |

Operator gates on the same candidate:

| gate | verdict |
| --- | --- |
| `infisical run --env=prod -- pnpm run r2:media:audit` | **PASS** — verdict=OK、180/180 keys inside allowlist（prefixes from `src/cloudflare/media/visibility.ts`） |
| `pnpm run secrets:status:check --observation=<prod name listing>` | **PASS** — verdict=OK、drift_failures=0、5 UNEXPECTED advisory（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` / `CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` / `RELEASE_SMOKE_ADMIN_PASSWORD`、v0.26.0 / v0.26.1 と同一の non-fatal set）。observation は `infisical export --env=prod` の secret NAME 一覧のみから生成（値は非取得・非記録） |

Builder note（Issue #1625）: Cloudflare Workers Builds の pnpm 解決は
`package.json#packageManager`（`pnpm@12.30.1`）が Corepack 経由で
`PNPM_VERSION` build variable より優先されるため、dashboard 側の
`PNPM_VERSION=12.3.4` は inert。dashboard 変数の同期は optional の
operator action であり release blocker ではない
（`docs/runbook/ci/cloudflare-workers-builds.md` 参照）。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。
