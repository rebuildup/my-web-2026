# Phase A attestation + byte comparison — v0.20.0 candidate 0fc4f27d

- Date: 2026-11-30 (JST)
- Candidate: `release-0-20-0` head `0fc4f27d4a5f342e62a5b413391faee9de191195`
  （round 5 最終候補 — round 4 `fd30048c` に runbook 更新手順の
  部分失敗対策強化（clone/cd/install/smoke/flip の abort ゲート、
  `ln -sfn` + BSD `mv -h` による link 自体の atomic 置換、daemon
  起動検証 + 自動 rollback、dangling symlink 復旧）を統合した head）
- Freeze run: [46405031934](https://github.com/rebuildup/my-web-2026/actions/runs/46405031934)
  （`workflow_dispatch` on `release-0-20-0`、conclusion **success**）
- 先行 round: [fd30048c round 4](./attestation-byte-comparison-2026-11-30-fd30048c.md)、
  [056b4aab round 3](./attestation-byte-comparison-2026-11-30-056b4aab.md)、
  [c605b1b7 round 2](./attestation-byte-comparison-2026-11-30-c605b1b7.md)、
  [4e3d7fbb round 1](./attestation-byte-comparison-2026-11-30-4e3d7fbb.md)

## Commands executed

```bash
gh run download 46405031934 \
  -n artifact-attestation-0fc4f27d4a5f342e62a5b413391faee9de191195 \
  -D .tmp/release-manifest/0fc4f27d4a5f342e62a5b413391faee9de191195
gh run download 46405031934 \
  -n cf-build-output-0fc4f27d4a5f342e62a5b413391faee9de191195 \
  -D .tmp/release-bytes/0fc4f27d4a5f342e62a5b413391faee9de191195
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/0fc4f27d4a5f342e62a5b413391faee9de191195/0.20.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/0fc4f27d4a5f342e62a5b413391faee9de191195
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/0fc4f27d4a5f342e62a5b413391faee9de191195 \
     --manifest=.tmp/release-manifest/0fc4f27d4a5f342e62a5b413391faee9de191195/0.20.0/artifact-attestation.json
```

local checkout は `release-0-20-0` head `0fc4f27d`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `0fc4f27d`、tree clean、project `my-web-2026@0.20.0`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,138,587 byte(s), aggregate `sha256:35ce68a93a78414854d260931ea4670248aae1e959a5be972590dac621d48c47`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

round 3・round 4 と **byte 完全一致** — round 4→5 の差分は
`docs/runbook/sync-jobs-runtime.md` のみで shipped bytes 非影響を
照合で確認（aggregate digest 同一）。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
