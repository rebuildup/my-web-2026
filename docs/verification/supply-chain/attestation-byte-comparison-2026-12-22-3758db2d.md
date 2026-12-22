# Phase A attestation + byte comparison — v0.26.1 candidate 3758db2d

- Date: 2026-12-22 (JST)
- Candidate: `release-0-26-1` head
  `3758db2db3d2a8165bfa7747990981379cadf56c`
  （guard v0.1.6 evidence-manifest schema v2 適合 `d1bf2fb03` +
  Issue #1475 MEDIA 適合修正 — `public/share/procon2026` PNG→WebP
  変換と `.config/media-exceptions.json` file-level 例外を含む head）
- Freeze run:
  [51061586374](https://github.com/rebuildup/my-web-2026/actions/runs/51061586374)
  （`workflow_dispatch` on `release-0-26-1`、`github.sha` = candidate、
  conclusion **success**、attested-bytes obligations のみ per Issue #1531）

## Commands executed

```bash
gh run download 51061586374 \
  -n artifact-attestation-3758db2db3d2a8165bfa7747990981379cadf56c \
  -D .tmp/release-manifest/3758db2db3d2a8165bfa7747990981379cadf56c
gh run download 51061586374 \
  -n cf-build-output-3758db2db3d2a8165bfa7747990981379cadf56c \
  -D .tmp/release-bytes/3758db2db3d2a8165bfa7747990981379cadf56c
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/3758db2db3d2a8165bfa7747990981379cadf56c/0.26.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/3758db2db3d2a8165bfa7747990981379cadf56c
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/3758db2db3d2a8165bfa7747990981379cadf56c \
     --manifest=.tmp/release-manifest/3758db2db3d2a8165bfa7747990981379cadf56c/0.26.1/artifact-attestation.json
```

local checkout は `release-0-26-1` head `3758db2db`（= freeze 対象
commit）で実行。`--source-sha` は checkout HEAD と一致するため不要
（HEAD = manifest の `source.commit`）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、656 file records、`Source commit: 3758db2db3d2a8165bfa7747990981379cadf56c`、tree clean、project `my-web-2026@0.26.1`、lockfile digest `3020cb2b9af82533f6f6029427a9cc95bcff0752678bef64375999c26df81f3a`（917 resolved package versions）、pnpm `12.3.4`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 656 file(s), 43,915,489 byte(s), aggregate `sha256:d9ec53b65e487096a22c714cfb1b6ca2efcbaabdf048a2e9d1e17d9d0ee28b83`; SECRETS clean: 213 file(s) scanned, 443 skipped as non-text or oversized |

Operator gates on the same candidate:

| gate | verdict |
| --- | --- |
| `infisical run --env=prod -- pnpm run r2:media:audit` | **PASS** — verdict=OK、180/180 keys inside allowlist（prefixes from `src/cloudflare/media/visibility.ts`） |
| `pnpm run secrets:status:check --observation=.tmp/cf-secrets-obs.json` | **PASS** — verdict=OK、drift_failures=0、5 UNEXPECTED advisory（`CLOUDFLARE_ACCOUNT_ID` / `D1_API_TOKEN` / `R2_API_TOKEN` / `RELEASE_SMOKE_ADMIN_EMAIL` / `RELEASE_SMOKE_ADMIN_PASSWORD`、v0.26.0 と同一の non-fatal set） |

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。
