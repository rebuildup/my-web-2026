# attestation と build output byte の照合記録（v0.17.0 Phase B / run 46145916404 / commit 62fab839 / tag v0.17.0）

`docs/release.md` §9.1 の **Phase B（tag target commit の main push run
に対する照合）** の実行記録。Phase A 証跡は
[`attestation-byte-comparison-2026-11-28-2ef09c67.md`](./attestation-byte-comparison-2026-11-28-2ef09c67.md)
（freeze 候補 `2ef09c67`、run 46142074171）で、本記録は tag が指す
merge commit に対するものである。

## 1. 対象

| 項目 | 値 |
| --- | --- |
| 対象 release | v0.17.0 |
| tag | `v0.17.0`（annotated tag object `8a36bf68…`） |
| tag target（merge commit） | `62fab8391482ceeed70db4bea6e8ffec33f54fdf`（release-0-17-0 → main、PR #1315 merge） |
| 対象 manifest | `.tmp/release-manifest/62fab839…/0.17.0/artifact-attestation.json` |
| 対象 bytes | `.tmp/release-bytes/62fab839…/` |
| **照合した run** | [46145916404](https://github.com/rebuildup/my-web-2026/actions/runs/46145916404)（`event=push`、branch `main`、`github.sha` = merge commit、conclusion `success`） |

## 2. 手順と結果

```bash
SHA=62fab8391482ceeed70db4bea6e8ffec33f54fdf
RUN=46145916404
gh run download $RUN -n artifact-attestation-$SHA -D .tmp/release-manifest/$SHA
gh run download $RUN -n cf-build-output-$SHA -D .tmp/release-bytes/$SHA
git fetch --tags

pnpm run artifact:attestation:check -- \
  --manifest=.tmp/release-manifest/$SHA/0.17.0/artifact-attestation.json \
  --artifact-dir=.tmp/release-bytes/$SHA \
  --release-tag=v0.17.0

pnpm run artifact:bytes:check -- \
  --artifact-dir=.tmp/release-bytes/$SHA \
  --manifest=.tmp/release-manifest/$SHA/0.17.0/artifact-attestation.json
```

### 2.1 attestation check（`--release-tag=v0.17.0`）

```text
PASS  Source commit: 62fab8391482ceeed70db4bea6e8ffec33f54fdf
PASS  Artifact digest: sha-256:2ebb4451c05104db0f2e27a53280f73c4767ce3c5f2d01de6944b99757675b67 (631 file(s), 48507841 bytes)
status: PASS
```

tag `v0.17.0` が manifest の `source.commit`（merge commit）と package
version `0.17.0` の双方に一致することを `--release-tag` 検査が確認した
（`RELEASE_TAG_COMMIT_MISMATCH` / `RELEASE_TAG_VERSION_MISMATCH` なし）。

### 2.2 build output byte 照合

```text
[build-output-artifact] BYTES    match — 631 file(s), 48507841 byte(s), aggregate sha256 2ebb4451c05104db0f2e27a53280f73c4767ce3c5f2d01de6944b99757675b67
[build-output-artifact] SECRETS  clean — 193 file(s) scanned, 438 skipped as non-text or oversized
[build-output-artifact] PASS
```

aggregate digest は Phase A（freeze 候補 `2ef09c67`）と同一
`2ebb4451…` — merge 後の差分は docs のみで build output bytes に影響
しないことが byte 単位で確認された。

## 3. 判定

**Phase B PASS。** tag target commit `62fab839` の main push run が
生成した manifest と bytes は一致し、tag `v0.17.0` を名指す。この
manifest（`artifact-attestation-62fab839….json`）を GitHub Release
`v0.17.0` の `artifact-attestation-v0.17.0.json` として添付する。

併せて production `/api/v1/health` は `version: "0.17.0"` を返しており
（Cloudflare Workers Builds による deploy 完了）、Post-release 受入へ
進める状態である。
