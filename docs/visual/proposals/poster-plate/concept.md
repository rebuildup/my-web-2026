# Proposal A — POSTER PLATE（ポスター・プレート）

Issue #1266 / Goal 正本: `docs/visual/three-design-proposals-goal-2026.md`
（固定 commit `f64f6091e22204f2a394dd398415f13dadb6d62b`、PR #1400）
ブランチ: `1266-proposal-a`（起点: `1392` @ `601a4375` = `1266v3` @ `60f4018d` + #1373/#1379 設計研究 + #1380 修正 + #1386/#1391 poster-plate 実装 + #1392 wave-4 全ページ展開）

## 1. コンセプト

**サイト全体を「一枚の印刷ポスターの束」として編集する。**
訪問者（採用担当・技術者）に最初に伝えるのは「この人は作る人だ」という
事実であり、その証拠はポスター版面の中に「プレート」として額装される。

- 対象訪問者: 短時間で「何を作る人か・代表作・担当・根拠」を掴みたい
  採用担当者と、作品の作り込みを見たい技術者。
- 体験の主題: **印刷物としての確かさ**。paper ground、罫線、mono の
  目録行、レジストレーションマーク、版ズレを思わせる重なり。
- 視覚的比喩: 映画ポスター / スイス・ポスター / 作品集の表紙。
  各ページは「めくる一枚」であり、サイトは「冊子」。

## 2. 情報構造とページ間の関係

- 全ページが同一の文法を共有するが、**セクションごとに別の「場」**
  （hero の poster field → evidence の plate wall → dark の data room →
  facet 色の gate 帯 → closing の dark gallery）を持つ。
- 左端の **spine**（`H.00`/`S.00`… station ドット + mono ラベル）が
  ページの「現在地」を常に示し、ページをまたいで切れ目なく続く。
- 読み順は一方向（poster → evidence → context → closing CTA）。
  ページ間の連続性は spine・plate・ticker が担う。

## 3. 主要な造形語彙

- **Plate**: 作品はカードではなく額装された表紙。細罫 + mono キャプション
  （作品名 / facet / 年 / №）+ sky コーナーマーク。
- **№**: 全作品に通し番号。hero・一覧・detail・closing を貫く住所。
- **facet 色チップ**: design/develop/video/writing の分類は色面ではなく
  「色票チップ + mono ラベル」に節約し、地は中立に保つ。
- **crop plate**: プレートがセクション境界をまたいで前節から侵入
  （2–3deg 回転 + z 重なり）。「額が境界を越える」リテラルな crop。
- **spine station**: 左端 52px の hairline + station ドット。
- **ticker**: 作品スラッグの mono marquee（ledger の声）。
- **dark gallery room**: closing 系の節だけ charcoal に落とし込み、
  paper → signal → sea の緩急を作る。

## 4. 色彩・組版・グリッド

- ground: paper `#fcfcfd`（semantic tokens 既存）。dark は closing のみ。
- accent: brand sky `#0ea5e9`（sun / ring / orbit / CTA 対比）+
  facet 4 色はチップに限定。
- 書体: Zen Kaku Gothic New（見出し）+ Noto Sans JP（本文）+
  mono（JetBrains Mono 系フォールバック — 目録の声）。
- グリッド: 12 列基準のまま、poster 版面の非対称配置・crop・
  重なりで「統一グリッド上の意図的破り」を作る。絶対座標の羅列ではなく
  セクション単位の構図として設計。

## 5. 素材加工方針

- 実素材（covers / tool-previews / works webp / Melty sprites）を主役に。
- cover はそのまま貼らず、**plate として額装**（トリミング・回転・
  重なり・mono キャプション合成）。動画作品は「動きの記録」として
  フィルム・パーフォレーションの比喩を帯に使う。
- 生成装飾（grain / halftone / ring / reg mark）は PIL/SVG で制作した
  「版の痕跡」であり、意味を持つ（印刷物の比喩）。

## 6. キャラクター（Melty / SiteMark）の役割

- **SiteMark**: hero の主役。「このサイトは一つの作品」という
  識別を装飾ではなく版面の中心に置く。
- **Melty**: plate の脇の「見ている/振る/覗く」脇役。セクションごとに
  pose が引き継がれ（idle → look → wave → peek）、作品を指し示す
  「証人」。常時主役ではなく、視線誘導の副次要素。

## 7. 動きと入力の因果

- `SpatialStage` の rAF scroll bus 上で、poster register（marks/sun）・
  ledger reveal・plate の scrub を連続関数として駆動。途中停止・
  逆スクロール・再訪で同じ写像が再評価される。
- ticker は CSS marquee、reveal は transform-only rise。
- hover/focus は plate の lift・リンクの underline offset 等、
  「額から手を離す」程度の応答に留める。
- `prefers-reduced-motion` では全 scrub/reveal/marquee を止め、
  静止した完成版面がそのまま設計図になる。

## 8. モバイルへの再構成

- spine は左端を細く保ち、station ラベルは畳む。poster 版面は
  12col → 4col に再構成し、crop plate の回転は維持するが
  画面外へのはみ出しを抑える。ticker は静止コピーに畳む。
- hero の sun/ring/sitemark は縮小・再配置し、縦書き・大判タイポは
  可読サイズに落とす。

## 9. ページ別の意図（全公開 editorial 面）

| 面 | poster-plate での扱い |
| --- | --- |
| `/` | publish-poster hero（SiteMark+sun+ring+crop plates+ticker）→ evidence plate wall → now data room（dark）→ tools perf strip → facet gates → closing dark gallery |
| `/portfolio` | ledger-plates index: featured plate → facet sections → № index wall → case-study teaser。全件は機能的アーカイブ層に畳む |
| `/portfolio/$slug` | case study: media-led hero plate + № + facet chip、本人の担当・課題・成果・ソースを「版面の欄」として編集 |
| `/about` | identity poster: 人物像を一枚の版面に、経歴・関心を欄構成で |
| `/now` | state room: 稼働中の数字を HUD 的プレートで、named/observed を帳簿行に |
| `/stack` | 工程の物語: decision-first の欄構成、spec dump は畳む |
| `/activity` | 年別の記録版面: highlights + archive を時系列の欄で |
| `/tools` + `/$slug` | tool wall + host: 実物 preview を主役に、iframe 機能を演出で妨げない |
| `/keyboard` | 配列図を版面の中心に、キー説明は mono 欄 |
| `/projects/dotfiles` | 環境の記録版面: 実画面・設定を plate として |
| `/contact` `/links` `/commission` `/design-system` | 各々の版面。legal/機能面は読みやすさ優先で poster 文法は chrome に留める |

## 10. 参考と変換

- 参考: `yell-movie2024.com`（冊子をめくる時間軸・セクションごとの場・
  装飾の意味性）、スイス・ポスター、映画パンフレット。
- 変換: 「上映時間」→ spine station の通し番号、「場面転換」→
  plate の crop と facet gate、「キャラ」→ Melty の脇役動線。
- 実装研究: `docs/verification/design/1379-spatial/poster-plate/`
  （home/portfolio の通しコンポジション + モーションスタディ）。

## 11. リスクと残課題

- portfolio detail / tools detail は本ブランチで poster 文法へ拡張が必要
  （index 系は #1392 で実装済み）。
- JetBrains Mono woff2 は未同梱のため mono は OS フォールバック。
  「目録の声」の一貫性はフォント追加で改善余地あり（別途判断）。
- 長大ページ（/design-system 等）では poster 文法を chrome に留め、
  本文可読性を優先する境界設計が必要。

## Round 3 — rejection feedback and rebuild (Issue #1266)

**Rejection**: cross-comparison showed Activity/Contact and all pages still read as the baseline composition plus per-proposal decoration. Evidence gathering was explicitly not a substitute for design work.

**Decision**: `/activity` and `/contact` were rebuilt as compositions, not reskins — the PageSection/SectionHeading skeleton was abandoned for bespoke spatial structures:

- `/activity` = annual-report catalog: SP.00 frontispiece (year-range as display numeral), SP.01 highlight plate (asymmetric field), one spread per year with margin numerals, colophon close.
- `/contact` = correspondence page: ADDR-nn address plates where the URL itself is the dominant element; channel count as display figure.

Same models and honest-state vocabulary; no facts re-derived.
