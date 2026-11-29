# Phase A attestation + byte comparison — v0.19.0 candidate 94d50740（round 6）

- Date: 2026-11-29 (JST)
- Candidate: `release-0-19-0` head `94d50740754b8c04738ea023a04246606c059247`
  （round 5 候補 `2fba742e` + PR #1389 merge — #1368 CodeRabbit
  round-5 指摘対応: doc+reduce probe を computed animation-name
  判定へ変更、`--check` の exit code 修正、`selfContainedStylesheetOptOut`
  の `!important` kill rule 要求。script/test/docs のみで shipped
  bytes への影響なし）
- Freeze run: [46283468312](https://github.com/rebuildup/my-web-2026/actions/runs/46283468312)
  （`workflow_dispatch` on `release-0-19-0`、conclusion **success**）
- Supersedes: round 5 candidate `2fba742e`（release head が freeze 後に
  進んだため round 6 で再 freeze。round 1〜5 の記録は
  `attestation-byte-comparison-2026-11-29-{6915e2eb,1386da41,ab818719,497baa36,2fba742e}.md`
  に履歴として残る）

## Commands executed

```bash
gh run download 46283468312 \
  -n artifact-attestation-94d50740754b8c04738ea023a04246606c059247 \
  -D .tmp/release-manifest/94d50740754b8c04738ea023a04246606c059247
gh run download 46283468312 \
  -n cf-build-output-94d50740754b8c04738ea023a04246606c059247 \
  -D .tmp/release-bytes/94d50740754b8c04738ea023a04246606c059247
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/94d50740754b8c04738ea023a04246606c059247/0.19.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/94d50740754b8c04738ea023a04246606c059247
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/94d50740754b8c04738ea023a04246606c059247 \
     --manifest=.tmp/release-manifest/94d50740754b8c04738ea023a04246606c059247/0.19.0/artifact-attestation.json
```

local checkout は `release-0-19-0` head `94d50740` に合わせてから実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `94d50740`、tree clean、project `my-web-2026@0.19.0`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,128,915 byte(s), aggregate `sha256:20ca1e97367946ff475090791ceb2e6329794d8c052ac42f09d7cf4ea330fe78`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

round 2〜5 と **digest・byte 数が完全一致**（`sha256:20ca1e97…` /
49,128,915 bytes）— #1389 の差分は gate script・そのテスト・
capture harness・evidence docs のみで build output に一切現れない
ことを照合で確認した。shipped bytes は round 2 以降不変
（5 連続一致）。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
