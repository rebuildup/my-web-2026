# Phase A attestation + byte comparison — v0.26.4 candidate fb97ff05a

- Date: 2026-12-26 (JST)
- Candidate: `release-0-26-4` head
  `fb97ff05a51fe2e13093d5a04097528e360212b3`
  （#1703/#1733 系の e2e fixture 修復 2 件 — #1704 `00c60d586`
  FIXTURE 宣言復元、#1734 `fb97ff05a` `generateApiKeyPlaintexts`
  復元 — を含む枝の先端。旧 freeze `f072d7390` 以降の追加単位は
  scripts / docs / vendor / 証跡整理と test fixture 修正のみで、
  runtime / UI の公開挙動を変えない）
- Freeze run:
  [51800692161](https://github.com/rebuildup/my-web-2026/actions/runs/51800692161)
  （`workflow_dispatch` on `release-0-26-4`、`github.sha` = candidate、
  conclusion **success**）

## Commands executed

```bash
gh run download 51800692161 \
  -n artifact-attestation-fb97ff05a51fe2e13093d5a04097528e360212b3 \
  -D .tmp/release-manifest/fb97ff05a51fe2e13093d5a04097528e360212b3
gh run download 51800692161 \
  -n cf-build-output-fb97ff05a51fe2e13093d5a04097528e360212b3 \
  -D .tmp/release-bytes/fb97ff05a51fe2e13093d5a04097528e360212b3
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/fb97ff05a51fe2e13093d5a04097528e360212b3/0.26.4/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/fb97ff05a51fe2e13093d5a04097528e360212b3
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/fb97ff05a51fe2e13093d5a04097528e360212b3 \
     --manifest=.tmp/release-manifest/fb97ff05a51fe2e13093d5a04097528e360212b3/0.26.4/artifact-attestation.json
```

local checkout は `release-0-26-4` head `fb97ff05a`（= freeze 対象
commit）で実行。`--source-sha` は checkout HEAD と一致するため不要
（HEAD = manifest の `source.commit`）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、659 file records、`Source commit: fb97ff05a51fe2e13093d5a04097528e360212b3`、tree clean、project `my-web-2026@0.26.4`、lockfile digest `e56f8e670a54006eea85c4c068f80b299cd8b52be838a9841f9e7fd2a621c21d`（887 resolved package versions）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 659 file(s), 43,995,611 byte(s), aggregate `sha256:f3717f5ccf4fd23cd7898dcb07953afd7a553dc40c97f39d06f5f211b8ac8022`; SECRETS clean: 216 file(s) scanned, 443 skipped as non-text or oversized |

Operator gates on the same candidate:

| gate | verdict |
| --- | --- |
| `infisical run --env=prod -- pnpm run r2:media:audit` | **PASS** — verdict=OK、180/180 keys inside allowlist（prefixes from `src/cloudflare/media/visibility.ts`）、enumeration=complete |
| `pnpm run secrets:status:check --observation=<prod transcript>` | **PASS** — verdict=OK、drift_failures=0、5 UNEXPECTED advisory（`CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_D1_API_TOKEN` / `CLOUDFLARE_R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` / `RELEASE_SMOKE_ADMIN_PASSWORD`、v0.26.0〜v0.26.2 と同一の non-fatal set）。observation は `infisical:check:cf --execute --require-live-worker` の status-only transcript（tier 1 のみ読む。値は非取得・非記録） |

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。step 8 / step 9 の operator gate 証跡は
`docs/verification/ops/` に別記録する。
