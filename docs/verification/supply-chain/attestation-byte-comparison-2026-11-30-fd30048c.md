# Phase A attestation + byte comparison — v0.20.0 candidate fd30048c

- Date: 2026-11-30 (JST)
- Candidate: `release-0-20-0` head `fd30048c9c33e8df41756c84b7a2588684dabbd0`
  （round 4 最終候補 — round 3 `056b4aab` に ops 更新保証の runbook
  再設計（per-tag release dir + atomic `current` symlink、#1394 goal
  要件）・motion-frame 監査 script 修正・visual doc inline path 修正を
  統合した head）
- Freeze run: [46399791477](https://github.com/rebuildup/my-web-2026/actions/runs/46399791477)
  （`workflow_dispatch` on `release-0-20-0`、conclusion **success**）
- 先行 round: [056b4aab round 3](./attestation-byte-comparison-2026-11-30-056b4aab.md)、
  [c605b1b7 round 2](./attestation-byte-comparison-2026-11-30-c605b1b7.md)、
  [4e3d7fbb round 1](./attestation-byte-comparison-2026-11-30-4e3d7fbb.md)

## Commands executed

```bash
gh run download 46399791477 \
  -n artifact-attestation-fd30048c9c33e8df41756c84b7a2588684dabbd0 \
  -D .tmp/release-manifest/fd30048c9c33e8df41756c84b7a2588684dabbd0
gh run download 46399791477 \
  -n cf-build-output-fd30048c9c33e8df41756c84b7a2588684dabbd0 \
  -D .tmp/release-bytes/fd30048c9c33e8df41756c84b7a2588684dabbd0
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/fd30048c9c33e8df41756c84b7a2588684dabbd0/0.20.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/fd30048c9c33e8df41756c84b7a2588684dabbd0
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/fd30048c9c33e8df41756c84b7a2588684dabbd0 \
     --manifest=.tmp/release-manifest/fd30048c9c33e8df41756c84b7a2588684dabbd0/0.20.0/artifact-attestation.json
```

local checkout は `release-0-20-0` head `fd30048c`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `fd30048c`、tree clean、project `my-web-2026@0.20.0`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,138,587 byte(s), aggregate `sha256:35ce68a93a78414854d260931ea4670248aae1e959a5be972590dac621d48c47`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

round 3（`056b4aab`）と **byte 完全一致** — round 3→4 の差分は
runbook・visual doc・監査 script のみで shipped bytes 非影響を照合で
確認（aggregate digest 同一）。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
