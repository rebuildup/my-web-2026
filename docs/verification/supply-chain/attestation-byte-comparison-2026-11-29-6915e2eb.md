# Phase A attestation + byte comparison — v0.19.0 candidate 6915e2eb

- Date: 2026-11-29 (JST)
- Candidate: `release-0-19-0` head `6915e2eb9e9a3e946f19ae6e55f26608e4beb66f`
  （cut `89293b8b` + PR #1360 merge `233df330`（#1359 モーション）+
  PR #1361 merge `a0fdf6d0`（#1331 動的 surface 事前生成）+
  PR #1366 merge `6915e2eb`（#1314 残 surface 視覚改善）を全て含む）
- Freeze run: [46241538495](https://github.com/rebuildup/my-web-2026/actions/runs/46241538495)
  （`workflow_dispatch` on `release-0-19-0`、conclusion **success**、
  validate:integration — production Build Output、SBOM、
  attestation manifest、byte upload を含む）

## Commands executed

```bash
gh run download 46241538495 \
  -n artifact-attestation-6915e2eb9e9a3e946f19ae6e55f26608e4beb66f \
  -D .tmp/release-manifest/6915e2eb9e9a3e946f19ae6e55f26608e4beb66f
gh run download 46241538495 \
  -n cf-build-output-6915e2eb9e9a3e946f19ae6e55f26608e4beb66f \
  -D .tmp/release-bytes/6915e2eb9e9a3e946f19ae6e55f26608e4beb66f
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/6915e2eb9e9a3e946f19ae6e55f26608e4beb66f/0.19.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/6915e2eb9e9a3e946f19ae6e55f26608e4beb66f
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/6915e2eb9e9a3e946f19ae6e55f26608e4beb66f \
     --manifest=.tmp/release-manifest/6915e2eb9e9a3e946f19ae6e55f26608e4beb66f/0.19.0/artifact-attestation.json
```

local checkout は `git pull --ff-only` で release head `6915e2eb` に
合わせてから実行（`SOURCE_COMMIT_MISMATCH` 回避、v0.18.1 と同じ手順）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `6915e2eb`、tree clean、project `my-web-2026@0.19.0`、pnpm 12.3.4、unsigned（署名は主張しない） |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,127,305 byte(s), aggregate `sha256:bf91745b76477a9a4ef0ed7e423feb3766b635763f7e1f04609cfda094349ad4`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
