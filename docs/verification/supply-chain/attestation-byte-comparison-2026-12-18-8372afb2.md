# Phase A / Phase B attestation + byte comparison — v0.25.0 (merge commit 8372afb2d)

- Date: 2026-12-18 (JST)
- Release: `v0.25.0` — サイト全体デザインシステム再構築（#1293 配下の全ページ統一 / #1484 上流デザインシステム）
- Release PR: #1547（`release-0-25-0` → `main`、merge commit `8372afb2d0b76432c3a6bda6c32c18f6d70fb114`）
- Tag: `v0.25.0`（→ `8372afb2d`、tag target commit と manifest の `source.commit` が一致することを `--release-tag` で機械確認済み）
- Record type: **Phase B**（tag target commit 自身の `main` push run による照合）。Phase A は候補証拠として併記するが、本 record が正本。

## Runs

| phase | run | commit | branch | conclusion |
| --- | --- | --- | --- | --- |
| Phase A（候補） | [50296584668](https://github.com/rebuildup/my-web-2026/actions/runs/50296584668) | `bf50b8f61a30870fef269fc58b590545efc2f445` | `release-0-25-0` | success |
| Phase B（tag target） | [50297828987](https://github.com/rebuildup/my-web-2026/actions/runs/50297828987) | `8372afb2d0b76432c3a6bda6c32c18f6d70fb114` | `main` | success |

両 run とも `CI` workflow の validate job（`validate:integration` 相当）で、
`artifact-attestation-<sha>` / `cf-build-output-<sha>` / `sbom-<sha>` /
`dependency-advisory-report-<sha>` artifact を保持（90 days）。

## Commands executed

```bash
gh run download 50297828987 \
  -n artifact-attestation-8372afb2d0b76432c3a6bda6c32c18f6d70fb114 \
  -D .tmp/v025/manifest-b
gh run download 50297828987 \
  -n cf-build-output-8372afb2d0b76432c3a6bda6c32c18f6d70fb114 \
  -D .tmp/v025/bytes-b
pnpm run artifact:attestation:check -- \
  --manifest=.tmp/v025/manifest-b/0.25.0/artifact-attestation.json \
  --artifact-dir=.tmp/v025/bytes-b \
  --release-tag=v0.25.0
pnpm run artifact:bytes:check -- \
  --artifact-dir=.tmp/v025/bytes-b \
  --manifest=.tmp/v025/manifest-b/0.25.0/artifact-attestation.json
```

local checkout は `8372afb2d`（detached worktree、= tag target commit）で実行。
Phase A も同一手順で run `50296584668` からダウンロードし、
`--source-sha=bf50b8f61a30870fef269fc58b590545efc2f445` を渡して照合。

## Results

| check | phase | verdict |
| --- | --- | --- |
| `artifact:attestation:check`（`--release-tag=v0.25.0`） | Phase B | **PASS** — tag が manifest の `source.commit`（`8372afb2d`）と project `my-web-2026@0.25.0` に解決。Attested scope: github-actions-production-build-output hashed; Cloudflare-deployed bytes NOT attested。Signature: unsigned（no signature claimed）。Cloudflare deploy id: not provided |
| `artifact:bytes:check` | Phase B | **PASS** — BYTES match: 656 file(s), 49,420,902 byte(s), aggregate `sha256:882428205db1a9787ddd07f8f47d3ddaa4c4e5e24df4d01a7c0937fe4f413fd8`。SECRETS clean: 213 file(s) scanned, 443 skipped |
| `artifact:attestation:check`（`--source-sha=bf50b8f61…`） | Phase A | **PASS** |
| `artifact:bytes:check` | Phase A | **PASS** — BYTES match: 656 file(s), 49,420,902 byte(s), aggregate `sha256:882428205db1a9787ddd07f8f47d3ddaa4c4e5e24df4d01a7c0937fe4f413fd8`。SECRETS clean |

## Phase A / Phase B 対比

- 両 phase の aggregate digest は **同一**（`sha256:882428205d…`、656 files /
  49,420,902 bytes）— release PR マージが docs / ledger / knip 登録のみを
  main 側に追加し、shipped bytes に影響しなかったことが実測で確認できた。
- manifest 同士の差分は `source.commit` / `source.branch` の 2 行のみ
  （`bf50b8f61` / `release-0-25-0` → `8372afb2d` / `main`）。lockfile digest・
  依存範囲・resolved package 数は同一。
- GitHub Release `v0.25.0` に添付された `artifact-attestation.json` は
  **Phase B manifest と byte-identical**（`diff` で確認）。Phase A 候補
  manifest は添付されていない（docs/release.md §9.1 の契約どおり）。

## 初回 FAIL の記録（検証環境起因・release 側の欠陥ではない）

最初の試行では `--release-tag=v0.25.0` 付き check が
`LOCKFILE_DIGEST_MISMATCH` / `DECLARED_DEPENDENCIES_MISMATCH` で FAIL した。
原因は検証実行を古い checkout（`main` ローカル ref が `1accdc1ec` =
v0.23.1 のまま）で行ったこと。tag target commit（`8372afb2d`）の detached
worktree で再実行したところ PASS。manifest と checkout の整合が必要な
check の性質上の失敗であり、bytes・tag・manifest 側の問題ではない。

## Scope note

- 本 manifest は GitHub Actions production-mode Build Output の整合性記録であり、
  Cloudflare Workers Builds がデプロイした bytes は attested scope 外
  （owner decision 2026-10-19、attestation §8）。
- `signature.status` は `unsigned`（署名鍵は存在しない）。偽の署名主張は行わない。
