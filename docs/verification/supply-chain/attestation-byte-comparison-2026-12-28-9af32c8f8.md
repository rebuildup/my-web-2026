# Phase B attestation + byte comparison — v0.26.6 tag target 9af32c8f8

- Date: 2026-12-28 (JST)
- Tag: `v0.26.6` → merge commit
  `9af32c8f845fdbb59bca185e9cf5eb55420643ed`
  （PR #1749 verified merge、2026-12-28T12:08:55Z）
- Phase B run:
  [52291801583](https://github.com/rebuildup/my-web-2026/actions/runs/52291801583)
  （`push` on `main`、`github.sha` = merge commit = tag target、
  conclusion **success**）
- Phase A run（freeze）:
  [52251145886](https://github.com/rebuildup/my-web-2026/actions/runs/52251145886)
  （`workflow_dispatch` on `release-0-26-6`、candidate `41a4f95ca`、
  conclusion **success**）
- Step 8 / Step 9 / Phase A 記録: PR #1749
  [comment-8147765891](https://github.com/rebuildup/my-web-2026/pull/1749#issuecomment-8147765891)
  と `docs/verification/ops/release-step-9-operator-gate-2026-12-28-v0266-41a4f95ca.md`、
  `docs/verification/supply-chain/attestation-byte-comparison-2026-12-28-41a4f95ca.md`

## Commands executed

```bash
gh run download 52291801583 \
  -n artifact-attestation-9af32c8f845fdbb59bca185e9cf5eb55420643ed \
  -D .tmp/release-manifest/9af32c8f845fdbb59bca185e9cf5eb55420643ed
gh run download 52291801583 \
  -n cf-build-output-9af32c8f845fdbb59bca185e9cf5eb55420643ed \
  -D .tmp/release-bytes/9af32c8f845fdbb59bca185e9cf5eb55420643ed
git fetch --tags
pnpm run artifact:attestation:check -- \
  --manifest=.tmp/release-manifest/9af32c8f845fdbb59bca185e9cf5eb55420643ed/0.26.6/artifact-attestation.json \
  --artifact-dir=.tmp/release-bytes/9af32c8f845fdbb59bca185e9cf5eb55420643ed \
  --release-tag="v0.26.6"
pnpm run artifact:bytes:check -- \
  --artifact-dir=.tmp/release-bytes/9af32c8f845fdbb59bca185e9cf5eb55420643ed \
  --manifest=.tmp/release-manifest/9af32c8f845fdbb59bca185e9cf5eb55420643ed/0.26.6/artifact-attestation.json
```

実行 checkout は candidate worktree（`.tmp/worktrees/candidate-0266`、
`public-candidate` head `b7350944c` = main `9af32c8f8` + 証跡 docs のみ）。
`--release-tag=v0.26.6` が期待 source commit を供給するため
`--source-sha` は不要。tag は merge commit `9af32c8f8…` を指すことを
check が `Release tag: v0.26.6 -> 9af32c8f8…` で実測確認した。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、660 file records、`Source commit: 9af32c8f845fdbb59bca185e9cf5eb55420643ed`、`Release tag: v0.26.6 -> 9af32c8f8…`、tag version 0.26.6 一致、tree clean、project `my-web-2026@0.26.6`、lockfile digest `e56f8e670a54006eea85c4c068f80b299cd8b52be838a9841f9e7fd2a621c21d`（887 resolved）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 660 file(s), 43,994,238 byte(s), aggregate `sha256:176c8ec32cd01d51ddef9e5944cd93da41c9726bded04c43fb133d332bac8852`; SECRETS clean: 217 file(s) scanned, 443 skipped as non-text or oversized |

## Phase A ↔ Phase B byte identity

freeze run（candidate `41a4f95ca`）と merge commit の push run が
生成した Build Output は **byte-identical**:

- file count: 660 = 660
- total bytes: 43,994,238 = 43,994,238
- aggregate: `sha256:176c8ec32cd01d51ddef9e5944cd93da41c9726bded04c43fb133d332bac8852`（同一）
- lockfile digest: `e56f8e67…`（同一）

freeze candidate から tag target までの差分は merge commit と release
証跡 docs（`475e2b600`）のみで、製品 tree・build 入力に変更がない
ことと整合する。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision）。
deploy 側の実測は
[`0.26.6-post-deploy.md`](../release/0.26.6-post-deploy.md) を参照。
