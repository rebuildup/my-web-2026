# Phase A attestation + byte comparison — v0.19.0 candidate 2fba742e（round 5）

- Date: 2026-11-29 (JST)
- Candidate: `release-0-19-0` head `2fba742ef4d84054efec54f2ea36f0e83757dd48`
  （round 4 候補 `497baa36` + PR #1387 merge — v22-motion 証跡を
  `<img>` 埋め込み harness で再生成し撮影 harness を永続化。
  docs / scripts / package.json script 追加 / knip.json entry のみで
  shipped bytes への影響なし）
- Freeze run: [46277827149](https://github.com/rebuildup/my-web-2026/actions/runs/46277827149)
  （`workflow_dispatch` on `release-0-19-0`、conclusion **success**）
- Supersedes: round 4 candidate `497baa36`（release head が freeze 後に
  進んだため round 5 で再 freeze。round 1〜4 の記録は
  `attestation-byte-comparison-2026-11-29-{6915e2eb,1386da41,ab818719,497baa36}.md`
  に履歴として残る）

## Commands executed

```bash
gh run download 46277827149 \
  -n artifact-attestation-2fba742ef4d84054efec54f2ea36f0e83757dd48 \
  -D .tmp/release-manifest/2fba742ef4d84054efec54f2ea36f0e83757dd48
gh run download 46277827149 \
  -n cf-build-output-2fba742ef4d84054efec54f2ea36f0e83757dd48 \
  -D .tmp/release-bytes/2fba742ef4d84054efec54f2ea36f0e83757dd48
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/2fba742ef4d84054efec54f2ea36f0e83757dd48/0.19.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/2fba742ef4d84054efec54f2ea36f0e83757dd48
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/2fba742ef4d84054efec54f2ea36f0e83757dd48 \
     --manifest=.tmp/release-manifest/2fba742ef4d84054efec54f2ea36f0e83757dd48/0.19.0/artifact-attestation.json
```

local checkout は `release-0-19-0` head `2fba742e` に合わせてから実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `2fba742e`、tree clean、project `my-web-2026@0.19.0`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,128,915 byte(s), aggregate `sha256:20ca1e97367946ff475090791ceb2e6329794d8c052ac42f09d7cf4ea330fe78`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

round 2〜4 と **digest・byte 数が完全一致**（`sha256:20ca1e97…` /
49,128,915 bytes）— #1387 の差分は evidence docs・capture
script・`package.json` script 1 行・`knip.json` entry のみで build
output に一切現れないことを照合で確認した。shipped bytes は
round 2 以降不変（4 連続一致）。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
