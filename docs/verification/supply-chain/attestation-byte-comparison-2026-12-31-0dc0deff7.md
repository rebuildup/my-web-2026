# Phase B attestation + byte comparison — v0.26.9 tag target 0dc0deff7

- Date: 2026-12-31 (JST)
- Tag: `v0.26.9` → merge commit
  `0dc0deff7242202ce0c906320cb395f5819d3bf4`
  （PR #1799 verified merge、release-0-26-9 → main）
- Phase B run:
  [52927221791](https://github.com/rebuildup/my-web-2026/actions/runs/52927221791)
  （`push` on `main`、`github.sha` = merge commit = tag target、
  conclusion **success**）
- Phase A run（freeze）:
  [52922873448](https://github.com/rebuildup/my-web-2026/actions/runs/52922873448)
  （`workflow_dispatch` on `release-0-26-9`、candidate `ba2e87ea5`、
  conclusion **success**）
- Phase A 記録:
  `docs/verification/supply-chain/attestation-byte-comparison-2026-12-31-ba2e87ea5.md`、
  step-8/9 記録は同ファイルおよび PR #1799
- 公開承認: PR #1799
  [comment-8242796406](https://github.com/rebuildup/my-web-2026/pull/1799#issuecomment-8242796406)
  （session goal の v0.26.9 公開承認済み指示と併せて記録）
- 配備後証跡: `docs/verification/release-0-26-9-postdeploy/`
  （`evidence-0-26-9-postdeploy` branch @ `ac5df0965`）

## Commands executed

```bash
gh run download 52927221791 \
  -n artifact-attestation-0dc0deff7242202ce0c906320cb395f5819d3bf4 \
  -D .tmp/release-manifest/0dc0deff7242202ce0c906320cb395f5819d3bf4
gh run download 52927221791 \
  -n cf-build-output-0dc0deff7242202ce0c906320cb395f5819d3bf4 \
  -D .tmp/release-bytes/0dc0deff7242202ce0c906320cb395f5819d3bf4
git fetch --tags
pnpm run artifact:attestation:check -- \
  --manifest=.tmp/release-manifest/0dc0deff7242202ce0c906320cb395f5819d3bf4/0.26.9/artifact-attestation.json \
  --artifact-dir=.tmp/release-bytes/0dc0deff7242202ce0c906320cb395f5819d3bf4 \
  --release-tag=v0.26.9
pnpm run artifact:bytes:check -- \
  --artifact-dir=.tmp/release-bytes/0dc0deff7242202ce0c906320cb395f5819d3bf4 \
  --manifest=.tmp/release-manifest/0dc0deff7242202ce0c906320cb395f5819d3bf4/0.26.9/artifact-attestation.json
```

`--release-tag=v0.26.9` が期待 source commit を供給するため
`--source-sha` は不要。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、393 file records、`Source commit: 0dc0deff7242202ce0c906320cb395f5819d3bf4`、`Release tag: v0.26.9` が tag target と一致、project `my-web-2026@0.26.9`、lockfile digest `70fd23bec144d0df243e9cd818b30e5623dc1e078a5bc92e1e2a21feae509bf0`（887 resolved）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 393 file(s), 31,654,336 byte(s), aggregate `sha256:3959d2597a09d116b6bbba738653d4ca454121ba62de846320ac0c00cce43a36`; SECRETS clean: 154 file(s) scanned, 239 skipped as non-text or oversized |

## Phase A ↔ Phase B byte identity

freeze run（candidate `ba2e87ea5`）と merge commit の push run が
生成した Build Output は **byte-identical**:

- file count: 393 = 393
- total bytes: 31,654,336 = 31,654,336
- aggregate: `sha256:3959d2597a09d116b6bbba738653d4ca454121ba62de846320ac0c00cce43a36`（同一）
- lockfile digest: `70fd23be…`（同一）

freeze candidate から tag target までの差分は release 証跡 docs
（Phase A 記録 `a44d66fa4`）と merge commit のみで、製品 tree・
build 入力に変更がないことと整合する。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision）。
deploy 側の実測は
[`0.26.9-post-deploy.md`](../release/0.26.9-post-deploy.md) を参照。
