# v24 — 全体構図 案比較（Issue #1393、第1ラウンド）

公開 README が実際に使う分割画像4面（identity / vitals / top-languages /
activity-map）を、**ページ全体として積み上げた状態**で比較するための
モックアップ群。desktop 800px・light テーマ・実データ（2026-11-30
prod snapshot）で制作。stack / showcase は凍結対象のため含めない。

これは**構図案の実物比較**であり、実装確定物ではない。採用方向が
決まった後、dark/mobile 全 variant・img 埋め込み動画・途中状態を
含めて再検証する。

## 比較対象

| dir | 案 | 全高(4面計) | 概要 |
|---|---|---|---|
| `baseline/` | 現行 v0.19.0 | 1,004px | 実 prod SVG をそのまま積層 |
| `a/` | **ATELIER** | 1,156px | 計器オブジェクト指向 |
| `b/` | **KIKU** | 1,082px | 編集ポスター・大タイポ |
| `c/` | **LEDGER GRID** | 1,150px | カードモジュール群 |

生成器は各 dir の `gen.py`（Python 文字列テンプレート）。SVG は
ブラウザ非依存の静的モックで、アニメーションは CSS キーフレームの
最小記述のみ（実装時は §27 motion 契約に載せ替える）。

## 案A ATELIER — 「銘板 + 計器」

**考え方**: 各 surface を「意味を持つ物」にする。identity は名前の
銘板と Discord の now-playing プレート、vitals は 2 つの大数字 +
rank ring + 計器セル、activity-map は commits 比例バー。

- 情報階層: GitHub 名義が左 2/3 の主役、Discord は右のプレートに
  従属（#1349 の主従関係を継承しつつ「モジュール」ではなく
  「物」として扱う）
- モチーフ: avatar の ring draw-on（grs rank-ring と同じ
  stroke-dashoffset 技法）、status dot の pulse、rank の arc
- 色面: panel fill は Discord プレート 1 箇所のみ。色はデータ
  （言語色・イベント色）と status に限定
- グリッド: 12col contract を継承、プレートは col 7-12
- 余白: プレート内は窮屈気味（情報密度優先）
- モーション案: 左列（avatar ring → name → meta）の組み上がり後、
  右プレートが右から settle。vitals は ring draw-on → 数字 pop。
  activity はバーが左から grow → ledger が fade。**各 surface 内で
  因果順序を持つが、surface 間の同期は設計しない**（独立配信の
  開始時刻差を許容）

## 案B KIKU — 「編集ポスター」

**考え方**: 装飾を削ぎ、タイポグラフィと余白で構図を作る。
数値を最大の視覚要素にし、chrome（panel・card・chip）を排除。

- 情報階層: identity は 44px の名前が全面、Discord は右上の
  caption 群に demote（「今」を1行で済ませる）
- モチーフ: なし — 文字と hairline のみ。最も「テキスト主体」だが
  **サイズ・ウェイト・余白の階層で豊かさを作る**方向
- 色面: なし（データ色のみ）
- グリッド: 左右非対称の editorial grid（左 hero / 右 meta）
- 余白: 最大。identity 132px（現行152より縮小）、vitals は
  streak 84px の巨大数字 + 右に ledger
- モーション案: テキストの rise/fade が主体。巨大数字の
  scale-in（0.9→1 + opacity）が hero beat。最も静的に近い

## 案C LEDGER GRID — 「カード群」

**考え方**: 一貫したカードモジュール（panel + hairline + radius10
+ icon chip）を全 surface に敷く。情報階層を「カードの有無」では
なく「カード内のタイポ階層」で作る。

- 情報階層: identity は profile card / now card の2枚、
  vitals は 3×2 の stat card、activity-map は3枚の module card
- モチーフ: icon chip（22px rounded square + color dot）
- 色面: panel fill を全面に使用 — v0.19.0 で廃止した boxed
  band の回帰に見えるリスクがあるが、hairline + radius + 内部
  余白で「浮いたカード」として設計
- グリッド: card 間 gap 12、内部 padding 統一
- 余白: card 間は狭く、内部は広い — 密度は高いが整理される
- モーション案: card が unit として rise（translateY+opacity）、
  内部要素は card の後に stagger。vitals の数値は card 内で
  pop。**情報単位=card** として組み上がる

## 既知のモック限界（実装前に要解消）

- avatar は placeholder URL（実装時は既存 avatarTile 経路を使う）
- 「personal best」等の未検証数値は排除済みだが、rank ring の
  percent→arc 変換・活動 pulse の疑似データは実データ契約に
  合わせて再計算が必要
- dark テーマ・mobile 400px re-grid は未制作 — 案選定後に展開
- モーションは記述のみで未実装・未撮影
- top-langs 案A/B/C で凡例の情報量が異なる（A=bar右、B=3カラム、
  C=bar右+名前%）— 情報保持の観点で要比較
