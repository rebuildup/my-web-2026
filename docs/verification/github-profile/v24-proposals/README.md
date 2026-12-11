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

## ラウンド2: 案H HYBRID（2026-11-30）

ラウンド1のユーザー評価（Bのタイポ階層 × Aの計器造形は有望、ただし
縦占有増・視覚破綻で不採用）を受け、**コンパクトさを硬い条件**に
据えた混成案を制作。§29.5 の受入条件に対応。

### 設計

- **identity (140px / 現行152)**: avatar seal + 28px 名義 + tagline +
  GitHub stamp の左列。右列は Discord を「プレート」ではなく
  **status accent bar + dot + now-playing 行**として平坦に配置。
  箱を使わず縦の気配だけで補助モジュールを示す
- **vitals (192px / 現行196)**: CURRENT STREAK / CONTRIBUTIONS の
  54px 大数字ペア（streak は flame glyph、contributions は accent
  色）+ 右上に rank percentile の arc ring（grs draw-on 技法）。
  下段は hairline + 4 計器セル（dot + 数値 + label）+ footnote
- **top-langs (168px / 現行148)**: 3 scope を**小 multiples の
  3 カラム**に再構成 — 各列に scope caption + 薄い組成バー +
  ranked list（dot + name + pct）。横長バー+右凡例の情報密度を
  タイポ階層へ置き換え
- **activity-map (355px / 現行460)**: REPO OUTPUT を pitch 23px の
  コンパクト ledger + commits 比例バー（計器性は維持）に圧縮。
  72h pulse と RECENT EVENTS は左右二段を維持しつつ全体を
  105px 短縮

### 計測

| surface | 現行 | H | 差 |
|---|---|---|---|
| identity | 152 | 140 | −12 |
| vitals | 196 | 192 | −4 |
| top-langs | 148 | 168 | +20 |
| activity-map | 460 | 355 | −105 |
| **計** | **1,004** | **855** | **−149 (−15%)** |

### ラウンド1からの修正点

- A/B/C の縦増加を解消: panel/box を排し、計器要素（bar・ring・
  dot・arc）は細い形状として残す
- top-langs の凡例溢れを 3 カラム small-multiples で解消
- vitals の数値・リング・footnote の衝突を座標修正で解消
  （自前のテキスト重なり監査 + SVG 座標検査）

### 残課題

- avatar は placeholder、活動 pulse は疑似データ（実装時に実
  データ契約へ合わせる）
- mobile 400px re-grid・motion の実装・動画証跡は未実施
- langs は現行比 +20px — 行 pitch をさらに詰める余地あり

### ラウンド2追補: 案H mobile (400px)

`h/mobile/` + `h/dark/mobile/`。desktop 構図のモチーフを維持したまま
6col/16px 余白へ再グリッド。計測: identity 114 / vitals 196 /
top-langs 226 / activity-map 417 = **1,001px**（現行 mobile 約
1,176px 比 −15%）。identity は Discord presence を tagline 行へ
同期時刻を集約し presence 行を全幅化。vitals は 2列ヒーロー数値 +
2×2 計器グリッド、top-langs は ALL REPOS 全幅 + OWNED/PARTICIPATED
の 2col ミニパネル、activity-map は ledger 単列 + pulse/events 縦積み。

**幾何監査**: `getBBox` 実測で text overflow / text-text overlap を
全 surface・両 theme で検査 — H desktop/mobile 共に clean。
ラウンド1案（A/B/C）にはこの監査で実際の重なりを検出
（A vitals の label×value、B activity-map の overflow、C top-langs の
凡例衝突など）— ユーザー指摘の「視覚破綻」の定量的裏付け。

### ラウンド2追補2: 案H モーション一体設計（`h/motion/`）

静的構図と一体の登場演出を SVG `<style>` keyframes で実装
（`@keyframes` + class + `animation-delay`、fill `both`、
`prefers-reduced-motion` で kill 宣言）。独立 `<img>` 配信の
開始時刻差を許容するため、各情報単位が自身の delay で完結する
構成（surface 間の同期は前提にしない）。

| surface | 演出の意味付け |
|---|---|
| identity | avatar seal pop → 名義/タグライン rise → Discord は accent bar の描画→dot pop→状態行の順で「プレゼンスが組み上がる」 |
| vitals | ラベル fade → streak/contributions の大数字 rise（flame pop 先行）→ **rank arc の dashoffset draw-on**（grs 技法、到達度を物語る）→ 4 計器セル stagger → footnote |
| top-langs | scope caption → **composition bar が scaleX で左から成長**（mix が組み上がる）→ ranked rows が対応 segment の後に stagger |
| activity-map | ledger 各行の commits bar が値に比例して伸長 → 72h pulse の 48 bars が baseline から stagger 成長 → RECENT EVENTS が因果順に rise |

**実測検証**: Playwright で `<img>` 埋め込み・file:// 実 SVG を
50/150/300/500/750/1050/1400/1800ms に撮影。全 surface で
entrance 中に有意な画素変化（8.9k〜45.8k px）、1400→1800ms は
**0 diff**（一度のみ再生で完結）。時系列コンタクトシート:
`h/motion-*.png`。幾何監査（getBBox）clean。
