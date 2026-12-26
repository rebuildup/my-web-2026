# Phase B attestation + byte comparison — v0.26.4 tag target 975cc3f3b

- Date: 2026-12-26 (JST)
- Tag: `v0.26.4` → merge commit
  `975cc3f3b6cecaebb7fa5aab0f0af295bf4f818c`
  （PR #1654 verified merge。owner 公開承認は
  [comment-8090507587](https://github.com/rebuildup/my-web-2026/pull/1654#issuecomment-8090507587)、
  HEAD `2cf68f859` 限定）
- Phase B run:
  [51935685121](https://github.com/rebuildup/my-web-2026/actions/runs/51935685121)
  （`push` on `main`、`github.sha` = merge commit = tag target、
  conclusion **success**）
- Phase A run（freeze）:
  [51800692161](https://github.com/rebuildup/my-web-2026/actions/runs/51800692161)
  （`workflow_dispatch` on `release-0-26-4`、candidate `fb97ff05a`、
  conclusion **success**）
- Step 8 / Step 9 / Phase A 記録: PR #1654
  [comment-8079068885](https://github.com/rebuildup/my-web-2026/pull/1654#issuecomment-8079068885)
  と `docs/verification/ops/release-step-9-operator-gate-2026-12-26-v0264-b2bb7a8dc.md`、
  `docs/verification/supply-chain/attestation-byte-comparison-2026-12-26-fb97ff05a.md`

## Commands executed

```bash
gh run download 51935685121 \
  -n artifact-attestation-975cc3f3b6cecaebb7fa5aab0f0af295bf4f818c \
  -D .tmp/release-manifest/975cc3f3b6cecaebb7fa5aab0f0af295bf4f818c
gh run download 51935685121 \
  -n cf-build-output-975cc3f3b6cecaebb7fa5aab0f0af295bf4f818c \
  -D .tmp/release-bytes/975cc3f3b6cecaebb7fa5aab0f0af295bf4f818c
git fetch --tags
pnpm run artifact:attestation:check -- \
  --manifest=.tmp/release-manifest/975cc3f3b6cecaebb7fa5aab0f0af295bf4f818c/0.26.4/artifact-attestation.json \
  --artifact-dir=.tmp/release-bytes/975cc3f3b6cecaebb7fa5aab0f0af295bf4f818c \
  --release-tag="v0.26.4"
pnpm run artifact:bytes:check -- \
  --artifact-dir=.tmp/release-bytes/975cc3f3b6cecaebb7fa5aab0f0af295bf4f818c \
  --manifest=.tmp/release-manifest/975cc3f3b6cecaebb7fa5aab0f0af295bf4f818c/0.26.4/artifact-attestation.json
```

実行 checkout は release worktree（`.tmp/worktrees/release-0-26-4`）。
`--release-tag=v0.26.4` が期待 source commit を供給するため
`--source-sha` は不要。tag は merge commit `975cc3f3b…` を指すことを
check が `Release tag: v0.26.4 -> 975cc3f3b…` で実測確認した。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、659 file records、`Source commit: 975cc3f3b6cecaebb7fa5aab0f0af295bf4f818c`、`Release tag: v0.26.4 -> 975cc3f3b…`、tag version 0.26.4 一致、tree clean、project `my-web-2026@0.26.4`、lockfile digest `e56f8e670a54006eea85c4c068f80b299cd8b52be838a9841f9e7fd2a621c21d`（887 resolved）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 659 file(s), 43,995,611 byte(s), aggregate `sha256:f3717f5ccf4fd23cd7898dcb07953afd7a553dc40c97f39d06f5f211b8ac8022`; SECRETS clean: 216 file(s) scanned, 443 skipped as non-text or oversized |

## Phase A ↔ Phase B byte identity

freeze run（candidate `fb97ff05a`）と merge commit の push run が
生成した Build Output は **byte-identical**:

- file count: 659 = 659
- total bytes: 43,995,611 = 43,995,611
- aggregate: `sha256:f3717f5ccf4fd23cd7898dcb07953afd7a553dc40c97f39d06f5f211b8ac8022`（同一）
- lockfile digest: `e56f8e67…`（同一）

freeze candidate から tag target までの差分は merge commit と証跡
docs（`b2bb7a8dc` / `2cf68f859`）のみで、製品 tree・build 入力に
変更がないことと整合する。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision）。
deploy 側の実測は
[`0.26.4-post-deploy.md`](../release/0.26.4-post-deploy.md) を参照。
