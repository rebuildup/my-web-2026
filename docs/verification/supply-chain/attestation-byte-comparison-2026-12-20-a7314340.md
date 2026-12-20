# Phase A attestation + byte comparison — v0.26.0 candidate a7314340

- Date: 2026-12-20 (JST)
- Candidate: `release-0-26-0` head
  `a731434017cd86ef3aee0194ea269e807036a41b`
  （上流デザインシステム基盤 8 プリミティブ統合 +
  SectionHeading description ink の axe color-contrast 修復
  `6ea7b9070` / probe 固定 `a73143401` を含む head）
- Freeze run:
  [50579833364](https://github.com/rebuildup/my-web-2026/actions/runs/50579833364)
  （`workflow_dispatch` on `release-0-26-0`、`github.sha` = candidate、
  conclusion **success**）

## Commands executed

```bash
gh run download 50579833364 \
  -n artifact-attestation-a731434017cd86ef3aee0194ea269e807036a41b \
  -D .tmp/release-manifest/a731434017cd86ef3aee0194ea269e807036a41b
gh run download 50579833364 \
  -n cf-build-output-a731434017cd86ef3aee0194ea269e807036a41b \
  -D .tmp/release-bytes/a731434017cd86ef3aee0194ea269e807036a41b
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/a731434017cd86ef3aee0194ea269e807036a41b/0.26.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/a731434017cd86ef3aee0194ea269e807036a41b
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/a731434017cd86ef3aee0194ea269e807036a41b \
     --manifest=.tmp/release-manifest/a731434017cd86ef3aee0194ea269e807036a41b/0.26.0/artifact-attestation.json
```

local checkout は `release-0-26-0` head `a73143401`（= freeze 対象
commit）で実行。`--source-sha` は checkout HEAD と一致するため不要
（HEAD = manifest の `source.commit`）。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、656 file records、`Source commit: a731434017cd86ef3aee0194ea269e807036a41b`、tree clean、project `my-web-2026@0.26.0`、lockfile digest `3020cb2b9af82533f6f6029427a9cc95bcff0752678bef64375999c26df81f3a`（917 resolved package versions）、pnpm `12.3.4`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 656 file(s), 49,423,004 byte(s), aggregate `sha256:1fbd2f4e5c19247f6a421a3e1719e8b117ae51f04bf7eb4b0521b47d86208b0e`; SECRETS clean: 213 file(s) scanned, 443 skipped as non-text or oversized |

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。Phase B は merge commit の `main` push run が生成する
manifest で別途実施する。
