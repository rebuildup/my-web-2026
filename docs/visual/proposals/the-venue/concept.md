# Proposal C — THE VENUE（展示場のフロアマップ）

Issue #1266 / Goal 正本: `docs/visual/three-design-proposals-goal-2026.md`
（固定 commit `f64f6091e22204f2a394dd398415f13dadb6d62b`、PR #1400）
ブランチ: `1266-proposal-c`（起点: `1266v3` @ `60f4018d` 共通 baseline。
`src/editorial/spatial/*` の scroll-bus 基盤と Melty スプライトは
候補ブランチ内へ移植して利用。ページ構成・ナビゲーションは本案独自）

## 1. コンセプト

**サイト全体を「小さな展示場」として設計する。**
訪問者は「ページをスクロールする」のではなく「場を歩き、部屋から
部屋へ移る」。各 discipline は独立した「部屋」を持ち、作品は
各部屋の「展示品」として didactic label（作品名・素材・技術・担当）
付きで並ぶ。案内人（Melty）が各部屋で来場者を迎え、方向を示す。

- 対象訪問者: 展示を見る楽しさと、目的の作品を見つける機能の両方を
  求める採用担当者・技術者・クリエイティブ職。
- 体験の主題: **建築的な空間と展示の作法**。床・壁・照明・扉・
  フロアマップ・作品ラベル。
- 視覚的比喩: 美術館 / 小さな会場 / 工房の見学コース。
  サイトは「歩いて回れる場所」。

## 2. 情報構造とページ間の関係 — 本案の構造的特徴

- **ナビゲーションはフロアマップ**。グローバル nav は「この会場の
  間取り図」として機能し、各 discipline（design / code / video /
  writing）と各ページが「部屋」として位置づけられる。
- **部屋ごとに別の空間・照明・展示文法**。design 部屋は白い
  キューブ、code 部屋は計器の青、video 部屋は映写の暗、writing 部屋は
  紙の温かさ。部屋を出ると照明と床が変わる。
- **閾値（threshold）が遷移**。部屋と部屋の間は「扉」「廊下」
  「エントランス」として設計し、スクロール終端やページ遷移が
  空間の移動として体験される。
- 読み順は「入場 → 各部屋 → 出口」。各部屋の中では展示経路
  （gallery path）に沿って作品が視線に入る。

## 3. 主要な造形語彙

- **floor plan**: nav は間取り図。部屋名 + 現在地 + 隣接部屋への扉。
- **room**: discipline ごとの空間。床色・壁色・照明・展示棚が部屋ごとに
  別物。共通するのは「展示の作法」（作品は壁に掛かる/棚に置かれる/
  スクリーンに映る）だけ。
- **didactic label**: 作品の脇に置く学芸員ラベル。作品名・素材・
  技術・担当を mono で。作品を「ただの画像」ではなく「展示品」にする。
- **threshold**: 部屋の境界。扉・敷居・照明の切り替えで「場が変わる」
  ことを身体感覚として示す。
- **attendant**: Melty は各部屋の案内人。来場者を迎え、作品を指し、
  送り出す。常時主役ではなく、各部屋の「住人」として配置。

## 4. 色彩・組版・グリッド

- ground: 部屋ごとに変える。design = 白系、code = 青系、
  video = 暗系、writing = 紙系。サイト全体の「場」が色で分かる。
- accent: 各部屋の照明色を主役に。作品自体の色を引き立てるため、
  UI の装飾色は部屋の照明に節約する。
- 書体: Zen Kaku Gothic New（見出し）+ Noto Sans JP（本文）+
  mono（didactic label・floor plan の声）。
- グリッド: 部屋の「展示棚」としてのグリッド。各部屋で棚の
  ピッチ・段数・向きを変え、均質なカード列にしない。

## 5. 素材加工方針

- works / covers / tool-previews を「展示品」として額装・棚置き・
  スクリーン上映のいずれかに分類して配置。didactic label を必ず伴う。
- 動画作品は video 部屋の「スクリーン」に上映イメージで配置。
- 写真・図版は「作品の一部」として切り抜き・額装。生成装飾は
  「展示場の建築要素」（床の目地・壁のpanel・照明の光だまり）に限定。

## 6. キャラクター（Melty / SiteMark）の役割

- **Melty**: 各部屋の案内人・住人。来場者を迎える（wave）・作品を
  指し示す（point/look）・送り出す（bow/peek）。部屋ごとに役割が
  変わり、常時主役ではない。
- **SiteMark**: エントランスの「館の顔」。ロビーの中心に据え、
  「ここは一つの場所である」ことを示す。

## 7. 動きと入力の因果

- `SpatialStage` の scroll bus 上で、展示経路に沿った作品の
  「目に入る」動き・照明の追従・attendant の動線を連続関数で駆動。
- 部屋の遷移（threshold）はページ内の場の切り替わりとして
  scrub に連動。ページ遷移時は「扉をくぐる」視覚的連続性を
  可能な範囲で演出する。
- hover/focus は展示品の「スポットライトが当たる」応答に留める。
- `prefers-reduced-motion` では全 scrub/照明追従を止め、
  静止した完成構図がそのまま設計図になる。

## 8. モバイルへの再構成

- floor plan は「現在地 + 部屋一覧」の簡潔な形に畳む。各部屋の
  展示棚は 1 列に再構成し、didactic label は作品の直下に固定。
- 閾値の演出は画面幅に収まる範囲に抑え、Melty は画面端の案内人と
  して小さく維持する。

## 9. ページ別の意図（全公開 editorial 面）

| 面 | THE VENUE での扱い |
| --- | --- |
| `/` | ロビー/アトリウム: SiteMark + 各部屋への扉（discipline 別）+ 代表作の展示 + 来場者への案内 |
| `/portfolio` | 展示フロア: discipline 別の部屋ごとに作品を展示。フロアマップで部屋を選び、作品を「見る」楽しさと「探す」機能を両立 |
| `/portfolio/$slug` | 個別展示室: 作品を「一つの展示」として、素材・技術・担当・課題・成果を didactic label + 展示構成で |
| `/about` | 作家のアトリエ: 人物像・経歴・関心を「作業場の壁」として |
| `/now` | 支配人室/掲示板: 現在の注力対象と活動状況を「会場の live board」として |
| `/stack` | 道具棚/工作室: 技術を「使う道具」として棚に、経験の根拠を添える |
| `/activity` | 記録回廊: 時系列を「会場の年表」として |
| `/tools` + `/$slug` | 体験コーナー: 実物・操作イメージを主役に、iframe 機能を妨げない |
| `/keyboard` | 計器室/操作盤: 配列を「操作盤」として、キー説明を label に |
| `/projects/dotfiles` | 環境展示: 実際の環境・設定を「再現された部屋」として |
| `/contact` `/links` `/commission` `/design-system` | 各々の部屋/受付。legal/機能面は読みやすさ優先 |

## 10. 参考と変換

- 参考: 美術館のフロアマップ・展示室・didactic label、
  `yell-movie2024.com`（セクションごとの場・キャラの居場所・
  時間軸の物語）。
- 変換: 「冊子をめくる」→ 部屋を歩く、「場面」→ 部屋の照明と床、
  「キャスト」→ 各部屋の attendant。
- 本案固有の検証: 「部屋」の比喩が全ページで機能するか、
  legal/機能面で過剰にならないかを実画面で確認する。

## 11. リスクと残課題

- 「部屋」概念が抽象的になりすぎると、ただの別テーマの寄せ集めに
  なる危険がある。各部屋の「展示の作法」を統一し、ナビの
  フロアマップで空間的一貫性を担保する。
- discipline 別の部屋は facet 分類と一致するため、分類の
  恣意性（design/code/video/writing の 4 分類で十分か）を
  データと照合して確認する。
- ページ遷移時の「扉をくぐる」演出は SPA 内遷移に限定され、
  フルリロード時は初期表示で担保する。

## Round 3 — rejection feedback and rebuild (Issue #1266)

**Rejection**: cross-comparison showed Activity/Contact and all pages still read as the baseline composition plus per-proposal decoration. Evidence gathering was explicitly not a substitute for design work.

**Decision**: `/activity` and `/contact` were rebuilt as compositions, not reskins — the PageSection/SectionHeading skeleton was abandoned for bespoke spatial structures:

- `/activity` = retrospective wing: entrance hall with wall text and lobby vitrine, one `VenueRoom` per year with entries hung as didactic pieces, exit through to contact.
- `/contact` = front desk: directory plaques on the counter, engraved address lines, the channel count as a desk object.

Same models and honest-state vocabulary; no facts re-derived.
