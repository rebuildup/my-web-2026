# portfolio D1 修復（条件付き・#1008）

`scripts/repair/portfolio-d1.mjs` は、portfolio の D1 ストレージ契約
（#78 受入契約）に対する**条件付き修復ツール**である。

## 前提: 修復が必要かどうか

2026-11 時点の監査（#1008）では、本番 D1 の public+published 60 行の
ギャップは **Notion 側の authoring 欠落**であり、ストレージ破損ではないと
結論づけられた:

- `role` 空は #813 で合法な状態
- media / links の空は CMS merge（ADR-0018/0019）が補えない content 欠落
- `scripts/verify/portfolio.mjs` は STORAGE 契約と PUBLIC 契約を分離して報告する

**現時点で本番修復は不要。** このスクリプトは、将来の
`verify-portfolio --target=production` が STORAGE 契約違反を報告し、
かつ決定的な修正が存在する場合のための contingency である。

## 対象となる違反（安全な修正があるものだけ）

| 違反 | 内容 | 修正 |
|---|---|---|
| `facet-derived-role` | facet 由来ラベルが `role` に混入 | `role = ''`（「role 未記録」の正規 encoding） |
| `facets-not-json` / `facets-unknown-values` | facets が JSON 配列でない/未知値 | 有効部分集合へ書き換え（捏造しない） |
| `duplicate-cover-media` | `is_cover=1` が複数 | `display_order` 最小を残し他を 0 |

以下は **manualFindings** として報告のみ（SQL を生成しない）:
空 title/summary、壊れた link、不正 media key、slug grammar、
および**合法な空状態**（role/media/links の空）。

## 手順

### 1. 検出（dry-run、読み取りのみ）

```sh
node scripts/verify/portfolio.mjs --target=production   # まず契約違反を確認
node scripts/repair/portfolio-d1.mjs --target=production
```

出力: `repair-report.json` / `repair-report.md`（`--out-dir`、既定 `.tmp/portfolio-d1-repair/`）。
違反 0 件なら終了コード 0 で何もする必要はない。

### 2. diff レビュー

レポートの per-row diff を確認する。`manualFindings` が残る場合は
owner 判断が必要（このスクリプトでは直せない）。

### 3. スナップショット + apply（要 operator 権限と明示承認）

本番 D1 への書き込みは **operator credential（`CLOUDFLARE_D1_API_TOKEN`）
と owner の明示承認が必須**。`--apply` は `--execute` なしでは動かない:

```sh
node scripts/repair/portfolio-d1.mjs --target=production --apply --execute
```

- 実行前に触れる全行のスナップショットを JSON で保存
- forward batch を `scripts/d1/driver.mjs#executeBatch`（他の mutation と同じ
  production write ゲート）経由で実行
- 実行後に検出を再実行して post-check

### 4. rollback

```sh
node scripts/repair/portfolio-d1.mjs --rollback=<snapshot.json>          # dry-run
node scripts/repair/portfolio-d1.mjs --rollback=<snapshot.json> --execute
```

補償 UPDATE（スナップショット時点の値へ戻す）を生成・実行する。
DELETE は一切生成しない。

### 5. 事後検証

```sh
node scripts/verify/portfolio.mjs --target=production
```

で STORAGE / PUBLIC 両契約を再確認する。

## カバー・キュレーション修復 (Issue #1610) — 対象限定・fail-closed

`planCoverCurationRepairs` は、確定済み Notion snapshot
(`src/portfolio/notion/snapshot.json`, ADR-0018) の cover 判断を D1 の
`portfolio_media` 行へ揃える。Issue #1610 再監査 (2026-12-23) を受け、
**対象限定と fail-closed が機械的に強制されている**:

- **対象明示マニフェスト**: レポート (JSON `coverCuration.targets` /
  Markdown「Cover curation target manifest」) に、snapshot の全 record
  について `slug` / `status` (`apply` / `in-sync` / `no-change`) /
  `reason` / **現 cover (D1)** / **期待 cover (snapshot)** / 対象行
  (pinned rows) を 1 行ずつ列挙する。計画が触れない対象も黙ってスキップ
  しない。
- **無変更カテゴリ (no-change, ZERO statements)**: `cms-only` /
  `no-curated-media` / `no-curated-cover` (旧 cover 解除には明示決定が
  必要 — snapshot が isCover を立てない限り解除しない) /
  `snapshot-multi-cover` / `cover-row-missing` (本ツールは INSERT
  しない) / `duplicate-r2-key` / `current-drift`。
- **機械的検証**: `verifyCoverCurationPlan` が全 statement の
  `WHERE id` を解決し、`apply` 対象の pinned 行 id 以外に触れる文が
  あれば artifact 書き出し前に例外で停止する (dry-run も apply も同 gate)。
- **apply は pinned manifest 必須**: `--apply --execute` は
  `--manifest=<dry-runが生成した target-manifest-*.json>` なしでは動かない。
  manifest は dry-run 時点の現 D1 状態 (現 cover / 対象行の
  id・r2_key・is_cover・display_order) を固定する。apply 時に Live D1 が
  pin と食い違う対象は `current-drift` として **ゼロ変更で拒否** され、
  stderr に食い違いが報告される。post-check も同一 manifest 条件で再検出する。

### 正規 ingest との切り分け

- 本ツールは行を **生成しない** (`cover-row-missing` は no-change)。
  行の新規投入・コンテンツの取り込みは正規 ingest 経路
  (`scripts/publish/portfolio-production.mjs` の prepare/publish、
  ローカルは `scripts/seed/path-a.mjs`、Notion → snapshot は
  `scripts/sync/portfolio-notion.mjs`) が**先行して**行う。
- 依存方向は一方向かつ疎: 修復ツールは `scripts/d1/driver.mjs` のみに
  依存し、ingest/publish/sync/migrate を import しない。逆に ingest 経路
  が修復ツールに依存することもない
  (`scripts/repair/portfolio-d1.boundaries.test.mjs` が import 文を
  機械的に検査する)。したがって **修復前に正規 ingest を完了させる**
  ことが runbook 上の前提であり、修復ツールは ingest の代わりにも
  代替にもならない。
- カバー帰属が不確定なデータは書き込まない — 該当 slug は no-change
  カテゴリに退避し、owner が正本データに基づいて別途確定する。

### 手順 (cover curation)

```sh
# 1. dry-run — 対象明示マニフェストを確認する
node scripts/repair/portfolio-d1.mjs --target=local
#    .tmp/portfolio-d1-repair/target-manifest-<stamp>.json が pin になる

# 2. (確定後) apply — reviewed manifest を必ず渡す
node scripts/repair/portfolio-d1.mjs --target=production \
  --apply --execute --manifest=.tmp/portfolio-d1-repair/target-manifest-<stamp>.json
```

## ローカル検証（credential 不要）

```sh
node scripts/repair/portfolio-d1.mjs --target=local
node --test scripts/repair/portfolio-d1.test.mjs
node --test scripts/repair/portfolio-d1.targets.test.mjs
node --test scripts/repair/portfolio-d1.boundaries.test.mjs
```

テストは fixture 行で違反検出・diff 生成・rollback SQL を検証する
（合法な空状態が違反にならないことを含む）。`portfolio-d1.targets.test.mjs`
は対象明示マニフェスト・非対象行不変（ハッシュ比較）・非対象 slug の
cover 不変・WHERE 句の静的対象検証・drift/duplicate/missing/multi の
ゼロ変更を検証する。
