# Phase B attestation + byte comparison — v0.26.7 tag target 00003e97f

- Date: 2026-12-30 (JST)
- Tag: `v0.26.7` → merge commit
  `00003e97f5bb676d6ae894d9e71b9429f2737e82`
  （PR #1751 verified merge、release-0-26-7 → main）
- Phase B run:
  [52681630503](https://github.com/rebuildup/my-web-2026/actions/runs/52681630503)
  （`push` on `main`、`github.sha` = merge commit = tag target、
  conclusion **success**）
- Phase A run（freeze）:
  [52669210009](https://github.com/rebuildup/my-web-2026/actions/runs/52669210009)
  （`workflow_dispatch` on `release-0-26-7`、candidate `a2c48eddf`、
  conclusion **success**）
- Phase A 記録:
  `docs/verification/supply-chain/attestation-byte-comparison-2026-12-30-a2c48eddf.md`、
  step-8/9 記録は同ファイルおよび PR #1751
  [comment-8209370688](https://github.com/rebuildup/my-web-2026/pull/1751#issuecomment-8209370688)
- 公開承認: PR #1751
  [comment-8209734132](https://github.com/rebuildup/my-web-2026/pull/1751#issuecomment-8209734132)、
  監督再判定対応の再撮影証跡:
  [comment-8210248498](https://github.com/rebuildup/my-web-2026/pull/1751#issuecomment-8210248498)
  （`evidence-0267-a2c48eddf` @ `2c111f0cc`）

## Commands executed

```bash
gh run download 52681630503 \
  -n artifact-attestation-00003e97f5bb676d6ae894d9e71b9429f2737e82 \
  -D .tmp/release-manifest/00003e97f5bb676d6ae894d9e71b9429f2737e82
gh run download 52681630503 \
  -n cf-build-output-00003e97f5bb676d6ae894d9e71b9429f2737e82 \
  -D .tmp/release-bytes/00003e97f5bb676d6ae894d9e71b9429f2737e82
git fetch --tags
pnpm run artifact:attestation:check -- \
  --manifest=.tmp/release-manifest/00003e97f5bb676d6ae894d9e71b9429f2737e82/0.26.7/artifact-attestation.json \
  --artifact-dir=.tmp/release-bytes/00003e97f5bb676d6ae894d9e71b9429f2737e82 \
  --release-tag=v0.26.7
pnpm run artifact:bytes:check -- \
  --artifact-dir=.tmp/release-bytes/00003e97f5bb676d6ae894d9e71b9429f2737e82 \
  --manifest=.tmp/release-manifest/00003e97f5bb676d6ae894d9e71b9429f2737e82/0.26.7/artifact-attestation.json
```

`--release-tag=v0.26.7` が期待 source commit を供給するため
`--source-sha` は不要。tag は merge commit `00003e97f…` を指すことを
check が `Release tag: v0.26.7 -> 00003e97f…` で実測確認した。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema `my-web-2026/artifact-attestation/v1`、391 file records、`Source commit: 00003e97f5bb676d6ae894d9e71b9429f2737e82`、`Release tag: v0.26.7 -> 00003e97f…`、tag version 0.26.7 一致、tree clean、project `my-web-2026@0.26.7`、lockfile digest `38be66c0c594ccfaa589b599e69f9070f74b078a7e13c4c35bd1e84c3583d8d3`（887 resolved）、pnpm `12.30.1`、Worker identity `my-web-2026`、unsigned、scope = GitHub Actions production-mode Build Output（deployed bytes NOT attested） |
| `artifact:bytes:check` | **PASS** — BYTES match: 391 file(s), 31,545,093 byte(s), aggregate `sha256:711d41a18a5325bcbed44753221f6e092271f22bf1e547d5fc7f3ecf93186dc6`; SECRETS clean: 152 file(s) scanned, 239 skipped as non-text or oversized |

## Phase A ↔ Phase B byte identity

freeze run（candidate `a2c48eddf`）と merge commit の push run が
生成した Build Output は **byte-identical**:

- file count: 391 = 391
- total bytes: 31,545,093 = 31,545,093
- aggregate: `sha256:711d41a18a5325bcbed44753221f6e092271f22bf1e547d5fc7f3ecf93186dc6`（同一）
- lockfile digest: `38be66c0…`（同一）

freeze candidate から tag target までの差分は release 証跡 docs
（Phase A / step-9 記録 `5ff4adc2c`）のみで、製品 tree・build 入力に
変更がないことと整合する。

Scope note: attested scope は GitHub Actions production-mode Build
Output のみで、Cloudflare 配備 bytes は対象外（owner decision）。
deploy 側の実測は
[`0.26.7-post-deploy.md`](../release/0.26.7-post-deploy.md) を参照。
