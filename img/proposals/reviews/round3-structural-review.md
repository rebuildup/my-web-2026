# 第3ラウンド構造レビュー記録（first-viewport × 3案）

正本 `f64f6091` の差し戻し（「既存構成への案別装飾の追加に留まる」）を受け、
全15ルートを案別の空間構成へ再制作した後の検証ラウンド。

- レビュアー: OpenRouter `nvidia/nemotron-3.5-super-vl:free`（`/tmp/vl-compare.mjs`、プロンプト `/tmp/v3-prompt.md`）
- 条件: 1440×900 first viewport、同一データ（production-readonly）
- head: A `1266-proposal-a` @ `15dff004` / B `1266-proposal-b` @ `2fec368d` / C `1266-proposal-c` @ `a7da39b0`
- スクリーンショット: `/tmp/v6-{a,b,c}-<route>.png`（v6b/v6c は再レビュー分）

## 結果一覧

| route | v6 初回 | 再レビュー | 最終判定 |
| --- | --- | --- | --- |
| / (home) | STRUCTURALLY-DISTINCT | — | STRUCTURALLY-DISTINCT |
| /portfolio | STRUCTURALLY-DISTINCT | — | STRUCTURALLY-DISTINCT |
| /portfolio/ae-devtools | STRUCTURALLY-DISTINCT | — | STRUCTURALLY-DISTINCT |
| /about | PARTIALLY-DISTINCT | v6b → STRUCTURALLY-DISTINCT | STRUCTURALLY-DISTINCT |
| /activity | STRUCTURALLY-DISTINCT | — | STRUCTURALLY-DISTINCT |
| /contact | STRUCTURALLY-DISTINCT | — | STRUCTURALLY-DISTINCT |
| /links | PARTIALLY-DISTINCT | v6b → STRUCTURALLY-DISTINCT | STRUCTURALLY-DISTINCT |
| /now | STRUCTURALLY-DISTINCT | — | STRUCTURALLY-DISTINCT |
| /stack | PARTIALLY-DISTINCT | v6c → STRUCTURALLY-DISTINCT | STRUCTURALLY-DISTINCT |
| /commission | STRUCTURALLY-DISTINCT | — | STRUCTURALLY-DISTINCT |
| /keyboard | STRUCTURALLY-DISTINCT | — | STRUCTURALLY-DISTINCT |
| /tools | STRUCTURALLY-DISTINCT | — | STRUCTURALLY-DISTINCT |
| /tools/color-palette | PARTIALLY-DISTINCT | — | PARTIALLY-DISTINCT（下記・仕様上の同一） |
| /design-system | PARTIALLY-DISTINCT | v6b → STRUCTURALLY-DISTINCT | STRUCTURALLY-DISTINCT |
| /projects/dotfiles | STRUCTURALLY-DISTINCT | — | STRUCTURALLY-DISTINCT |

## PARTIALLY-DISTINCT だった面と対応

- `/about` A≈B（名前カードの単一カラム構成が共通）→ A を「額装プレート」から
  「素の display タイポグラフィ + 周辺マージナリア + colophon フォリオ帯」の
  ポスター構成へ変更（B は FIELD RECORD の計器シートのまま）。
- `/design-system` A≈B（中央寄せ白カード + 同一ヒーローブロック）→ A を枠なしの
  オープンなタイトルスプレッドへ変更し、field tones を全幅バンド化（B は
  STANDARDS REGISTER の計器シートのまま）。
- `/links` A≈B（タイトル左・件数右の2カラム frontispiece が共通）→ B のヘッダを
  単一カラムのログエントリ（計器バンド + 件名行）へ再構成。
- `/stack` A≈C（タイトル/導入 左・atlas 右の分割が共通 + `StackAtlas` が3案
  バイト同一）→ C をヒーローの物体優先（vitrine 全幅 → 壁テキストは下段）へ
  反転し、`StackAtlas` 自体を案別文法化（A=標本インデックスの plate tag、
  B=測量 transect の station rail + 欄外 ledger、C=ROOM プラーク + 展示目録行）。
- `/tools/color-palette` → PARTIALLY-DISTINCT のまま。理由はデザインではなく
  仕様: `/tools/<slug>` の埋め込み状態は Issue #911 のオーナー決定により
  chrome を持たずビューポート全体を Tool iframe に委ねるため、3案で同一
  画像になるのが正しい状態（広告ユニットと同じ「機能面の忠実性」区分）。
  差分は `/tools` 一覧側のカード文法（額装/野帳行/展示ケース）で表現済み。

## 繰り返し指摘（全ルート共通・許容判断）

- 同意バナー・ナビ・ブランドパレット・本文コピーの同一性は「機能・データ・
  ブランド資産の維持」要件そのものであり、構造差分の評価対象外。案別の
  chrome 文法（PL-nn / SHT / ROOM・G.nn / plaque・vitrine）は全ページに適用済み。

## 全頁レビュー追補（差し戻し指名面: /activity /contact）

first-viewport では拾えない「全頁比較」の指摘に対応し、両ルートを
fullPage スクリーンショットで再評価（同レビュアー・同条件）。

- `/activity` fullPage: **STRUCTURALLY-DISTINCT**（A=年号スプレッドの
  単欄年鑑 / B=指標ダッシュボード+左端年軸索引 / C=年別カード格子）。
  品質指摘: A のカバー画像由来の黄色矩形・灰色 placeholder 余白、
  B の右端サムネイル、C のカード段差 — いずれもデータ素材由来で
  案間共通の制約。構造判定には影響なし。
- `/contact` fullPage 初回: PARTIALLY-DISTINCT — 中段の
  「現在利用可能な channel」+カード群が3案で同一の
  ラベル左/カード右分割。対応: A=ヘッダ帯+全幅 address plate
  （URL を display 化）、B=計器ヘッダ帯+横長 signal strip、
  C=wall label 帯+テナント directory board の横行プラーク。
  再レビュー: **STRUCTURALLY-DISTINCT**。
