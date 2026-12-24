# Phase B attestation + byte comparison — v0.26.3 tag target 4db768c54

- Date: 2026-12-24 (JST)
- Tag: `v0.26.3` → merge commit
  `4db768c54e0994f7e901bfb290e06225d8d9a0c0`
  （PR #1630 verified merge、tree `cc25c426…` は freeze candidate
  `b683e6372` と完全一致を確認済み）
- Phase B run:
  [51506320834](https://github.com/rebuildup/my-web-2026/actions/runs/51506320834)
  （`push` on `main`、`github.sha` = merge commit = tag target、
  conclusion **success**）
- Phase A run（freeze）:
  [51496164258](https://github.com/rebuildup/my-web-2026/actions/runs/51496164258)
  （`workflow_dispatch` on `release-0-26-3`、candidate `b683e6372`、
  conclusion **success**）
- Step 8 / Step 9 記録: PR #1630
  [comment-8019555127](https://github.com/rebuildup/my-web-2026/pull/1630#issuecomment-8019555127)
  （step 8 `validate:release` 89/89 は #1643 実測記録）

## Commands executed

```bash
gh run download 51506320834 \
  -n artifact-attestation-4db768c54e0994f7e901bfb290e06225d8d9a0c0 \
  -D .tmp/release-manifest/4db768c54e0994f7e901bfb290e06225d8d9a0c0
gh run download 51506320834 \
  -n cf-build-output-4db768c54e0994f7e901bfb290e06225d8d9a0c0 \
  -D .tmp/release-bytes/4db768c54e0994f7e901bfb290e06225d8d9a0c0
git fetch --tags
node scripts/check-artifact/attestation.mjs \
  --manifest=.tmp/release-manifest/4db768c54e0994f7e901bfb290e06225d8d9a0c0/0.26.3/artifact-attestation.json \
  --artifact-dir=.tmp/release-bytes/4db768c54e0994f7e901bfb290e06225d8d9a0c0 \
  --release-tag=v0.26.3
node scripts/check-build/output-artifact.mjs \
  --artifact-dir=.tmp/release-bytes/4db768c54e0994f7e901bfb290e06225d8d9a0c0 \
  --manifest=.tmp/release-manifest/4db768c54e0994f7e901bfb290e06225d8d9a0c0/0.26.3/artifact-attestation.json
```

実行 checkout は tag target と同一 tree の worktree（`.tmp/worktrees/rel0263`、
HEAD `b683e6372`、merge commit と tree `cc25c426…` が一致）。
`--release-tag=v0.26.3` が期待 source commit を供給するため
`--source-sha` は不要。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、659 file records、`Source commit: 4db768c54e0994f7e901bfb290e06225d8d9a0c0`、`Release tag: v0.26.3 -> 4db768c54…`、tag version 0.26.3 一致、tree clean、project `my-web-2026@0.26.3`、lockfile digest `f3b760f901014f4fba00dd35ac49a374f1595cacab35987aa34021a85fbc3f79`（925 resolved）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 659 file(s), 43,999,179 byte(s), aggregate `sha256:ee4d9028810bc0d117dac77936d43e0983f9ead6ef1afc5634f87de596df2c7b`; SECRETS clean: 216 file(s) scanned, 443 skipped as non-text or oversized |

## Phase A ↔ Phase B byte identity

freeze run（candidate `b683e6372`）と merge commit の push run が
生成した Build Output は **byte-identical**:

- file count: 659 = 659
- total bytes: 43,999,179 = 43,999,179
- aggregate: `sha256:ee4d9028810bc0d117dac77936d43e0983f9ead6ef1afc5634f87de596df2c7b`（同一）
- lockfile digest: `f3b760f9…`（同一）

freeze candidate から tag target までの差分は merge commit のみで、
製品 tree・build 入力に変更がないことと整合する（両者の tree hash
`cc25c426…` が一致）。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision、
attestation §8）。deploy 側の実測は
[`0.26.3-post-deploy.md`](../release/0.26.3-post-deploy.md) を参照。
