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
と owner の明示承認が必須**。`--apply` は `--execute` なしでは動かない。

```sh
node scripts/repair/portfolio-d1.mjs --general --target=production --apply --execute
```

- 記録するのは対象列の旧値と新値、所有作品・公開状態・対象作品に属する
  画像の集合、DB の識別情報、CMS 版の照合値。実行前は `pending-*.json`。
- 書き込みは既存の `scripts/d1/driver.mjs` の一括呼び出しに限定。
  同じバッチ内で事前条件、各 UPDATE と直後の変更行数、適用後の
  期待状態を SQL で検査する。単に 0 行の UPDATE ではロールバック
  されないため、条件不成立を SQLite のエラーにする。
- 返却結果の数・順序・成否と変更行数を照合した後、3 表
  `portfolio_project`、`portfolio_media`、`portfolio_link` の
  全列を独立に読み直し、予定したセル以外の差がない場合にのみ
  `snapshot-*.json` を発行する。ほかの D1 テーブルと R2 本体の
  バイト列はこの比較の範囲外。
- 切断・結果の欠落・再読失敗は成否不明。再実行や復元の前に
  3 表と pending の対象を照合する。pending は復元には使えない。
  実行前の状態が残っている保証はない。

### 4. rollback

```sh
node scripts/repair/portfolio-d1.mjs --rollback=<snapshot.json>          # dry-run
node scripts/repair/portfolio-d1.mjs --rollback=<snapshot.json> --execute
```

実行時と同じ `--target` を明示する。既定は local。
本番は復元についても別途明示承認が必要。
確認済みの適用記録だけを受け付け、同じ DB、ローカルの場合は同じ
保存先、同じ CMS 版と適用後の値・所有元・画像集合を照合する。
対象列だけを逆順で戻し、適用後に編集された別の列を維持する。
行全体を書き戻す旧形式は拒否。照合値は取り違え検出用であり、
改変された記録の真正性を保証しない。信頼できる記録だけを使う。

### 5. 事後検証

```sh
node scripts/verify/portfolio.mjs --target=production
```

で STORAGE / PUBLIC 両契約を再確認する。

## カバー・キュレーション修復 (Issue #1610) — 対象限定・fail-closed

`planCoverCurationRepairs` は、確定済み Notion snapshot
(`src/portfolio/notion/snapshot.json`, ADR-0018) の cover 判断を D1 の
`portfolio_media` 行へ揃える。Issue #1610 再監査 (2026-12-23) と第二の
独立コード監査 (2026-12-23, comment 7988653860) を受け、**対象限定と
fail-closed が機械的に強制されている**:

- **モード分離 (第二監査 指摘1)**: 一般修復
  (`facet-derived-role` / `facets-*` / `duplicate-cover-media`) と
  cover-curation は**排他的なモード**。既定は targeted
  (cover-curation のみ) で、一般修復は `--general` を明示した場合のみ
  計画され、その逆に cover-curation は計画されない。targeted
  モードでは一般修復は `outOfScopeFindings` として報告のみ (SQL なし)。
  targeted の適用計画に一般修復が混入した場合は
  `assertTargetedPlan` が fail closed する。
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
- **manifest schema v2 必須 (第二監査 指摘2)**: `--apply --execute` は
  `--manifest=<dry-runが生成した target-manifest-*.json>` (schema v2)
  なしでは動かない。manifest は `environment` (対象と一致必須) /
  `sourceSnapshot.digest` (確定 snapshot ファイルの sha256 —
  dry-run 後に snapshot が変わっていたら拒否) / apply 対象ごとの
  `expectedStatements` (slug + 行 + 列 + 旧値 + 新値を含む**文の完全集合**)
  / それら全体の `planDigest` を必須とする。不明・欠落・改変・不整合は
  すべて `validateTargetManifest` が fail closed する。
  `no-change` / `in-sync` と記録された pin を apply に転用すること、
  snapshot の期待値が変わった後に同一 pin から書き込むことは拒否される
  (planner と `verifyPlanAgainstManifest` の二段構え)。
- **slug 毎の行集合検証 + 旧値条件付き実行 (第二監査 指摘3)**:
  `verifyCoverCurationPlan` は全 statement を厳密パースし、
  **その slug の** apply 対象 pinned 行以外に触れる文、許容外の
  table / column への書き込み、id 以外のスコープしか持たない文を
  artifact 書き出し前に拒否する (旧実装の「全体集合照合」は
  別 slug の apply 行への書き込みを通してしまった)。実行時には対象外の画像を含む所有行の集合も再照合する。
  UPDATE 直後の `changes() = 1` を含め、条件が成立しなければ
  `CASE` の失敗側で `abs(-9223372036854775808)` を評価する。
  [SQLite の整数オーバーフロー](https://www.sqlite.org/lang_corefunc.html#abs)
  で文が失敗し、[D1 の同一バッチ](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch)
  内の更新が破棄される。記録用 SELECT は変更 0 行、
  UPDATE は各 1 行。実行後の件数検証は通信結果の検査に限る。
- **独立 post-check (第二監査 指摘4)**: 適用の成否判定は
  `verifyApplyOutcome` — 書き込み前後の上記 3 表の全列 を比較し、観測された
  差分が計画した変更と**完全一致**すること (対象行の新値成立 +
  非対象行・非対象列の不変) と、apply 対象 slug ごとに期待 cover が
  読めることを**独立に**確認する。旧実装の「同一 pin で再検出」
  post-check は、更新済み行が current-drift で除外され repairs=0 を
  clean と誤判定するため廃止した。

### 正規 ingest との切り分け

- 本ツールは行を **生成しない** (`cover-row-missing` は no-change)。
  行の新規投入・コンテンツの取り込みは正規 ingest 経路
  (`scripts/publish/portfolio-production.mjs` の prepare/publish、
  ローカルは `scripts/seed/portfolio.mjs`、Notion → snapshot は
  `scripts/sync/portfolio-notion.mjs`) が**先行して**行う。
- 依存方向は一方向かつ疎: DB 操作は `scripts/d1/driver.mjs` に限定し、ingest/publish/sync/migrate を import しない。逆に ingest 経路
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
node --test scripts/repair/
```

テストは fixture 行で違反検出・diff 生成・復元の条件を検証する
（合法な空状態が違反にならないことを含む）。`portfolio-d1.targets.test.mjs`
は対象明示マニフェスト・非対象行不変（ハッシュ比較）・非対象 slug の
cover 不変・WHERE 句の静的対象検証・drift/duplicate/missing/multi の
ゼロ変更を検証する。`portfolio-d1.hardening.test.mjs`
(2026-12-23 第二監査) は、モード分離の混入拒否 / manifest v2 の
全欠落・改変ケース / no-change pin の apply 転用拒否 / snapshot
期待値変更後の同一 pin 拒否 / 別 slug・別列の statement 拒否 /
変更行数 0 の検出 / 半適用・意図外変更を
「clean」と判定しない独立 post-check を、正負両 fixture で検証する。

`node --test scripts/repair/portfolio-d1.atomic.test.mjs` は
実際の 0007 マイグレーションを空のメモリ内 SQLite に読み込み、
2 作品の適用・復元、予約後の各種競合、途中の UPDATE が 0 行になる
場合を実行する。例外発生後の 3 表を競合直後と比較する。
`cf d1 raw --local` でも隔離した保存先で同じ順の文を 1 バッチとして試す。
本番のドライランと本番適用はこの検証には含まない。
