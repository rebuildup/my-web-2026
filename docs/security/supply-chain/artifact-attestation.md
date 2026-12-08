# デプロイ artifact の attestation (#476)

> 監査対象: release commit と GitHub Actions が production mode で build した Build Output の対応
> 実装: `scripts/_artifact/attestation.mjs` / `scripts/check-artifact/attestation.mjs`
> gate: `pnpm run artifact:attestation:check`（`validate:integration` の末尾）
> 証跡: [`../../verification/supply-chain/artifact-sha-attestation.webp`](../../verification/supply-chain/artifact-sha-attestation.webp)

## 1. 何を保証するか

1 つの manifest が、CI が production mode で build した deploy artifact
（GitHub Actions の Build Output）の **byte**・**source commit**・
**依存解決**を同じ時点の事実として記録する。画像ではなく、次の
不変条件を gate が検査する。

| 事実 | 記録 | 検査 |
| --- | --- | --- |
| artifact の byte | 全 file の sha-256 と canonical aggregate digest | 再計算した digest と一致するか |
| artifact の形 | file 数 / 合計 byte 数 | 記録と一致するか。空 artifact は FAIL |
| source | 生成時は `git rev-parse HEAD`。検証時は `--source-sha` / `WORKERS_CI_COMMIT_SHA` / HEAD の順で期待 commit を決める。branch、tree 状態も記録する | 期待 commit と一致するか。生成時の `--source-sha` は拒否する。dirty tree は FAIL |
| release tag | `--release-tag=v<version>`（検証時のみ）。tag が解決する commit と、tag 名が宣言する version | manifest の `source.commit` と tag の commit、manifest の `project.version` と tag の version がそれぞれ一致するか。tag が解決できない / `v<version>` 形式でない場合は exit 2 |
| release version | `package.json#version` | 記録と一致するか |
| 依存範囲 | `package.json` の dependencies / devDependencies / optionalDependencies | 記録と一致するか |
| 依存解決 | `pnpm-lock.yaml` の sha-256 と解決 package 数 | 記録と一致するか |
| toolchain | `package.json#packageManager` | 記録と一致するか |
| Worker | canonical な `my-web-2026` | 記録と一致するか |
| Cloudflare identity | build UUID / deploy id（取得できた場合のみ） | 型だけ検査。値の真正性は検証しない |
| attested scope | `coverage.artifact_origin` / `coverage.deployed_bytes_attested` | manifest が attest する byte の範囲が宣言されているか。この tool が back できない coverage（Cloudflare deploy 済み byte の attestation）を名乗る場合は FAIL |
| 署名 | **unsigned** であること | 存在しない署名を表示しない |

manifest は timestamp を持たない。同じ artifact bytes・commit・依存入力
からは常に同じ文書が生成されるので、「release の manifest と手元の
artifact を比べる」が build の揺らぎの diff にならない。

## 2. 何を保証しないか

- **署名ではない。** この repository に signing key は無い。manifest は
  `signature.status = "unsigned"`、`algorithm` / `key_id` / `value` は
  すべて `null` と明記する。署名を名乗る文書は
  `SIGNATURE_UNSUPPORTED` で FAIL する。
- **deploy id の真正性は検証しない。** `--deploy-id` で渡された値を
  そのまま記録するだけであり、Cloudflare API は呼ばない。値を取得
  できないときは `null` のままにする（推測値を作らない）。
- **Cloudflare が deploy した artifact の byte は照合しない。** CI manifest は
  GitHub Actions の `validate` job が production mode で build した
  `.cloudflare/output/v0` を記述する。Cloudflare Workers Builds が
  別に build / deploy する artifact の byte を hash し、その digest を
  manifest と比べる経路は無い（§8-3）。owner 決定（2026-10-19）で、この
  範囲は本 Issue の外と確定している。この制限は manifest
  自身にも書き、`coverage.artifact_origin` と
  `coverage.deployed_bytes_attested: false` として公開 document に
  持たせる。`COVERAGE_UNSUPPORTED` / `COVERAGE_UNDECLARED` で
  fail closed するので、PASS 行を「deploy 済み byte の attestation」と
  読み違える余地はない。一方、「公開 release が tag で名指しする
  commit が manifest の source commit である」ことは `--release-tag` で
  fail-closed に検査できる（§4）。GitHub Release への添付は
  human-gated な release 操作であり、この tool は publish しない。
- **secret を読まない。** Infisical / Worker secret / `.dev.vars` /
  Cloudflare token のいずれにも触れない。入力は build output と
  tracked file（`package.json` / `pnpm-lock.yaml`）だけである。

## 3. manifest schema

`my-web-2026/artifact-attestation/v1`。

```json
{
  "schema": "my-web-2026/artifact-attestation/v1",
  "project": { "name": "my-web-2026", "version": "<package.json#version>" },
  "source": {
    "repository": "https://github.com/rebuildup/my-web-2026",
    "commit": "<40-char git sha>",
    "branch": "<branch or null>",
    "tree": "clean"
  },
  "dependencies": {
    "package_manager": "pnpm@<version>",
    "lockfile": {
      "path": "pnpm-lock.yaml",
      "sha256": "<lockfile digest>",
      "packages": 0
    },
    "declared": {
      "dependencies": {},
      "devDependencies": {},
      "optionalDependencies": {}
    }
  },
  "subject": {
    "kind": "cloudflare-build-output",
    "root": ".cloudflare/output/v0",
    "digest": { "algorithm": "sha-256", "value": "<aggregate digest>" },
    "file_count": 0,
    "total_bytes": 0,
    "files": [{ "path": "...", "kind": "file", "bytes": 0, "sha256": "..." }]
  },
  "cloudflare": {
    "provider": "cloudflare-workers-builds",
    "worker": "my-web-2026",
    "build_uuid": null,
    "deploy_id": null
  },
  "coverage": {
    "artifact_origin": "github-actions-production-build-output",
    "deployed_bytes_attested": false
  },
  "signature": {
    "status": "unsigned",
    "algorithm": null,
    "key_id": null,
    "value": null
  }
}
```

`subject.files` は path 順に並び、aggregate digest は
`kind \t path \t bytes \t sha256` の行を改行で連結した文字列の
sha-256 である。Build Output に symlink が現れた場合は FAIL し、
target 文字列だけを記録して link 先の byte を未 hash のまま残さない。
検証側も `kind` は `"file"` だけを受け付ける（生成器が出さない
entry 形を manifest が主張しないため、`"symlink"` を含む entry は
`MANIFEST_FILES_INVALID` になる）。

`coverage` は manifest が attest する byte の範囲そのものである。
`artifact_origin` は hash した Build Output の出所、
`deployed_bytes_attested` は「Cloudflare Workers Builds が deploy する
byte を hash したか」。この tool が生成するのは前者だけなので
後者は常に `false` であり、`true` を名乗る manifest は
`COVERAGE_UNSUPPORTED`、`coverage` を持たない manifest は
`COVERAGE_UNDECLARED` として FAIL する（署名を名乗るのと同じ
fail-closed）。この schema は #476 で導入され、まだ公開
document として出过ことが無いため、初回 release 前に追加した field は
v1 のまま扱う。

## 4. コマンド

```bash
# CI / release branch: Build Output から生成し、同じ artifact に対して検証する
pnpm run artifact:attestation:check

# 公開済み manifest を手元の artifact と照合する
pnpm run artifact:attestation:check -- \
  --manifest=release-assets/supply-chain/<version>/artifact-attestation.json

# 公開済み manifest を、CI が保持している attested byte と照合する（Issue #816）
gh run download <run-id> -n cf-build-output-<sha> -D .tmp/release-bytes/<sha>
pnpm run artifact:attestation:check -- \
  --manifest=<published-manifest.json> \
  --artifact-dir=.tmp/release-bytes/<sha> \
  --release-tag="v<version>"

# 取得した byte 自体を照合する（reason code 付き）。byte の中身は表示しない
pnpm run artifact:bytes:check -- \
  --artifact-dir=.tmp/release-bytes/<sha> \
  --manifest=<published-manifest.json>

# byte を保持していない manifest の内部整合だけを検査する（Issue #816）
# PASS は「記録が自己整合している」であり、byte 照合ではない。常に
# bytes_verified=false を出力する
node scripts/check-attestation/manifest-integrity.mjs \
  --manifest=<published-manifest.json>

# release tag の commit と照合する（tag は release owner の操作で作られる）。
# manifest は tag が指す commit 自身の run が生成したものを使う
# （通常 merge では merge commit の `main` push run。§7 参照）
pnpm run artifact:attestation:check -- \
  --manifest=release-assets/supply-chain/<version>/artifact-attestation.json \
  --release-tag="v$(node -p "require('./package.json').version")"

# 検証画像を再生成する（documentation tool。validate:* では走らない）
pnpm run artifact:attestation:report
```

| option | 意味 |
| --- | --- |
| `--artifact-dir=<dir>` | hash する artifact（既定 `.cloudflare/output/v0`） |
| `--manifest=<path>` | 生成せず既存 manifest を検証する |
| `--out=<path>` | 生成物の出力先（既定 `release-assets/supply-chain/<version>/artifact-attestation.json`） |
| `--source-sha=<sha>` | `--manifest` 検証時の期待 source commit。未指定時は `WORKERS_CI_COMMIT_SHA`、次に `git rev-parse HEAD`。生成時は checked-out HEAD のみを使い、この option を指定すると exit 2 |
| `--release-tag=<name>` | `--manifest` 検証時に release tag を名指しする。tag が解決する commit が manifest の `source.commit`、tag 名の version が manifest の `project.version` と一致することを要求する。tag が無い / `v<version>` 形式でない / `--source-sha` と矛盾する場合は exit 2。生成時は exit 2 |
| `--branch=<name>` | manifest に記録する branch |
| `--build-uuid=<id>` | 取得済みの Cloudflare Workers Builds UUID |
| `--deploy-id=<id>` | 取得済みの Cloudflare deploy id。無い場合は指定しない |
| `--allow-dirty` | dirty tree からの**ローカル観測専用**。CI では使わない |

`pnpm run artifact:bytes:check`（`scripts/check-build/output-artifact.mjs`）は
**取得した** byte 自体を検査する。reason code は
`SHAPE_MISMATCH` / `PATH_SET_MISMATCH` / `FILE_DIGEST_MISMATCH` /
`AGGREGATE_DIGEST_MISMATCH` / `SYMLINK_PRESENT` / `SECRET_SHAPE_DETECTED`。
出力は件数・path・digest・detector id のみで、file の内容も credential も
表示しない（AGENTS.md §4）。

exit code: `0` = PASS、`1` = mismatch / finding、`2` = 入力不正。
出力は status-only で、artifact の内容や secret 値は表示しない。

## 5. 正常 / 異常の観測

`pnpm run artifact:attestation:report` は同じ関数から次の 2 状態を
描画する。画像は証跡の一部であり、証明ではない。挙動は
`scripts/check-artifact/attestation.test.mjs` が assertion する。

### 正常

- fixture Build Output の digest、fixture source commit、lockfile digest、
  project version が一致する。
- `signature: unsigned (no signature claimed)`。
- `deploy id: not provided (no id invented)`。

### 異常

| scenario | mutation | finding |
| --- | --- | --- |
| tampered artifact | `workers/default/bundle/worker.js` に 1 byte 追加 | `ARTIFACT_DIGEST_MISMATCH` |
| wrong source | 期待 commit を別 SHA にする | `SOURCE_COMMIT_MISMATCH` |
| release tag drift | release tag が manifest の `source.commit` 以外の commit を指す | `RELEASE_TAG_COMMIT_MISMATCH` |
| release tag version drift | tag 名が manifest の `project.version` 以外の version を宣言する | `RELEASE_TAG_VERSION_MISMATCH` |
| lockfile drift | manifest 生成後に `pnpm-lock.yaml` を変更 | `LOCKFILE_DIGEST_MISMATCH` |
| fabricated signature | `status: "unsigned"` のまま signature field を埋める | `SIGNATURE_INCONSISTENT` |
| fabricated coverage | `coverage.deployed_bytes_attested` を `true` にする | `COVERAGE_UNSUPPORTED` |
| undeclared coverage | `coverage` を削除する | `COVERAGE_UNDECLARED` |

## 6. 修復手順

| finding | 意味 | 修復 |
| --- | --- | --- |
| `ARTIFACT_DIGEST_MISMATCH` / `ARTIFACT_SHAPE_MISMATCH` | 手元の byte が記録した build と違う | 記録された commit から rebuild する。drift した artifact を deploy / publish しない |
| `ARTIFACT_EMPTY` | hash 対象が空 | Build Output を生成してから再実行する |
| `SOURCE_COMMIT_MISMATCH` | release / workflow の commit と artifact の source が違う | release を止め、記録された commit を checkout して rebuild する |
| `RELEASE_TAG_COMMIT_MISMATCH` | 公開する release tag が manifest の source commit を指していない | manifest を release に添付しない。その manifest は別 commit（例: release ブランチ head）のものであり、tag が指す commit 自身の run が生成した manifest を使う（`docs/release.md` §9.1 phase B） |
| `RELEASE_TAG_VERSION_MISMATCH` | tag 名が別の release version を宣言している | 正しい release の tag を使う。別 version の manifest を添付しない |
| `SOURCE_TREE_DIRTY` / `WORKTREE_DIRTY` | dirty tree は commit を記述しない | commit / stash して rebuild し、manifest を再生成する |
| `LOCKFILE_DIGEST_MISMATCH` / `LOCKFILE_INVENTORY_MISMATCH` | 依存解決が記録と違う | lockfile を戻すか、再生成して差分を review する |
| `DECLARED_DEPENDENCIES_MISMATCH` | `package.json` の範囲が記録と違う | release commit から再生成する |
| `PACKAGE_MANAGER_MISMATCH` | toolchain が記録と違う | 同じ package manager で rebuild する |
| `PROJECT_VERSION_MISMATCH` / `PROJECT_IDENTITY_MISMATCH` | 別 release の manifest | release commit で再生成する |
| `WORKER_IDENTITY_MISMATCH` | 別 Worker の manifest | この repository で再生成する |
| `SIGNATURE_UNSUPPORTED` / `SIGNATURE_INCONSISTENT` | この repo が検証できない署名を名乗っている | 署名 field を消して unsigned にする。本物の署名 authority を追加するまで署名を表示しない |
| `COVERAGE_UNSUPPORTED` | この tool が back できない attestation 範囲（例: Cloudflare deploy 済み byte）を名乗っている | 現行 tool で再生成する。deploy 済み byte の attestation は owner 判断（§8-3）であり、実現するまで公開 manifest にその claim を書かない |
| `COVERAGE_UNDECLARED` | manifest が attest する byte の範囲を宣言していない | 現行 tool で再生成する。範囲を書かない manifest は何を attest したか読み取れない |
| `SCHEMA_UNSUPPORTED` | 未知の schema | 現行 tool で再生成する |
| `DIGEST_ALGORITHM_UNSUPPORTED` | sha-256 以外の digest | 現行 tool で再生成する |
| `MANIFEST_FILES_INVALID` / `MANIFEST_FILE_DIGEST_MISMATCH` | per-file 記録が aggregate と一致しない（手編集を含む） | 手で編集せず再生成する |
| `CLOUDFLARE_IDENTITY_INVALID` | id が空文字など | 実際に取得した id だけを記録し、無ければ `null` にする |
| `MANIFEST_UNREADABLE` | JSON として読めない | 再生成する |

## 7. CI / release integration

- `validate:integration` の最後（最終 `build:cf:production` の後）に
  `pnpm run artifact:attestation:check` を置く。CI の `validate` job は
  この中で manifest を生成し、GitHub Actions が build した
  `.cloudflare/output/v0` に対して直ちに検証する。Cloudflare Workers
  Builds の production artifact はこの gate の対象外である（§8-3）。
  そのため CI log の `PASS  Attested scope: ...` 行と manifest の
  `coverage` が、attest 済みの範囲を毎回明示する。
- workflow は manifest を `artifact-attestation-<sha>`、**その manifest が
  記述する byte そのもの**を `cf-build-output-<sha>` として、どちらも
  90 日保持する（`.github/workflows/ci.yml`）。byte の upload step は
  Issue #816 まで `dist-cloudflare/` を指していたが、その directory を
  作る build は存在せず、upload は**空の artifact として成功**していた。
  つまり公開 manifest は手元に byte の無い文書だった。現在は
  `artifact:attestation:check` が hash したのと同じ
  `.cloudflare/output/v0` を upload し、`if-no-files-found: error` に
  よって将来 path がずれた場合は赤になる。0.8.0 の byte はこの修正の
  前の run で保持されていないため、v0.8.0 の byte 照合は取得不能で
  あり「未実行」のままである
  （`docs/verification/supply-chain/attestation-byte-comparison-2026-11-02.md`）。
  owner 決定（2026-11-02、§8-5 / Issue #816 コメント
  [#816](https://github.com/rebuildup/my-web-2026/issues/816#issuecomment-6567573215)
  — agent 転記記録）を受けて byte の upload は **main /
  release-* だけでなく全ての push run** で走る。理由は 1 つで、byte 照合が
  必須 gate になったため、**review 対象の commit の run** にも byte が
  存在しなければならない。pull_request run は merge commit を build する
  ので evidence にはせず、upload しない。
- 取得した byte と公開 manifest の照合は §4 の 2 コマンドで行う。
  `gh run download` は status のみを出力し、credential を表示しない。
- **byte 照合は release 必須 gate である**（owner 決定 2026-11-02、
  §8-5）。実行していない / FAIL / 根拠 artifact 不在は release を
  停止する。手順・担当・記録先は `docs/release.md` step 9.1。
- release では GitHub Release への添付を release owner の判断で行う。
  添付の前に `docs/release.md` step 9 / §8 の手順どおり
  `--release-tag="v<version>"` で manifest を tag と照合する。照合に
  使う manifest は **tag が指す commit 自身の run が生成したもの**
  （通常 merge なら merge commit の `main` push run の
  `artifact-attestation-<merge-sha>`）であり、release ブランチの
  freeze run が残した候補 manifest ではない。候補 manifest の
  `source.commit` は release head なので、merge commit を指す tag
  とは `RELEASE_TAG_COMMIT_MISMATCH` で一致せず、それが契約の
  正しい振る舞いである（`docs/release.md` §9.1 の phase A / phase B）。
  CI (`ci.yml`) は tag push を trigger しないので、この照合は
  release owner が tag を fetch した checkout で実行する。tag push を
  CI trigger にして gate を自動化するか（含意する runner 時間の
  増分）は owner 決定（2026-10-19）で **自動化しない**。照合は
  release owner が §8-3 の human gate 下で実行するコマンドであり、
  未実行を PASS 扱いしない（release 報告に「未実行」と書く）。
  `AGENTS.md §6` の release PR merge human gate は変更しない。
- CI の pull_request run は `actions/checkout` の merge commit を
  build するため、manifest の `source.commit` もその merge commit に
  なる。release branch では `workflow_dispatch`（freeze）が release
  commit そのものを attest し、`release-*` push は Issue #937 以降
  manifest を生成しない。`main` push は merge commit を attest する
  ので、tag 対象 commit の manifest はそこから得る。
- secret SoT（Infisical）・Cloudflare Workers Builds の deploy 権限・
  release 承認のいずれも変更しない。

## 8. 既知の制約と owner 決定

> **この節の書き方**: 各項目の「owner 決定」は **owner が公開したコメントの
> URL を引用した、agent による転記記録**である。owner がこの文書を書いた
> わけではない。原文はリンク先にあるコメントが正であり、引用 URL が消えた
> 時点でこの節は信頼を失う。

owner 決定（2026-10-19、Issue #476 コメント
[#476](https://github.com/rebuildup/my-web-2026/issues/476#issuecomment-6262116147) /
PR #615 コメント
[#615](https://github.com/rebuildup/my-web-2026/pull/615#issuecomment-6262115790)）で、
attestation の対象範囲を **GitHub Actions の production-mode Build Output**
に限定した。決定の要点は (a) 「実 artifact」の語を CI Build Output に
限定し、Cloudflare deploy 済み byte の照合を本 Issue の外とする、
(b) release-tag 照合は CI の必須 gate にせず release owner が human gate
下で実行する（未実行は PASS 扱いしない）、(c) 署名 authority を導入せず
`unsigned` を維持する、の 3 点である。この決定により、下列 1 / 3 は
「未決」ではなく「決定済み」であり、決定記録としてここに残す。

1. **署名は無い（owner 決定 2026-10-19）。** signing key /
   attestation service は導入しない。manifest は `unsigned` を明示し、
   署名を名乗る文書は `SIGNATURE_UNSUPPORTED` で FAIL する。署名の
   真正性を必要とする導入は、別の Issue として owner が判断する。
2. **deploy id の取得は呼び出し側の責任。** Workers Builds の deploy
   id は deploy 後にしか確定しない。`--deploy-id` で渡された値は
   status record であり、Cloudflare API で照合しない。`WORKERS_CI_BUILD_UUID`
   が環境にある場合は build UUID として記録する。
3. **Cloudflare が実際に deploy した byte は照合しない（owner 決定
   2026-10-19、範囲を CI Build Output に限定）。**
   CI 生成が対象とするのは GitHub Actions の Build Output であり、それが
   本 Issue で「実 artifact」と称するものである。release tag との照合
   （tag の commit と tag 名が宣言する version が manifest の
   `source.commit` / `project.version` と一致すること）は `--release-tag`
   として実装済みで fail-closed である。Cloudflare Workers Builds が
   build / deploy した artifact の digest 自体を照合する経路は無く、
   owner 決定 (a) によりその実装（build/deploy phase での manifest
   生成、または deployed artifact の hash）は本 Issue の範囲外とする。
   残るリスクは明示しておく: Cloudflare の production build が GitHub
   Actions の build と異なる場合（toolchain / cache / build input の
   drift）、CI gate は PASS のまま deploy 済み byte は未 attestation で
   残る。agent 側が閉じられる範囲として、この制約は manifest の
   `coverage` field として公開 document 自身に埋め込み、検証側で
   fail closed に検査している（真正性の裏付けであって、欠けた確認の
   代用ではない）。deploy 済み byte の attestation が必要になった
   時点で、別 Issue として deploy 経路の変更を owner が判断する。
4. **GitHub Release への添付は自動化しない。** release PR merge / tag /
   Release publish と同じ human gate の下に置く。
5. **byte 照合は release 必須条件である（owner 決定 2026-11-02）。**
   出典: Issue #816 の owner コメント
   [#816](https://github.com/rebuildup/my-web-2026/issues/816#issuecomment-6567573215)
   （2026-11-02）。**転記であり、原文はリンク先。** 決定の要点は (a) A/B/C
   のうち **B を採用**し、同一ビルドの manifest と artifact の **byte 照合
   PASS を release 完了前の必須 human/CI gate** とすること、(b) **未実行 /
   FAIL / 根拠 artifact 不在は release 停止**（少なくとも出荷完了と記録
   しない）こと、(c) まず**安全なテスト入力**で upload / download / verify
   の一連を実行し、実 release の tag が無い段階で tag での PASS を記録
   しないこと、(d) 署名や Cloudflare deploy 済み byte の attestation へ
   自動的に範囲を拡張しないこと（§8-3 の範囲は変えない）、(e) **v0.8.0 は
   未検証のまま**残すこと。
   - 実装: `docs/release.md` step 9.1（担当・タイミング・コマンド・記録先）、
     `scripts/check-build/output-artifact.mjs`（取得した byte の照合と
     secret 形状検査）、`.github/workflows/ci.yml`（push run ごとの byte
     保持）。
   - **この gate は release PR merge / tag / Release publish の human gate
     を弱めない**（AGENTS.md §6）。gate が増えるだけで、release の実行主体
     は変わらない。
