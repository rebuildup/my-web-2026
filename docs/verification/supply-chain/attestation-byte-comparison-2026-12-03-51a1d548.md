# Phase A attestation + byte comparison — v0.21.1 candidate 51a1d548

- Date: 2026-12-03 (JST)
- Candidate: `release-0-21-1` head `51a1d548aaa8cf5dd631a3eba8aca409b9460e01`
  （PR #1453 第 2 回 review 対応 — render-contract closure audit の
  type-only import 正規表現バグ修正 + portfolio candidate 手順補完。
  `35d9a466` の docs-only 差分を含む）
- Freeze run: [47047836368](https://github.com/rebuildup/my-web-2026/actions/runs/47047836368)
  （`workflow_dispatch` on `release-0-21-1`、conclusion **success**）
- 先行 freeze: `47047646175`（`35d9a466` 向け）は本 commit push により
  stale となり cancel。最終候補は本 run の head。

## Commands executed

```bash
gh run download 47047836368 \
  -n artifact-attestation-51a1d548aaa8cf5dd631a3eba8aca409b9460e01 \
  -D .tmp/attestation-51a1d548aaa8cf5dd631a3eba8aca409b9460e01
gh run download 47047836368 \
  -n cf-build-output-51a1d548aaa8cf5dd631a3eba8aca409b9460e01 \
  -D .tmp/release-bytes/51a1d548aaa8cf5dd631a3eba8aca409b9460e01
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/attestation-51a1d548aaa8cf5dd631a3eba8aca409b9460e01/0.21.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/51a1d548aaa8cf5dd631a3eba8aca409b9460e01
pnpm run artifact:bytes:check \
  -- --manifest=.tmp/attestation-51a1d548aaa8cf5dd631a3eba8aca409b9460e01/0.21.1/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/51a1d548aaa8cf5dd631a3eba8aca409b9460e01
```

local checkout は `release-0-21-1` head `51a1d548`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `51a1d548aaa8cf5dd631a3eba8aca409b9460e01`、project `my-web-2026@0.21.1`、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,150,109 byte(s), aggregate `sha256:22059894900822eef5e7ac16cb71805d5565e17134948d6c90010f5e538cdeb0`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

全先行候補（`eb7ab76f` / `7be4cbcb` / `1b180e07` / `f755381e` /
`0523a88f`）と **byte 同一**。`51a1d548` の差分は
`scripts/build-github-profile/render-contract.mjs`（closure audit
正規表現 — Build Output 非同梱の tooling）と
`release-assets/portfolio/0.21.1/README.md`（docs）のみ。
render-contract generation は不変（`v1-509951166da58623`、
`profile:render-contract:check` PASS — closure audit も clean）。

## Step 9 への影響

`1b180e07` の step 9 記録は引き続き有効（`src/`・wrangler・secret
contract 不変、deploy bytes byte 同一を実測済み）。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B（merge 後、tag 対象 commit 自身の `main` push run）は
`docs/release.md` に従い別記録とする。
