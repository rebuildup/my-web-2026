# Phase B attestation + byte comparison — v0.26.2 tag target 231367048

- Date: 2026-12-23 (JST)
- Tag: `v0.26.2` → merge commit
  `2313670480f1ce19ef04ae048f3d8751e0baf7c8`
  （PR #1627 verified merge、tree は release head `16a0a261c` と
  完全一致を確認済み）
- Phase B run:
  [51325131167](https://github.com/rebuildup/my-web-2026/actions/runs/51325131167)
  （`push` on `main`、`github.sha` = merge commit = tag target、
  conclusion **success**）
- Phase A 記録:
  [`attestation-byte-comparison-2026-12-23-8b86e1a5b.md`](./attestation-byte-comparison-2026-12-23-8b86e1a5b.md)
  （freeze candidate `8b86e1a5b`、run 51263662616）

## Commands executed

```bash
gh run download 51325131167 \
  -n artifact-attestation-2313670480f1ce19ef04ae048f3d8751e0baf7c8 \
  -D .tmp/release-manifest/2313670480f1ce19ef04ae048f3d8751e0baf7c8
gh run download 51325131167 \
  -n cf-build-output-2313670480f1ce19ef04ae048f3d8751e0baf7c8 \
  -D .tmp/release-bytes/2313670480f1ce19ef04ae048f3d8751e0baf7c8
git fetch --tags
node scripts/check-artifact/attestation.mjs \
  --manifest=.tmp/release-manifest/2313670480f1ce19ef04ae048f3d8751e0baf7c8/0.26.2/artifact-attestation.json \
  --artifact-dir=.tmp/release-bytes/2313670480f1ce19ef04ae048f3d8751e0baf7c8 \
  --release-tag=v0.26.2
node scripts/check-build/output-artifact.mjs \
  --artifact-dir=.tmp/release-bytes/2313670480f1ce19ef04ae048f3d8751e0baf7c8 \
  --manifest=.tmp/release-manifest/2313670480f1ce19ef04ae048f3d8751e0baf7c8/0.26.2/artifact-attestation.json
```

実行 checkout は tag target と同一 tree の `231367048`（detached
worktree）。`--release-tag=v0.26.2` が期待 source commit を供給する
ため `--source-sha` は不要。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、656 file records、`Source commit: 2313670480f1ce19ef04ae048f3d8751e0baf7c8`、`Release tag: v0.26.2 -> 231367048…`、tag version 0.26.2 一致、tree clean、project `my-web-2026@0.26.2`、lockfile digest `f3b760f901014f4fba00dd35ac49a374f1595cacab35987aa34021a85fbc3f79`（925 resolved）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 656 file(s), 43,949,532 byte(s), aggregate `sha256:d03fabe5fc45039f7f8b02fa226ec83c1983de5bbd038577052ef075b2660811`; SECRETS clean: 213 file(s) scanned, 443 skipped as non-text or oversized |

## Phase A ↔ Phase B byte identity

merge commit の push run が生成した Build Output は Phase A freeze
run（candidate `8b86e1a5b`）の artifact と **byte-identical**:

- file count: 656 = 656
- total bytes: 43,949,532 = 43,949,532
- aggregate: `sha256:d03fabe5fc45039f7f8b02fa226ec83c1983de5bbd038577052ef075b2660811`（同一）
- lockfile digest: `f3b760f9…`（同一）

freeze candidate から tag target までの差分は release 記録 docs
commit 2 件（`e5bab05e5` / `16a0a261c`）のみで、製品 tree・build
入力に変更がないことと整合する。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。deploy 側の実測は
[`0.26.2-post-deploy.md`](../release/0.26.2-post-deploy.md) を参照。
