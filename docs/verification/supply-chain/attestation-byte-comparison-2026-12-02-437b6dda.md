# Phase A attestation + byte comparison — v0.21.0 candidate 437b6dda

- Date: 2026-12-02 (JST)
- Candidate: `release-0-21-0` head `437b6dda1d1e236e262617b14542a9364be876c6`
  （PR #1434 / Issue #1433 単一プロフィール・右側変動情報・Rank リング拡大・上流 `calculateRank` 整合復元統合後の v0.21.0 コード凍結候補）
- Freeze run: [46794722073](https://github.com/rebuildup/my-web-2026/actions/runs/46794722073)
  （`workflow_dispatch` on `release-0-21-0`、conclusion **success**）
- 先行候補記録: [v0.21.0 001d784c](./attestation-byte-comparison-2026-12-02-001d784c.md)（v31 差戻し前） / [v0.20.1 f45f1333](./attestation-byte-comparison-2026-12-01-f45f1333.md)

## Commands executed

```bash
gh run download 46794722073 \
  -n artifact-attestation-437b6dda1d1e236e262617b14542a9364be876c6 \
  -D .tmp/release-manifest/437b6dda1d1e236e262617b14542a9364be876c6
gh run download 46794722073 \
  -n cf-build-output-437b6dda1d1e236e262617b14542a9364be876c6 \
  -D .tmp/release-bytes/437b6dda1d1e236e262617b14542a9364be876c6
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/437b6dda1d1e236e262617b14542a9364be876c6/0.21.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/437b6dda1d1e236e262617b14542a9364be876c6
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/437b6dda1d1e236e262617b14542a9364be876c6 \
     --manifest=.tmp/release-manifest/437b6dda1d1e236e262617b14542a9364be876c6/0.21.0/artifact-attestation.json
```

local checkout は `release-0-21-0` head `437b6dda`（= freeze 対象
commit）で実行。

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1、635 file records、source commit `437b6dda1d1e236e262617b14542a9364be876c6`、tree clean、project `my-web-2026@0.21.0`、lockfile digest `5754b5dcddd4c655199e98de08c72c9577184522ad8a91390f38a5ea91a915af`（918 resolved package versions）、pnpm `12.3.4`、unsigned |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,145,547 byte(s), aggregate `sha256:1a7b6d504a5cec863718c63afa087f71f5c1e119cd9d9505baf6d838dc28e8dd`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

v31 候補 `001d784c`（635 file(s), 49,135,597 byte(s), aggregate
`sha256:6d381502…`）との差分は +9,950 bytes — #1433 の単一プロフィール・
右側変動情報／補助統計・拡大 Rank リングおよび `calculateRank` 上流復元
による shipped bytes の差分として期待どおり。lockfile digest は完全一致、
secrets scan は clean。

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
