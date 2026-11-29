# Phase A attestation + byte comparison — v0.19.0 candidate 1386da41（round 2）

- Date: 2026-11-29 (JST)
- Candidate: `release-0-19-0` head `1386da41b999ad878786ed8b996300c112eacaf2`
  （round 1 候補 `6915e2eb` + PR #1371 merge — #1370 レビュー指摘
  修正: motion fill-mode `both`、rendered strict read、
  reduced-motion gate 精度、証跡文書）
- Freeze run: [46249306803](https://github.com/rebuildup/my-web-2026/actions/runs/46249306803)
  （`workflow_dispatch` on `release-0-19-0`、conclusion **success**）
- Supersedes: round 1 candidate `6915e2eb`（fill-mode の実害バグを
  含むため差し替え。round 1 の記録は
  `attestation-byte-comparison-2026-11-29-6915e2eb.md` に履歴として残る）

## Commands executed

```bash
gh run download 46249306803 \
  -n artifact-attestation-1386da41b999ad878786ed8b996300c112eacaf2 \
  -D .tmp/release-manifest/1386da41b999ad878786ed8b996300c112eacaf2
gh run download 46249306803 \
  -n cf-build-output-1386da41b999ad878786ed8b996300c112eacaf2 \
  -D .tmp/release-bytes/1386da41b999ad878786ed8b996300c112eacaf2
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/1386da41b999ad878786ed8b996300c112eacaf2/0.19.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/1386da41b999ad878786ed8b996300c112eacaf2
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/1386da41b999ad878786ed8b996300c112eacaf2 \
     --manifest=.tmp/release-manifest/1386da41b999ad878786ed8b996300c112eacaf2/0.19.0/artifact-attestation.json
```

local checkout は `git pull --ff-only` で release head `1386da41` に
合わせてから実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `1386da41`、tree clean、project `my-web-2026@0.19.0`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,128,915 byte(s), aggregate `sha256:20ca1e97367946ff475090791ceb2e6329794d8c052ac42f09d7cf4ea330fe78`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

round 1（`6915e2eb`）の digest `sha256:bf91745b…` / 49,127,305 bytes
からの差分は #1370 のコード修正（motion.ts の fill-mode 宣言、
rendered.ts / snapshot-reads.ts）に対応する shipped bytes のみで、
文書・script のみの差分は build output に現れない。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
