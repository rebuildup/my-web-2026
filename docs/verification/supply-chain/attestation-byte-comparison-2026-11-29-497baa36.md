# Phase A attestation + byte comparison — v0.19.0 candidate 497baa36（round 4）

- Date: 2026-11-29 (JST)
- Candidate: `release-0-19-0` head `497baa36a22624cc4f07887625cd44e9ca752bfd`
  （round 3 候補 `ab818719` + PR #1383 merge — #1368 CodeRabbit
  round-4 指摘対応: opt-out kill zone から opaque な入れ子条件
  ブロックを除外。script/test のみで shipped bytes への影響なし）
- Freeze run: [46262023232](https://github.com/rebuildup/my-web-2026/actions/runs/46262023232)
  （`workflow_dispatch` on `release-0-19-0`、conclusion **success**。
  初回 attempt は Issue closure audit が GitHub GraphQL 504 で
  一時失敗 → failed job のみ rerun で success）
- Supersedes: round 3 candidate `ab818719`（release head が freeze 後に
  進んだため round 4 で再 freeze。round 1〜3 の記録は
  `attestation-byte-comparison-2026-11-29-{6915e2eb,1386da41,ab818719}.md`
  に履歴として残る）

## Commands executed

```bash
gh run download 46262023232 \
  -n artifact-attestation-497baa36a22624cc4f07887625cd44e9ca752bfd \
  -D .tmp/release-manifest/497baa36a22624cc4f07887625cd44e9ca752bfd
gh run download 46262023232 \
  -n cf-build-output-497baa36a22624cc4f07887625cd44e9ca752bfd \
  -D .tmp/release-bytes/497baa36a22624cc4f07887625cd44e9ca752bfd
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/497baa36a22624cc4f07887625cd44e9ca752bfd/0.19.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/497baa36a22624cc4f07887625cd44e9ca752bfd
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/497baa36a22624cc4f07887625cd44e9ca752bfd \
     --manifest=.tmp/release-manifest/497baa36a22624cc4f07887625cd44e9ca752bfd/0.19.0/artifact-attestation.json
```

local checkout は `git reset --hard origin/release-0-19-0` で release
head `497baa36` に合わせてから実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `497baa36`、tree clean、project `my-web-2026@0.19.0`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,128,915 byte(s), aggregate `sha256:20ca1e97367946ff475090791ceb2e6329794d8c052ac42f09d7cf4ea330fe78`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

round 2/3 と **digest・byte 数が完全一致**（`sha256:20ca1e97…` /
49,128,915 bytes）— #1383 の差分も script/test のみで build
output に一切現れないことを照合で確認した。shipped bytes は
round 2 以降不変。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
