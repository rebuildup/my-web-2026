# Phase A attestation + byte comparison — v0.19.0 candidate ab818719（round 3）

- Date: 2026-11-29 (JST)
- Candidate: `release-0-19-0` head `ab8187193f6fe502e1894d6978522b4aaa07539a`
  （round 2 候補 `1386da41` + PR #1378 merge — #1368 CodeRabbit
  round-3 指摘対応: `selfContainedStylesheetOptOut` が enclosing
  条件の AND セマンティクスを強制するよう修正。script/test のみで
  shipped bytes への影響なし）
- Freeze run: [46256583837](https://github.com/rebuildup/my-web-2026/actions/runs/46256583837)
  （`workflow_dispatch` on `release-0-19-0`、conclusion **success**）
- Supersedes: round 2 candidate `1386da41`（release head が freeze 後に
  進んだため、release.md の「freeze run の github.sha = release head」
  契約に従い round 3 で再 freeze。round 1/2 の記録は
  `attestation-byte-comparison-2026-11-29-6915e2eb.md` /
  `attestation-byte-comparison-2026-11-29-1386da41.md` に履歴として残る）

## Commands executed

```bash
gh run download 46256583837 \
  -n artifact-attestation-ab8187193f6fe502e1894d6978522b4aaa07539a \
  -D .tmp/release-manifest/ab8187193f6fe502e1894d6978522b4aaa07539a
gh run download 46256583837 \
  -n cf-build-output-ab8187193f6fe502e1894d6978522b4aaa07539a \
  -D .tmp/release-bytes/ab8187193f6fe502e1894d6978522b4aaa07539a
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/ab8187193f6fe502e1894d6978522b4aaa07539a/0.19.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/ab8187193f6fe502e1894d6978522b4aaa07539a
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/ab8187193f6fe502e1894d6978522b4aaa07539a \
     --manifest=.tmp/release-manifest/ab8187193f6fe502e1894d6978522b4aaa07539a/0.19.0/artifact-attestation.json
```

local checkout は `git reset --hard origin/release-0-19-0` で release
head `ab818719` に合わせてから実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `ab818719`、tree clean、project `my-web-2026@0.19.0`、pnpm 12.3.4、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,128,915 byte(s), aggregate `sha256:20ca1e97367946ff475090791ceb2e6329794d8c052ac42f09d7cf4ea330fe78`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

round 2（`1386da41`）と **digest・byte 数が完全一致**
（`sha256:20ca1e97…` / 49,128,915 bytes）— #1378 の差分は
`scripts/check-reduced-motion.{mjs,test.mjs}` のみで build output に
一切現れないことを照合で確認した。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
