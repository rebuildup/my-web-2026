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

## 全頁レビュー第2波（v5〜v10: section-stack 同一性の摘出と解消）

first-viewport 合格後、fullPage 横断比較で「セクション積層＋案別 chrome」の
残存を摘出。ページ骨格（section 順序・構図・面の扱い）を案別に再構成した。

| ルート | v5 判定 | 対応 | 最終判定 |
| --- | --- | --- | --- |
| /about | PARTIALLY | A/B/C で section render 順・eyebrow 採番を変更（A=canonical、B=identity→experience→career→skills→interests→current→future、C=identity→current→future→experience→career→skills→interests） | STRUCTURALLY-DISTINCT |
| /portfolio | PARTIALLY | A は FEATURED↔LEDGER station 順を入替、B/C は既存の別構成を維持 | STRUCTURALLY-DISTINCT |
| /stack | PARTIALLY→SAME | `orderSections` で B=INTERACTIVE 優先順、C=別順序へ。`StackAtlas` は案別文法化済み | STRUCTURALLY-DISTINCT |
| /links | PARTIALLY | B=register bands 積層、C=directory board 行、A=catalog spread を維持し group 順も案別化 | STRUCTURALLY-DISTINCT |
| /now | PARTIALLY | B=OBSERVED↔NAMED station 順入替、C=focus vitrine を Archive room 内へ移動＋room 順再構成 | STRUCTURALLY-DISTINCT |
| /design-system | PARTIALLY（v7/v8/v9 と3回摘出） | ① section 順を案別化（B=Image/Status/Interactive/TableCode/CJK 先行、C=Typography/CJK/Spacing 先行の type gallery）② 各 section を案別 Mount で額装（A=specimen plate / B=register sheet / C=vitrine case）③ PART/GATE/WING の途切れ帯を案別挿入 ④ hero の field-tone 証拠を案別器具化（A=printer's color bar `FieldStrip`、B=ledger `FieldRegister`、C=field `FieldCorridor`） | STRUCTURALLY-DISTINCT（v10） |
| /projects/dotfiles | PARTIALLY | B/C で ProvenanceSection を BoundarySection より前へ移動 | STRUCTURALLY-DISTINCT |
| /keyboard | PARTIALLY | B=provenance→layers→mechanism→hidutil、C=mechanism→layers→hidutil→provenance の別順序＋eyebrow 採番 | STRUCTURALLY-DISTINCT |
| /commission | PARTIALLY | B=APPENDIX 先行（SHT.01/02/03 採番）、C=Bench(PROCESS)→Annex(REFERENCE)→Counters(SERVICES) の venue 導線順 | STRUCTURALLY-DISTINCT（v7） |
| /tools | PARTIALLY | B=全幅 ledger rows、C=salon hang rail（available）+ didactic placard rows（planned）で A の2列 grid と構造分離 | STRUCTURALLY-DISTINCT（v7） |

設計判断の記録: `/design-system` はトークン値そのものが「証拠」であるため
fixture 内部（swatch・type ramp・table）は3案で共有を維持し、差分は
section の額装・順序・hero 証拠器具・part/wing の pacing で表現した。
これは「同一コンテンツの別設計」として受入可能な解釈であり、fixture の
内部まで案別化すると token の正本性（colors.md mirror 契約）を損なう。

`/tools/<slug>` は Issue #911 の chrome-less iframe 契約により3案同一が正しい。

## 全頁レビュー最終統合（全15ルート・fullPage・1440px）

全ルートを fullPage スクリーンショットで再撮影し、同一レビュアー条件で
通し評価。前回 PARTIALLY だった3面を追加修正した。

| ルート | 前回 | 対応 | 最終判定 |
| --- | --- | --- | --- |
| /portfolio/my-web-2026 | PARTIALLY（A≈B 同一スタック） | B=case log を一枚の field notebook に統合し RESULTS-FIRST（evidence→implementation→…→motivation）の別順序へ。A=dossier 各節を specimen plate 額装 | STRUCTURALLY-DISTINCT |
| /commission | PARTIALLY（A≈B 同一カード/番号リスト） | B=services を register bands（GRP-nn + 罫行）へ、process を6駅トランセクト（強下罫+駅列）へ再構成 | STRUCTURALLY-DISTINCT |
| /keyboard | PARTIALLY（A≈B≈C が層/機構の鏡像順） | A=provenance→layers→mechanism→hidutil（出典先行の文書順）、B=provenance→hidutil→mechanism→layers（環境→理論→計器を最後に置く監査順・観測器を結びとする）、C=mechanism→layers→hidutil→provenance — 4要素の互いに異なる順列 | STRUCTURALLY-DISTINCT |

### 最終行列（fullPage・全15ルート）

| ルート | 判定 |
| --- | --- |
| / | STRUCTURALLY-DISTINCT |
| /portfolio | STRUCTURALLY-DISTINCT |
| /portfolio/my-web-2026 | STRUCTURALLY-DISTINCT |
| /about | STRUCTURALLY-DISTINCT |
| /activity | STRUCTURALLY-DISTINCT |
| /contact | STRUCTURALLY-DISTINCT |
| /links | STRUCTURALLY-DISTINCT |
| /now | STRUCTURALLY-DISTINCT |
| /stack | STRUCTURALLY-DISTINCT |
| /commission | STRUCTURALLY-DISTINCT |
| /keyboard | STRUCTURALLY-DISTINCT |
| /tools | STRUCTURALLY-DISTINCT |
| /tools/color-palette | SAME-COMPOSITION（Issue #911 chrome-less iframe 契約により3案同一が正しい） |
| /design-system | STRUCTURALLY-DISTINCT |
| /projects/dotfiles | STRUCTURALLY-DISTINCT |

レビュアーが繰り返し指摘する残存リスクは「同一の原子コンポーネント
（キーボード図・スワッチ・タイポスケール・本文コピー）の再利用」で、
これは「機能・データ・ブランド資産を維持する」要件の裏返し。マクロな
ページ構造・読順・空間構成・時間的演出は3案で全て異なることを確認した。
