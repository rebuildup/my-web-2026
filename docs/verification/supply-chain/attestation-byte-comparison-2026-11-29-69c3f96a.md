# attestation と build output byte の照合記録（v0.18.0 Phase B / run 46175364888 / commit 69c3f96a / tag v0.18.0）

`docs/release.md` §9.1 の **Phase B（tag target commit の main push run
に対する照合）** の実行記録。Phase A 証跡は
[`attestation-byte-comparison-2026-11-29-a5863f74.md`](./attestation-byte-comparison-2026-11-29-a5863f74.md)
（freeze 候補 `a5863f74`、run 46169610508）で、本記録は tag が指す
merge commit に対するものである。

## 1. 対象

| 項目 | 値 |
| --- | --- |
| 対象 release | v0.18.0 |
| tag | `v0.18.0`（annotated tag object `5cda33a9…`） |
| tag target（merge commit） | `69c3f96a54bea83c6ab220b4c95ff002b6762196`（release-0-18-0 → main、PR #1336 merge） |
| 対象 manifest | `.tmp/release-manifest/69c3f96a…/0.18.0/artifact-attestation.json` |
| 対象 bytes | `.tmp/release-bytes/69c3f96a…/` |
| **照合した run** | [46175364888](https://github.com/rebuildup/my-web-2026/actions/runs/46175364888)（`event=push`、branch `main`、`github.sha` = merge commit、conclusion `success`） |

## 2. 手順と結果

```bash
SHA=69c3f96a54bea83c6ab220b4c95ff002b6762196
RUN=46175364888
gh run download $RUN -n artifact-attestation-$SHA -D .tmp/release-manifest/$SHA
gh run download $RUN -n cf-build-output-$SHA -D .tmp/release-bytes/$SHA
git fetch --tags

pnpm run artifact:attestation:check -- \
  --manifest=.tmp/release-manifest/$SHA/0.18.0/artifact-attestation.json \
  --artifact-dir=.tmp/release-bytes/$SHA \
  --release-tag=v0.18.0

pnpm run artifact:bytes:check -- \
  --artifact-dir=.tmp/release-bytes/$SHA \
  --manifest=.tmp/release-manifest/$SHA/0.18.0/artifact-attestation.json
```

### 2.1 attestation check（`--release-tag=v0.18.0`）

```text
PASS  Source commit: 69c3f96a54bea83c6ab220b4c95ff002b6762196
PASS  Artifact digest: sha-256:64f78a3cf28c6036830955e4c29407365b62515f7531b33424c2cbe92a58b347 (635 file(s), 49114718 bytes)
status: PASS
```

tag `v0.18.0` が manifest の `source.commit`（merge commit）と package
version `0.18.0` の双方に一致することを `--release-tag` 検査が確認した
（`RELEASE_TAG_COMMIT_MISMATCH` / `RELEASE_TAG_VERSION_MISMATCH` なし）。

### 2.2 build output byte 照合

```text
[build-output-artifact] BYTES    match — 635 file(s), 49114718 byte(s), aggregate sha256 64f78a3cf28c6036830955e4c29407365b62515f7531b33424c2cbe92a58b347
[build-output-artifact] SECRETS  clean
[build-output-artifact] PASS
```

aggregate digest は Phase A（freeze 候補 `a5863f74`）と同一
`64f78a3c…` — freeze 後に release-0-18-0 へ入った差分
（operator gate 記録 `0cf6308b`、CodeRabbit minor 解消 `b2c37e3c` /
PR #1337）は docs と build script・catalog prose のみで build output
bytes に影響しないことが byte 単位で確認された。

## 3. 判定

**Phase B PASS。** tag target commit `69c3f96a` の main push run が
生成した manifest と bytes は一致し、tag `v0.18.0` を名指す。この
manifest（`artifact-attestation-69c3f96a….json`）を GitHub Release
`v0.18.0` の `artifact-attestation-v0.18.0.json` として添付する。

併せて production `/api/v1/health` は `version: "0.18.0"` を返しており
（Cloudflare Workers Builds による deploy 完了）、Post-release 受入へ
進める状態である。
