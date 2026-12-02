# アートディレクション正本 — visual-material & graphic-led（Issue #1353 / Epic #1266 第四波）

日付: 2026-11-29 / 前提: `site-concept-2026.md`、`hero-protagonist-vocabulary.md`（第三波・hero variant 語彙）、ADR-0022/0023/0028、`tokens.ts` / `semantic-tokens.ts`（direction B: MONOCHROME/SIGNAL）

## 0. なぜ第四波か — 第三波の不受入からの再解釈

第三波（#1338–#1342）は「入口構成の語彙」を hero variant として実装し、`data-hero` 契約（CL-14）まで機械化した。しかし第一画面は依然として**テキスト主体のまま**だった。原因は hero の構文ではなく、サイト全体の表現層にある:

- **素材が「サムネイル」としてしか使われていない。** R2 の cover 169 件・tool preview 15 件・github-profile works 画像という実素材の蓄積があるのに、描画はほぼ一覧カード内の小さな画像に留まる。
- **装飾の文法がない。** 色面は `accent.field.*`（分類 tone）に限定され、グリッドを横断する図版・地の反転・重なり合う素材層という「graphic な構図」の語彙が存在しない。
- **モーションが「抑制」のみ設計されている。** `reduced-motion.ts` の契約（resting document が情報を運ぶ）は正しいが、**動かす側の設計**——何を・いつ・どの方向に・どの素材で動かすか——が未定義。結果としてページは静止した紙面に見える。

したがって第四波の要求は「hero を更に変える」ではなく、**アートディレクションの転換**である: text-led screen から **visual-material-and-graphic-led** へ。参考サイト https://www.yell-movie2024.com/ （劇場アニメ『ユエル！』プロモーションサイト）から抽出した設計思想を、本サイト固有の素材と言語に翻訳する。

本書は正本である。実装の正本はコードであり、本書は「何を・なぜ・どの順で」作るかの判断を記録する。モーションの**実装基盤**（ライブラリ選定・scroll 機構・view transitions）は並行 Issue #1354 が担当し、本書 §7 はその実装対象となる**設計要求**を定める。

---

## 1. 参考サイト分析 — yell-movie2024.com の設計思想

模倣ではなく思想の抽出。観測は HTML/CSS 実体（`curl` によるマークアップ・スタイルシート解析）と公開テキストに基づく。

### 1.1 観測された構造

- **単一ページ・アンカー scroll 物語。** `#trailer #introduction #story #character #staff-cast #ticket` の 6 節が縦 scroll で連続し、ナビは全てページ内アンカー。冒頭に「SCROLL」cue と「LISTEN ON」（Apple Music / Spotify）導線。
- **ファーストビューは 100% ビジュアル。** `mainvisual` は `img_mainvisual_2.png`（キービジュアル）+ `deco_mainvisual_2.png`（別レイヤーの装飾画）+ `mainvisual-Brush`（筆致テクスチャの overlay）+ ロゴ + キャッチの重層構造。テキストは画像に重ねるキャプションに過ぎない。
- **見出し・キャッチ自体が画像。** `ttl_*.png`（節タイトル）、`txt_introduction_catch_top/bottom.png`（導入部のコピー）がラスター資産。書体の権威をデザイン側に委ね、DOM テキストに依存しない。
- **deco レイヤーが第一級。** CSS に `deco-*` クラスが 14 種・103 箇所。リボン PNG・三角形などを `position:absolute` で viewport 端から bleed させ、`rotate` / `blur` / `pointer-events:none` で「紙の外にはみ出す図案」として機能させる。
- **節ごとの色面とフレーミング。** `#character` はキャラごとに `bg_character_*.png`（地）+ `img_character_*.png`（肖像）を差し替える SELECT  UI。`#story` は `img_story_top.png` / `img_story_bottom.png` で節の**出入口を挿絵が挟む**。基調は深い紺 `#11172a` の色面に amber `#ffb300` と cyan `#03d6d6` の accent、クリーム tint `#fff0cd` の階調。
- **証拠はカルーセル。** TRAILER は Swiper + `thumb_01..14` のサムネイル列。キャラ紹介も SELECT + PREV/NEXT。
- **モーションは方向性を持つ。** `clip-path` 0.6s の wipe、`scaleX(0)→scaleX(1)` の方向付き reveal（`transform-origin: top left/right` で左右を使い分け）、1.5s の opacity+transform 連続 entrance（0.4s stagger）、deco の blur→sharp 出現、8 箇所の parallax、hover は 0.3s の opacity/transform。
- **スポンサーも視覚素材。** footer は `bnr_*.png` 22 点のロゴ帯——パートナー紹介さえ面として設計されている。

### 1.2 抽出した設計原則（look ではなく思想）

| # | 原則 | yell での実装 | my-web-2026 への翻訳 |
|---|---|---|---|
| P1 | **第一画面の主役はアートワーク。コピーはキャプション** | mainvisual 3 層 + 最小限のテキスト | hero variant の `media-band`/`evidence-split` を「媒体が面積を支配する」方向へ強化。テキストは媒体に重ねるラベルへ格下げ |
| P2 | **全ての節が視覚の主役を持つ** | 各節に専用画像・色面・カルーセル | 「テキストだけの節」を禁止。data-led でも図版（keyboard diagram・生成グラフィック）を主役に据える |
| P3 | **装飾は文法を持つシステム** | deco-* 14 種の再利用可能レイヤー | 「deco grammar」を定義: bleed する図形・モチーフ・色帯の配置規則。ページごとの寄せ集めではなく再利用可能な部品 |
| P4 | **色面は意味を持つ** | 節/キャラごとの地と accent | 既存 `accent.field.*`（分類 tone）を維持しつつ、**全幅の色面帯**と**地の反転**を構図語彙に追加 |
| P5 | **節は素材で遷移する** | story top/bottom 挿絵、色面の切替 | whitespace だけでなく「媒体のフレーム」「tone の反転」「モチーフの横断」で節間を接続 |
| P6 | **reveal は方向とリズムを持つ** | clip-path/scaleX wipe、stagger entrance | scroll 方向に整合した directional wipe + 要素 stagger。hover は短い（0.3s 系）状態変化 |
| P7 | **奥行きはレイヤーで作る** | 背景画 → deco → 前景の重なり | 「地（ground/色面）→ 中景（媒体・図版）→ 前景（モチーフ・deco がグリッドを横断）」の 3 層を構図の既定にする |
| P8 | **証拠を imagery として扱う** | サムネイル列・KV・場面写真 | cover・tool preview・works 画像・keyboard 図を「一覧の小画像」ではなく**面積を持つ証拠**として再配置 |

### 1.3 翻訳しないもの（明示的な非採用）

- **見出しの画像化（ttl_*.png）は採用しない。** DOM テキストを画像に置き換えると a11y・i18n・SEO・copy gate の全契約を壊す。タイポグラフィの権威は Zen Kaku Gothic / Noto Sans JP の self-hosted 書体と `4xl` display tier で担保する。
- **映画プロモの密度・賑やかしは採用しない。** 本サイトの direction B（MONOCHROME/SIGNAL、色は分類層のみ）は owner が選択した言語であり、アートディレクションはその**内側で**素材と奥行きを増やす。deco の量は「読者の注意を奪わない」上限を持つ（§5.4）。
- **1 ページ完結の scroll 物語にはしない。** 本サイトは複数 route の IA を持ち、各ページの目的が異なる。scroll 演出は「ページ内の節遷移」に限定する（§7）。

---

## 2. 素材棚卸し（全ビジュアル素材の監査）

実ファイル・スナップショット・コードを横断した棚卸し。**画質の目視評価は本環境では画像を直接描画できないため、メタデータ・生成経路・用途実績に基づく**（個別画質の確認は #1355 のプロトタイプ段階で実施する）。

### 2.1 ラスター素材（committed / 配信済み）

| 素材 | 実体 | 規模 | 品質評価（メタデータ・経路ベース） | サムネイル以遠の使い道 |
|---|---|---|---|---|
| **Portfolio covers / media** | R2 `portfolio/<slug>/<slug>/media_*`、`rebuildup.dev/media/<key>` 経由配信（`src/http/media`） | **169 media entries / 39 projects に cover あり**（全 74 件中）。png/webp 混在。`vlcsnap`・`videoframe_*`・`pages-to-jpg`・写真系の混合 | スクリーンショット・動画フレーム・写真が混在し画質は不均一。多くは機能的証拠であり「キービジュアル」級ではない。`rights: "unrecorded"` が全件 — **大面積使用前に権利レビューが前提**（#1303 の品質パイプライン対象） | selected works の大判プレート、project detail の hero 帯、facet section の代表画像、home の証拠帯。cover は「その作品の1枚絵」として surface 化できる |
| **Tool preview captures** | `public/tool-previews/*.webp` 15 点（prototype, readmark, color-palette, qr-generator, text-counter, sequential-png-preview, svg2tsx, business-mail-block, ae-expression, pomodoro, pi-game, fillgen, code-type-p5, history-quiz, mic-level） | 各 1200×669 webp。`scripts/capture-tool-previews.mjs` が `/tools/<slug>` iframe を 1440×900 Chromium で撮影した committed artefact | **全ツールを網羅した統一条件のキャプチャ**で、画面としての完成度が高い。tool index のカード画像として既に使用中だが、hero 帯・横断ギャラリー・広告ユニットにも展開可能（`src/home/ads` が既に利用） | `/tools` index の media-band 主役、home explore のツール帯、OG/ソーシャルカードの素材、各 tool detail の文脈画像 |
| **GitHub profile works 画像** | `public/github-profile/works/{multislicer,pomodoroom,kosen-fes-2025,my-web-2025,seishun}.webp` + `showcase.webp`/`showcase-light.webp`/`reel.webp` | 6 works + showcase 2 + reel 1。ADR-0025 `works.json` manifest から生成 | **owner が選定した代表作のみ**で、品質管理された少数精鋭。静止画 webp で統一 | home/portfolio の selected works と役割が近い「第二のキュレーション層」として、about/now の文脈画像や OG に使用可能 |
| **Melty スプライト** | `public/pets/melty/*.webp` 8 strip | idle 6f(1152×208) / wave 4f / run-left・right 各8f(1536×208) / look 4方向 各1f。`scripts/build-pet-sprites.mjs` で spritesheet から生成 | **サイト唯一の真のアニメーション素材**。フレーム strips + CSS `steps()` で再生。権利は owner attestation 済み（`pet-melty-rights-review.md`） | §3 のブランドモチーフ主役。オーバーレイ以外に、hero の脇役・空状態・404・OG 動画化の素材にもなる |
| **OG / share / fixture** | `public/og/default-card.png`、`public/share/procon2026/`（index.html + assets 一式）、`public/fixtures/*.png`、`public/icons/*` | og 1 点、procon2026 は自己完結バンドル（画像・PDF・font 含む） | procon2026 は「ヘキサうどん競技仕様ガイド」の share 用静的サイト。fixture は CLS 検証用 | OG カードの差分展開、share 面のビジュアル言語参照 |
| **docs/verification/media** | `image-pipeline-compare.webp` | 画像パイプライン比較の検証 artefact | 比較資料でありサイト素材ではない | なし（記録） |

### 2.2 動的・生成可能なビジュアル

| 素材 | 実体 | 使い道 |
|---|---|---|
| **Keyboard diagram** | `src/keyboard/components/KeyboardDiagram.tsx` — key-map データから位置グリッドをパラメトリック生成。`poster` mode で非対話の大判図版として既に使用可 | `/keyboard` の hero 主役（実装済み #1341）。他ページへの「図版」としての転用はデータ依存のため限定的だが、**「データが図になる」文法の実例**として設計言語に組み込む |
| **Material Symbols** | `material-symbol-paths.ts` / `material-symbol-tool-paths.ts` — Apache-2.0 の outline glyph path データを inline SVG で描画（`MaterialSymbol.tsx`） | アイコン文法の正本。ツールアイコン・操作 cue に加え、**deco としての大判グリフ**（巨大な outline icon を色面に置く等）の素材になりうる |
| **SiteMark（samuido icon）** | `src/home/mark.tsx` — my-web-2025 から移植した owner アイコンの SVG（viewBox 840×570、#ffd627 + 白 + 黒の 4 path） | **ブランドモチーフの原型**（§3）。現状は home h1 のみ。palette は verbatim 維持の契約あり |
| **Melting-face motif** | `src/personal/melting-face/MeltingFace.tsx` — 361℃ → 『時間を溶かしています』 → melting face → SNS アイコンの連鎖。drip アニメーション（CSS）+ placeholder mark | **未決着の第 2 モチーフ**。コピー採否・公開 surface が owner 判断待ち（`docs/brand/melting-face.md` §未確認）。本アートディレクションでは「採用保留・将来枠」として記録 |
| **Emoji catalog** | `src/reactions/emoji-catalog.ts` — D1 backed の unicode 絵文字（slug→codepoint）。home reactions widget が消費 | **ユーザー生成の反応**でありブランド装飾ではない。deco への転用はしない（意味を持つ絵文字と装飾の混同を避ける） |
| **StateMark / error-states / social-card** | `StateMark.tsx`（状態の silhouette）、`error-states/`、`social-card/card.ts`（OG 生成） | 状態表現・OG の既存図像文法。deco ではなく機能素材 |
| **書体** | self-hosted: Noto Sans JP（japanese/latin/cyrillic/vietnamese 各 weight）+ Zen Kaku Gothic New。`JetBrains Mono` は token 宣言のみで **woff2 未同梱**（ui-monospace fallback） | display tier（4xl=64px）の Zen Kaku が「組版を図像にする」主戦力。mono の実体がない点は inventory の gap |
| **生成グラフィック（未実装・提案）** | commit 履歴・keymap・facet・カラーパレット等の**データ由来の SVG/canvas 図版** | §6 案 C の中核。素材不足ページ（stack/dotfiles/activity）の「図版の主役」をデータから生成する余地 |

### 2.3 棚卸しの結論

1. **素材は「ある」。問題は配置と権利。** cover 169 件・tool preview 15 点・works 画像という揃った蓄積に対し、画面では小さなサムネイルに留まっている。第四波は新規素材の制作ではなく、**既存素材を面積とレイヤーの主役に据える設計**である。
2. **唯一のアニメーション資産は Melty。** 他の動きは全て CSS transition/animation の範囲。モーション設計（§7）はこの事実を前提にする。
3. **cover の `rights: "unrecorded"` は制約。** 大面積・hero 使用の前に権利レビューが必要（#1303 と連携）。tool preview・works 画像・Melty は権利が明確で、**まずこれらを主素材にする**。
4. **「データが図になる」文法が既にある。** keyboard diagram・Material Symbols・SiteMark がその実例。生成グラフィックはこの延長線上に置ける。

---

## 3. ブランドモチーフ設計

### 3.1 現状のモチーフ資産

サイトには既に**3 つのモチーフ候補**が存在する:

| モチーフ | 実体 | 状態 | 役割 |
|---|---|---|---|
| **SiteMark / samuido icon** | `src/home/mark.tsx` の SVG。owner のアイコン（my-web-2025 から移植、palette verbatim 契約） | home h1 で使用中。**アイデンティティ資産**として確立 | ブランドの顔。静止画だが形が単純（4 path）で変形・発色の余地がある |
| **Melty** | `public/pets/melty/` 8 strip。idle/wave/run×2/look×4 の pose と locomotion | ページ全体の浮遊オーバーレイ（`PetSprite`）として出荷済み。権利 attestation 済み | **唯一の動くキャラクター**。現在は「寄り添うペット」であり、ブランドモチーフとしては未開拓 |
| **Melting-face** | `src/personal/melting-face/`。361℃ → 『時間を溶かしています』の連鎖 | placeholder のみ。コピー・アートワーク・公開面が全て未決 | **保留**。owner が採用を決めるまで deco/hero に使わない |

### 3.2 提案 — 「SiteMark を顔、Melty を身体、Material Symbols を文法」とする 3 層モチーフ

アートディレクションは**単一のマスコットに依存しない**。役割の異なる 3 層を組み合わせる:

#### 層 1 — SiteMark（アイデンティティ・静止の顔）

- **役割**: ページの「署名」。home h1、OG カード、error/empty state、footer のアイデンティティ。
- **運用**: 現行の「palette verbatim・recolor しない」契約を維持。**変形のみ許可**——hover での微小な tilt/squash、scroll に応じた出現、field-tone 面の上での反転配置（面の ink に合わせて `onColour`/`onColourInverse` の関係で読ませる）。
- **場面別**: hero の脇に「顔」として置く、404/empty で「困った顔」として置く、節の切れ目に「通過点」として置く。

#### 層 2 — Melty（ companion・動く身体）

- **役割**: ページに「生きている」接点を与える動的モチーフ。現在の浮遊オーバーレイを**ブランドモチーフとして再定義**する。
- **既存 pose の転用**（新規制作なしで使える範囲）:
  - `idle`（6f breathing/blink loop）— 常駐の「生きている」証明。hero・空状態・待機面。
  - `wave`（4f）— greeting。ページ到着・CTA 近傍・「ここから始まる」節。
  - `run-left`/`run-right`（8f）— 運動。scroll に同期した横断（作品帯を駆け抜ける）、loading/transition。
  - `look-up/down/left/right`（各1f）— 注視。**読者の視線やコンテンツの方向を指し示す**。「この作品を見て」「この図を見て」の attention cue として、hero の作品プレート脇・節の導入部に配置。
- **新規 pose の提案（owner 判断・制作は別 Issue）**: `point`（指差し）、`read`（読む）、`celebrate`（完成）、`sleep`（休止）。優先度は `point` > `read` > `celebrate`。
- **配置の原則**: Melty は**常に脇役**。本文の measure を侵さず、focus 領域・consent surface・操作要素を遮らない（現行 `safe-area`/`position` 契約を継承）。1 画面に 1 体まで。

#### 層 3 — Material Symbols / 生成グラフィック（文法・幾何学的モチーフ）

- **役割**: 人格を持たない「図案」の層。巨大な outline glyph、keyboard 風グリッド、commit/波形のようなデータ図形を、**色面の上の幾何学的モチーフ**として使う。
- **運用**: `accent.field.*` の色面と組み合わせ、ページの facet/分類を「色 + 図形」で示す。例: `/tools` の field-tone hero にツール群を象徴する大判 glyph を散りばめる、`/stack` に工程を示す幾何学パターン。

### 3.3 モチーフの統合ルール

1. **1 画面 1 モチーフ主役。** SiteMark・Melty・幾何学モチーフを同時に主役にしない。脇役の重なりは許可（例: hero に SiteMark + Melty の look pose）。
2. **モチーフは情報を運ばない。** 全て `aria-hidden` / decorative。SiteMark は h1 の accessible name が担い、Melty は既に decorative 契約。装飾と意味の混同を禁じる。
3. **reduced-motion で全て resting frame に落ちる。** Melty の idle loop は止まり、pose は静止画になる。SiteMark の微動も止まる。意味は resting document が運ぶ（既存契約の継承）。
4. **palette verbatim を守る。** SiteMark の色を field tone に合わせて recolor しない。代わりに**配置する面の ink を選ぶ**（`onColour`/`onColourInverse`）。

---

## 4. アートディレクション — 色面・装飾・モチーフの文法

### 4.1 ビジュアルコンセプト（1 文）

> **「編集された記録」に、作品の実物とひとつの小さな生き物を添える。**
> 地は mono（direction B）を維持し、作品の素材・図版・モチーフが「面積と奥行き」を担う。装飾は少数の決まった文法でのみ現れ、ページの目的がその量と種類を決める。

### 4.2 色面の文法（color-field grammar）

既存の `accent.field.*`（design/code/writing の 500 step）と `mono.*` の surface 階層を**構図語彙に拡張**する。新しい色は増やさない。

| 文法 | 定義 | 用途 |
|---|---|---|
| **field band** | `accent.field.<facet>` の全幅または大判の色面帯。`mono.ink.onColour` で文字を読む | ページ/節の分類宣言。`/portfolio` の facet section、`/tools` のカテゴリ、`/commission` の intake 状態 |
| **inverse plate** | `bg.inverse`（mono inverseGround）の面。`text.inverse` で読む | hero の一部・closing CTA・「区切りの一枚」。地の反転でリズムを作る |
| **sunken well** | `bg.subtle` の落とし込み面 | 表・図版・コード・データの「器」。媒体を載せる皿 |
| **hairline rule** | `border.strong` の 1px 線 | 節の区切り・index の罫線。装飾ではなく構造 |
| **accent mark** | `accent.category.*`（700/300 step）の小さな印 | facet/分類の小マーク。field より小さく、文字の脇に付く |

**禁止**: `accent.field.*` を本文テキストの色に使わない（direction B の既存契約）。色面は「面」であり、文字色の装飾ではない。

### 4.3 装飾の文法（deco grammar）

「deco」は**再利用可能な部品**であり、ページごとの寄せ集めではない。以下の 4 種に限定する:

| deco 種 | 実体 | 配置規則 |
|---|---|---|
| **bleed shape** | `accent.field.*` または `mono` の図形（円・弧・帯）が viewport 端から bleed。`pointer-events:none`、`aria-hidden` | 1 節に最大 1 個。hero と closing にのみ許可。本文 measure を侵さない |
| **motif cameo** | SiteMark / Melty / 大判 Material Symbol が節の脇に「顔を出す」 | 1 画面 1 体（§3.3）。hero の脇・節の導入部・empty state |
| **rule ornament** | `border.strong` の線を伸ばす/切る装飾、番号・index の幾何学的配置 | 節の区切り。EditorialIndex の番号体系と連動 |
| **media plate** | cover/tool preview/works 画像を「額縁」に入れて bleed または重ねる | evidence-split / media-band の hero、facet section の代表枠 |

**deco の上限**: 1 ビューポートに bleed shape + motif cameo + rule ornament の**合計 3 要素まで**。これを超える装飾は「読者の注意を奪う」としてレビュー対象（composition-principles の認知負荷条項と連動）。

### 4.4 レイヤーと奥行き（layering / depth）

構図は **3 層**を既定とする:

```
背面（ground）  — mono ground / field band / inverse plate
中景（content） — 媒体プレート・図版・本文 measure
前景（deco）    — bleed shape・motif cameo・rule ornament（グリッドを横断してよい）
```

- **前景はグリッドを横断してよい。** 12-track grid は「内容の座標系」であり、deco と motif はその外にはみ出す・重なる・ bleed する。これが「平面的な紙面」から「奥行きのある面」への転換点。
- **重なりは意図的に。** media plate が field band に重なる、motif が見出しの脇に重なる、など「層の関係」が見える構図を作る。`Breakout` primitive が viewport 幅への bleed を既に担う。
- **奥行きは影ではなく面と位置で作る。** `shadows.sm/md` は最小限。direction B は「階層は fill と位置で作る」ため、drop shadow の多用はしない。奥行きは「前の面が後の面を覆う」関係で表現する。

### 4.5 グリッド横断の構図原則

- hero は `Grid template="12"` の非対称を維持しつつ、**媒体が 7–8 track を支配**する比率を既定にする（copy cluster は 4–5 track に圧縮）。
- `Breakout` で media band / field band を viewport 幅に bleed させ、copy はその上に「キャプション」として重ねる。
- 節の先頭に「フレーミング要素」（大判 media plate・field band・motif cameo のいずれか）を置き、本文 measure はその下に続く。

---

## 5. ページ別表現方針

原則: **ページの目的が表現を決める。均一な装飾ではない。** 各ページの「第一画面の主役」（第三波の hero variant）と「節の素材」を対応付ける。

凡例 — hero variant は `HERO_VARIANTS`（statement/evidence-split/media-band/data-led/poster/field-tone）を継承。素材列は「そのページが主に使うビジュアル素材」。

| route | hero protagonist | 主素材 | 表現方針 |
|---|---|---|---|
| `/` | positioning + selected works 導線 | **selected works の cover 大判** + tool preview 帯 | hero を「作品の額縁」に。Selected Works は cover を大きく見せる media-band。Now/Status は data-led に圧縮。Melty は hero の脇で look pose |
| `/portfolio` | selected works の大媒体 | **cover 169 件** + facet field band | index を「編集された目録」から「作品集の展覧会」へ。selected band は大判 cover、facet section は `field.*` 帯 + 代表 cover、全件 index は均一グリッドを維持 |
| `/portfolio/$slug` | case study media-led | **その作品の media 全点** | 詳細は既に media-led。cover を hero に、本文中の media を「証拠の連続」として大きく配置。節の切れ目に motif cameo |
| `/about` | 人物像の poster/statement | **SiteMark** +（あれば）portrait | 人物を「言葉とアイコン」で表す。SiteMark を大きく、経歴は data-led 的な index。portrait 素材がないため、作品 cover や Melty を「この人の作ったもの」の証拠として脇に置く |
| `/now` | roster（data-led） | **進行中作品の cover/thumbnail** | 「いま動いている」を視覚化。各 project に小さな cover または tool preview を添え、weight group を field tone で分ける |
| `/stack` | 工程の図版（data-led） | **生成グラフィック / keyboard diagram 的図版** | spec dump を畳み、工程全体を1枚の図版に。テキストは図版のラベルへ |
| `/activity` | 編集された活動記録 | **media thumbs + 日付 index** | 年別 timeline に作品 cover を紐付け、テキスト feed を「記録の索引」に格上げ |
| `/tools` | tool 群の媒体カタログ | **tool preview 15 点** | preview を hero 帯と一覧の主役に。カテゴリを field tone で分け、各 tool の preview を大きく |
| `/keyboard` | keyboard 図（実装済み） | **KeyboardDiagram poster** | 図版が hero 主役。層（layer）ごとの図を「楽器の写真」のように大きく見せる |
| `/projects/dotfiles` | プロジェクト固有図版 | **dotfiles の visual anchor（要検討）** | README mirror を脱却。設定ファイルの構造図・Neovim/Tmux の screenshot 等、視覚的な「この環境」の証拠があれば主役に。なければ生成グラフィック |
| `/contact` `/links` `/commission` `/design-system` | statement / field-tone（個別判断） | SiteMark・field band・最小限の図版 | 目的が「接続」「一覧」「受付」「仕様」なので、装飾は最小。field-tone で分類を示し、closing に SiteMark cameo |

### 5.1 「テキストだけの節」をなくす具体則

- 各 `PageSection` は **visual protagonist**（media plate / field band / motif cameo / 生成図版のいずれか）を最低 1 つ持つ。持てない節は rhythm 的に「間」として正当化する（連続する本文節は 2 節まで）。
- `data-led` hero のページでも、**一覧の上に図版の帯**を置く（例: `/stack` の工程図、`/activity` の年表グラフィック）。
- `statement` hero は「コピー自体が主役」のページのみ（contact/links 等）。それ以外で statement を選ぶのはレビュー指摘対象（第三波の規則を継承）。

---

## 6. 表現案の比較と選定

### 案 A — 「編集された記録 + モチーフの遊び」（**採用**）

- **内容**: direction B（mono ground + field tone + ink accent）を維持し、素材（cover/tool preview/works/Melty/SiteMark）を面積とレイヤーの主役に据える。deco grammar（bleed shape/motif cameo/rule ornament/media plate）の 4 種で装飾を統制。モーションは §7 の choreography。
- **長所**: 既存素材と token をそのまま使える。権利の明確な素材（tool preview/works/Melty/SiteMark）から開始できる。direction B と矛盾しない。第三波の hero variant・CL-14 契約をそのまま土台にできる。
- **短所**: cover の `rights: "unrecorded"` と画質不均一が制約。生成グラフィックは別途実装が必要。

### 案 B — 「プロモーションサイト型フルブリード」（不採用）

- **内容**: yell-movie 型に全節をフルブリード画像・タイポ画像化・高密度 deco で構成。
- **不採用理由**: (1) DOM テキストの画像化は a11y/i18n/SEO/copy gate を破壊。(2) cover 169 件の画質は「キービジュアル」級ではなく、フルブリードすると粗が露出。(3) direction B の「色は分類層のみ」と正面衝突。(4) アート制作の予算・工数が現実的でない。

### 案 C — 「生成グラフィック主導」（不採用・ただし A の副次文法として採用）

- **内容**: commit 履歴・keymap・facet・カラーパレット等のデータから SVG/canvas 図版を生成し、ラスタ素材のないページの主役にする。
- **不採用理由（主案として）**: 実装コストが高く、「generative art 風」の安っぽさリスクがある。全ページをこれに頼ると「データの可視化」になり「作品の証拠」にならない。
- **ただし採用する部分**: `/stack`・`/projects/dotfiles`・`/activity` のような**ラスタ素材が薄いページ**では、生成グラフィックを「data-graphics」として hero/節の図版に使う。案 A の文法の一部として位置づける。

### 選定理由

案 A は「第三波が直した構成の上に、素材と奥行きを載せる」現実的な転換であり、direction B・既存契約・素材権利の全てと整合する。案 C の生成グラフィックは「素材がないページの逃げ道」として A に組み込む。案 B は思想の模倣に留まり、本サイトの言語と資産に合わない。

---

## 7. モーション設計原則（#1354 への実装要求）

本節は**設計要求**であり、実装基盤（ライブラリ・scroll 機構・view transitions の可否）は #1354 が調査・選定する。#1354 は本節の語彙を実装対象として読む。

### 7.1 モーションの階層（3 層）

| 層 | 対象 | 性質 | 例 |
|---|---|---|---|
| **ambient** | Melty idle loop、SiteMark の微動 | 常駐・情報を運ばない・reduced-motion で静止 | ペットの呼吸、ロゴの微細な傾き |
| **reveal** | 節/要素の出現 | scroll に連動・方向性を持つ・1 回限り | clip-path wipe、scaleX reveal、stagger entrance |
| **reaction** | hover/focus/状態変化 | ユーザー操作に即応・短い | カードの lift、リンクの underline slide、ボタンの fill |

**原則**: ambient は「生きている」証明、reveal は「構成の提示」、reaction は「操作の応答」。3 層を混ぜない（例: hover で大きく動くのは reaction の範囲を超える）。

### 7.2 reveal の choreography

- **方向性**: scroll 方向に整合する。下スクロールで入る要素は `translateY(+N)→0` + `opacity 0→1`、または `clip-path` の下向き wipe。右から入る要素は `translateX`。**ランダムな方向は使わない**。
- **duration / easing（初期値、#1354 で確定）**:
  - reveal: `600–900ms`、`cubic-bezier(0.22, 1, 0.36, 1)` 系（yell の 1.5s より短く、業務サイトのテンポに合わせる）
  - stagger: 兄弟要素は `40–80ms` 刻み、最大 5 要素まで
  - reaction: `150–300ms`、`ease-out`
- **実装形態**: CSS `clip-path` / `transform` / `opacity` を優先（合成のみ・layout を起こさない）。JS 駆動が必要な場合は `IntersectionObserver` + CSS class 付与。**framer-motion/GSAP の導入は #1354 の判断**（bundle budget・SSR との整合を評価）。
- **view transitions**: ページ遷移に View Transitions API が使えるかは #1354 で検証。使える場合も「同一要素の連続性」（例: portfolio カード→detail の cover）に限定し、全要素のスライドはしない。

### 7.3 reaction の文法

- **hover**: `transform: translateY(-2px)` または `scale(1.01)` + `border-color` 変化。`transition: 200ms ease`。
- **focus-visible**: 既存 `focusRing` を維持。モーションではなく可視性の契約。
- **リンク**: underline の `background-size` slide（左→右）。`text.accent` は ink のまま（色で示さない既存契約）。
- **カード/プレート**: hover で cover が `scale(1.02)` + overlay の `opacity` 変化。`object-fit: cover` の画像のみ。
- **Melty の reaction**: 現行の pose 遷移（scroll/pointer/drag）を維持しつつ、**look pose を「読者の注視点への誘導」として意味付け**する。新規の「クリックで反応」は追加しない（decorative 契約）。

### 7.4 reduced-motion / performance 契約（既存を継承・明確化）

- **resting document が情報を運ぶ。** 全ての reveal/reaction は「動かなくても意味が同じ」になるよう設計する。要素は初期状態で可視（`opacity:1`）か、JS が「動かす」class を付ける方式（no-JS/ reduced-motion では最初から可視）。
- **合成のみ。** `transform` / `opacity` / `clip-path` のみ。`width`/`height`/`top`/`left` のアニメーションは禁止。
- **sprite は `steps()` + committed strip。** Melty の既存方式（JS frame-step なし）を他の素材に拡張しない。新規スプライトが必要なら同じ build pipeline（`build-pet-sprites.mjs` 型）で生成する。
- **long-running animation は pause 可能。** 5 秒超の自動再生は WCAG 2.2.2 の対象。現状の idle loop は「ambient」として許容範囲だが、より長い loop を増やす場合は pause 手段を設ける。

### 7.5 ページ遷移

- **原則**: ページ遷移は「瞬時に切り替わる」ではなく「同じサイトの中の移動」として感じさせる。ただし全要素のスライドは避ける。
- **候補（#1354 で検証）**: View Transitions API で「cover/作品画像の連続性」を保つ（portfolio index → detail）。非対応ブラウザは通常遷移にフォールバック。
- **禁止**: ページ全体の fade/slide を全 route に一律適用すること。遷移モーションは「意味のある連続性」がある場合のみ。

---

## 8. 実装への橋渡し（#1355 プロトタイプへの入力）

#1355（代表画面プロトタイプ → 全ページ展開）への具体入力:

1. **プロトタイプ対象の推奨**: `/`（home）+ `/portfolio` の 2 面。理由: 素材（selected works cover・tool preview・Melty）が最も揃い、hero variant（media-band/evidence-split）と field band・motif cameo の全文法を試せる。
2. **検証すべき命題**: 「ファーストビューが視覚素材で支配される」「節が素材で遷移する」「モチーフが脇役として機能する」「reduced-motion で同じ情報が読める」の 4 点。
3. **素材の権利確認**: cover の `rights: "unrecorded"` をプロトタイプ前にレビュー（#1303 と連携）。tool preview・works 画像・Melty・SiteMark は権利明確で先行使用可。
4. **成果物**: before/after の first-view + full-page キャプチャ（`.tmp/1355-*`）、同一 art-director prompt での再レビュー、動画/GIF 証跡（#1355 の要件）。

---

## 9. Owner 判断が必要な点

1. **Melty のブランドモチーフ昇格の可否** — 現在は「寄り添うペット」。hero/節への cameo 配置を「ブランドモチーフ」として正式に位置づけるか。新規 pose（point/read/celebrate）の制作要不要。
2. **cover 素材の権利レビュー** — `rights: "unrecorded"` の 169 件を大面積使用する前に、どこまでを hero/field band に使うか。#1303 の品質パイプラインと連携。
3. **melting-face motif の採否** — コピー・アートワーク・公開面が全て未決。アートディレクションでは「保留・将来枠」としたが、owner が採用を決めれば第 2 モチーフとして組み込める。
4. **portrait 素材の有無** — `/about` の「人物像」を視覚化する portrait が存在するか。なければ SiteMark + 作品証拠で代替するか。
5. **生成グラフィックの優先度** — `/stack`/`/projects/dotfiles`/`/activity` の図版をデータ生成にするか、既存素材の切り出しで済ませるか。
6. **deco の量の上限** — §4.3 の「1 ビューポート 3 要素まで」を仮の上限としたが、owner の「かっこよさ」の感覚との整合はプロトタイプで確認が必要。

---

## 10. 参照

- `docs/visual/site-concept-2026.md` — サイト全体コンセプト（案 A 採用）
- `docs/visual/hero-protagonist-vocabulary.md` — 第三波 hero variant 語彙
- `docs/verification/design/site-audit-2026-11-28.md` — 全ページ監査
- `docs/adr/ADR-0022-editorial-composition-contract.md` / `ADR-0023` / `ADR-0028`
- `docs/brand/melting-face.md` — melting-face motif の未決事項
- `docs/domain/pet-companion.md` / `docs/verification/legal/pet-melty-rights-review.md` — Melty の権利と契約
- `src/editorial/tokens.ts` / `semantic-tokens.ts` — direction B token
- `src/editorial/hero/vocabulary.ts` — hero variant 定義
- `src/editorial/reduced-motion.ts` — モーション契約
- `quality/composition-contract.json` / `docs/visual/composition-principles.md` — 構成 lint
- Issue #1354（モーション基盤）/ #1355（プロトタイプ）/ #1303（cover 品質）/ #1304（作品メタデータ）
