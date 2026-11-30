# Proposal B — FIELD LEDGER（フィールド・レジャー）

Issue #1266 / Goal 正本: `docs/visual/three-design-proposals-goal-2026.md`
（固定 commit `f64f6091e22204f2a394dd398415f13dadb6d62b`、PR #1400）
ブランチ: `1266-proposal-b`（起点: `1266v3` @ `60f4018d` 共通 baseline。
`src/editorial/spatial/*` の scroll-bus 基盤と Melty スプライトは
候補ブランチ内へ移植して利用。ページ構成は本案独自）

## 1. コンセプト

**サイト全体を「闇の中の作業フィールド」として設計する。**
作品・道具・状態は闇 ground に「置かれた物」であり、cyan の facet
フィールドがセクション境界を斜めに食い、Melty がそのフィールドを
横断して案内する。訪問者は「一覧を眺める」のではなく「場を歩き、
証拠を拾う」。

- 対象訪問者: 証拠を自分で探したい技術者・採用担当者。
  「証拠はこのページのあちこちに散っている——探してほしい」が
  hero の第一声。
- 体験の主題: **闇の中の計器と目録**。dark ground、cyan field、
  № ledger、HUD cell、フィルム・パーフォレーション。
- 視覚的比喩: レコード棚 / ジオラマ / 観測フィールド。
  サイトは「暗い作業場に証拠が並ぶ」空間。

## 2. 情報構造とページ間の関係

- 全ページが **spine**（左端の station ドット + `S.00 FIELD` 式
  mono ラベル）を共有し、「現在地」は常に左端の線が示す。
- セクション境界は「壁」ではなく **field bleed** — 次節の facet 色が
  前節の下端を clip-path 斜め端で 190–230px 食う。地が変わっても
  spine と № は続く。
- 読み順は scroll に沿った「場の巡回」。ページ間の連続性は
  spine・ticker・Melty の動線が担う。

## 3. 主要な造形語彙

- **field bleed**: facet 色（cyan/pink/yellow/indigo）の面が
  セクションを横断する bleed。境界の侵食がこの案の署名。
- **№ ledger**: 全作品に通し番号。mono の帳簿行（thumb + № + facet +
  年）が目録の声を統一する。
- **HUD cell**: 数字は「計器」として提示（大きな数値 + mono ラベル +
  説明）。状態・実績を隠さず計器で見せる。
- **perf strip**: 動画・tool はフィルム・パーフォレーションの帯で
  「動きの記録」として流す。
- **facet gates**: 分類への入口は高さの違う 4 枚の色 gate
  （design/code/writing/tool）として物理的な「扉」に見せる。
- **ghost type**: 節の背景に巨大な縦書き英字 ghost（LIVE STATE 等）
  を薄く置き、場の名前を空間で示す。

## 4. 色彩・組版・グリッド

- ground: charcoal `#0a0b0e`（全面 dark が基調）。panel `#111317`、
  hairline `#202122`。
- accent: sky `#0ea5e9` / cyan `#06b6d4` を spine・field・計器に。
  facet 4 色は field bleed と gate に大胆に使う（poster-plate が
  チップに節約するのに対し、本案は面として使う）。
- 書体: Zen Kaku Gothic New（見出し・縦書き大見出し）+ Noto Sans JP
  （本文）+ mono（目録・計器ラベル）。
- グリッド: 12 列基準だが、field bleed・plate の散らし配置・
  HUD cell の staggered offset で「秩序ある非対称」を作る。
  spine が常に左端の座標系を供給する。

## 5. 素材加工方針

- covers / tool-previews / Melty sprites を「場に置かれた物」として
  使用。plate（細罫 + mono キャプション + №）で額装しつつ、
  回転・重なり・行ごとの translateX で「散らばり」を演出。
- grain / halftone / perf の生成テクスチャで闇の面に質感を与える
  （ノイズは意味を持つ — 暗い場の質感）。
- 動画作品は perf 帯の中で「フィルムコマ」として連続配置。

## 6. キャラクター（Melty / SiteMark）の役割

- **Melty**: フィールドの「案内人・住人」。セクションごとに
  look → run → dash-turn → wave → peek の動線で場を横断し、
  「この場には住人がいる」ことを示す。hero では作品プレートの
  間を歩き、closing の sky field では歓迎する。
- **SiteMark**: hero の sun の中に据え、場の「座標原点」として機能。
  装飾ではなく場の中心標識。

## 7. 動きと入力の因果

- `SpatialStage` の scroll bus 上で field bleed の進行・plate の
  parallax（背景遅く・プレート速く）・Melty の traverse を連続関数で
  駆動。途中停止・逆スクロールで同じ写像が再評価される。
- Melty の pose は scroll 進行に応じて schedule され、場の移動が
  そのままキャラの動作になる（因果のある動き）。
- hover/focus は plate の brighten・gate の press に留める。
- `prefers-reduced-motion` では全 scrub/parallax/marquee を止め、
  静止した完成構図がそのまま設計図になる。

## 8. モバイルへの再構成

- spine は細く保ち station ラベルは畳む。field bleed は画面幅いっぱいに
  維持し、HUD cell は 2×2 → 1 列に再構成。facet gates は縦積みに
  畳み、高さ差をタップ領域として再解釈する。
- Melty は画面端の「住人」として小さく維持し、操作を妨げない。

## 9. ページ別の意図（全公開 editorial 面）

| 面 | field-ledger での扱い |
| --- | --- |
| `/` | FIELD hero（sun+SiteMark+縦書き+hero plates+ticker）→ evidence wall → cyan field を跨ぐ NOW HUD → tools perf strip → facet gates → sky closing field |
| `/portfolio` | 目録の場: featured field → № ledger sections（facet 別）→ index wall → case-study への門。全件はアーカイブ層 |
| `/portfolio/$slug` | case study: media-led の「展示ケース」+ № + facet、担当・課題・成果を帳簿欄に |
| `/about` | 人物の場: portrait plate + 経歴を ledger 行、関心を field 帯に |
| `/now` | 観測場: 稼働状況を HUD 計器で、named/observed を帳簿に |
| `/stack` | 工具棚: 技術を「置かれた道具」として棚に、decision-first の説明を添える |
| `/activity` | 記録フィールド: 時系列を № 帳簿 + highlights を計器に |
| `/tools` + `/$slug` | 道具の場: preview を主役に、iframe 機能を演出で妨げない |
| `/keyboard` | 計器盤: 配列を「計器」として、キー説明を mono 欄に |
| `/projects/dotfiles` | 環境の場: 実画面を plate、設定を帳簿行に |
| `/contact` `/links` `/commission` `/design-system` | 各々の場。legal/機能面は読みやすさ優先 |

## 10. 参考と変換

- 参考: `yell-movie2024.com`（セクションごとの場・時間軸の物語・
  キャラの居場所）、レコード棚/ジオラマ、博物館収蔵目録。
- 変換: 「冊子をめくる」→ field を歩く巡回、「場面」→ facet field の
  bleed、「キャスト」→ Melty の横断動線。
- 実装研究: `docs/verification/design/1379-spatial/field-ledger/`
  （home/portfolio の通しコンポジション + モーションスタディ）。

## 11. リスクと残課題

- 全面 dark は editorial の paper 原則からの最大の離脱。
  Light/Dark 両対応とコントラスト契約を各ページで検証する必要がある。
- 74 件の作品を「散らばり」で見せると等質化の危険があるため、
  featured/ledger/index wall の三層で密度を編集する。
- spine + bleed + Melty の「通し文法」は poster-plate と共有するため、
  差異が ground・facet 色運用・HUD/帳簿の文法に十分出るかを
  実画面で検証する。

## Round 3 — rejection feedback and rebuild (Issue #1266)

**Rejection**: cross-comparison showed Activity/Contact and all pages still read as the baseline composition plus per-proposal decoration. Evidence gathering was explicitly not a substitute for design work.

**Decision**: `/activity` and `/contact` were rebuilt as compositions, not reskins — the PageSection/SectionHeading skeleton was abandoned for bespoke spatial structures:

- `/activity` = survey transect: measuring rail with tick tape down every sheet's left edge, instrument readout header, observation board with ranked bars, one transect station per year, end-of-transect close.
- `/contact` = comms desk: signal panels with status lamps, spec-sheet dl, and the route set as a mono readout line.

Same models and honest-state vocabulary; no facts re-derived.
