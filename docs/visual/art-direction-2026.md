# アートディレクション正本 — visual-material & graphic-led（Issue #1363 / Epic #1266 第四波）

日付: 2026-11-29 / 前提: `site-concept-2026.md`、`hero-protagonist-vocabulary.md`（第三波・hero variant 語彙）、ADR-0022/0023/0028、`tokens.ts` / `semantic-tokens.ts`（direction B: MONOCHROME/SIGNAL）

## 改訂履歴

- **v1（Issue #1353 / PR #1357）**: 初版。素材棚卸し・ブランドモチーフ・色面/装飾/モーションの文法を「これから作るものの上限」として先に固定した。
- **v2（Issue #1363、本版）**: owner review の指摘を反映。v1 は**探索（exploration）の前に制約を固定しすぎていた** —— deco 要素数の上限、3 層モーションを唯一の語彙とする構造、Melty を「小さな装飾 cameo」に限定する規則、ゼロ依存モーションへの事前バイアス。これらは「悪いルール」ではないが、**探索の前に置くべきではない**。本版では:
  1. 制約を**評価基準（evaluation criteria）**へ転換し、適用タイミングを「複数案の探索・比較の後」とする（§5）。
  2. 表現空間を明示的に拡張する —— 既存素材の再配置だけでなく、作品からのキービジュアル構成・新規制作グラフィック・Melty の pose/action/アニメーション制作・タイポグラフィの図像化・動画素材・生成的構成を全て候補に含める（§4）。
  3. モーションの設計空間を拡張し、scroll-linked な構図変化・レイヤー間パララックス・素材切替・主役の節間ハンドオフ・キャラクター演技・節を跨ぐシーケンスを正当な候補とする。基盤が不足する場合は**選ぶべき機構を明記**し、ゼロ依存に事前限定しない（§7）。
  4. **表現探索プロトコル**を追加 —— flagship ページごとに構造的に異なる 2–3 案を制作し、still + video の比較証跡を選定根拠とする（§6）。
- 補足: PR #1362（#1355 プロトタイプ）は**基盤トライアルとしてのみ受理**された。media-band ヒーロー + scroll reveal という具体的デザインは本正本の表現を規定しない。参考にするのは `data-motion` 2 層契約・IO + class の reveal 機構・証跡パイプライン（Playwright `recordVideo` + ffmpeg）といった**インフラ面の実績**のみである。

---

## 0. なぜ第四波か — 第三波の不受入からの再解釈

第三波（#1338–#1342）は「入口構成の語彙」を hero variant として実装し、`data-hero` 契約（CL-14）まで機械化した。しかし第一画面は依然として**テキスト主体のまま**だった。原因は hero の構文ではなく、サイト全体の表現層にある:

- **素材が「サムネイル」としてしか使われていない。** R2 の cover 169 件・tool preview 15 件・github-profile works 画像という実素材の蓄積があるのに、描画はほぼ一覧カード内の小さな画像に留まる。
- **装飾の文法が未整備。** 色面は `accent.field.*`（分類 tone）に限定され、グリッドを横断する図版・地の反転・重なり合う素材層という「graphic な構図」の語彙が未定義だった。
- **モーションが「抑制」のみ設計されている。** `reduced-motion.ts` の契約（resting document が情報を運ぶ）は正しいが、**動かす側の設計**——何を・いつ・どの方向に・どの素材で動かすか——が未定義。結果としてページは静止した紙面に見える。

したがって第四波の要求は「hero を更に変える」ではなく、**アートディレクションの転換**である: text-led screen から **visual-material-and-graphic-led** へ。参考サイト https://www.yell-movie2024.com/ （劇場アニメ『ユエル！』プロモーションサイト）から抽出した設計思想を、本サイト固有の素材と言語に翻訳する。

本書は正本である。ただし v2 以降、本書の役割は「答えを先に決める」ことではなく、**素材の事実・権利の制約・アクセシビリティの床・評価の物差しを固定し、その内側で表現を探索する枠組み**である。実装の正本はコードであり、モーションの**実装基盤**（ライブラリ選定・scroll 機構・view transitions）は #1354 の監査（`docs/verification/design/1354-motion-infra-audit.md`）と #1362 の基盤トライアルが土台を提供する。§7 はその上で「どんなモーションが正当な候補か」「基盤が足りないとき何を選ぶべきか」を定める。

---

## 1. 参考サイト分析 — yell-movie2024.com の設計思想

模倣ではなく思想の抽出。観測は HTML/CSS 実体（`curl` によるマークアップ・スタイルシート解析）と公開テキストに基づく。

### 1.1 観測された構造

- **単一ページ・アンカー scroll 物語。** `#trailer #introduction #story #character #staff-cast #ticket` の 6 節が縦 scroll で連続し、ナビは全てページ内アンカー。冒頭に「SCROLL」cue と「LISTEN ON」（Apple Music / Spotify）導線。
- **ファーストビューは 100% ビジュアル。** `mainvisual` は `img_mainvisual_2.png`（キービジュアル）+ `deco_mainvisual_2.png`（別レイヤーの装飾画）+ `mainvisual-Brush`（筆致テクスチャの overlay）+ ロゴ + キャッチの重層構造。テキストは画像に重ねるキャプションに過ぎない。
- **見出し・キャッチ自体が画像。** `ttl_*.png`（節タイトル）、`txt_introduction_catch_top/bottom.png`（導入部のコピー）がラスター資産。書体の権威をデザイン側に委ね、DOM テキストに依存しない。
- **deco レイヤーが第一級。** CSS に `deco-*` クラスが 14 種・103 箇所。リボン PNG・三角形などを `position:absolute` で viewport 端から bleed させ、`rotate` / `blur` / `pointer-events:none` で「紙の外にはみ出す図案」として機能させる。
- **節ごとの色面とフレーミング。** `#character` はキャラごとに `bg_character_*.png`（地）+ `img_character_*.png`（肖像）を差し替える SELECT UI。`#story` は `img_story_top.png` / `img_story_bottom.png` で節の**出入口を挿絵が挟む**。基調は深い紺 `#11172a` の色面に amber `#ffb300` と cyan `#03d6d6` の accent、クリーム tint `#fff0cd` の階調。
- **証拠はカルーセル。** TRAILER は Swiper + `thumb_01..14` のサムネイル列。キャラ紹介も SELECT + PREV/NEXT。
- **モーションは方向性を持つ。** `clip-path` 0.6s の wipe、`scaleX(0)→scaleX(1)` の方向付き reveal（`transform-origin: top left/right` で左右を使い分け）、1.5s の opacity+transform 連続 entrance（0.4s stagger）、deco の blur→sharp 出現、8 箇所の parallax、hover は 0.3s の opacity/transform。
- **スポンサーも視覚素材。** footer は `bnr_*.png` 22 点のロゴ帯——パートナー紹介さえ面として設計されている。

### 1.2 抽出した設計原則（look ではなく思想）

| # | 原則 | yell での実装 | my-web-2026 への翻訳 |
|---|---|---|---|
| P1 | **第一画面の主役はアートワーク。コピーはキャプション** | mainvisual 3 層 + 最小限のテキスト | hero variant の `media-band`/`evidence-split` を「媒体が面積を支配する」方向へ強化。テキストは媒体に重ねるラベルへ格下げ |
| P2 | **全ての節が視覚の主役を持つ** | 各節に専用画像・色面・カルーセル | 「テキストだけの節」をなくす。ただし「主役」の定義は素材・図版・タイポグラフィ・モーションのいずれでもよい（§5 の評価基準で判定） |
| P3 | **装飾は文法を持つシステム** | deco-* 14 種の再利用可能レイヤー | 「deco grammar」を**候補の一つ**として定義する。ページごとの寄せ集めではなく再利用可能な部品にする発想は有効だが、語彙の種類・量は探索後に評価する |
| P4 | **色面は意味を持つ** | 節/キャラごとの地と accent | 既存 `accent.field.*`（分類 tone）を維持しつつ、**全幅の色面帯**と**地の反転**を構図語彙の候補に追加 |
| P5 | **節は素材で遷移する** | story top/bottom 挿絵、色面の切替 | whitespace だけでなく「媒体のフレーム」「tone の反転」「モチーフの横断」「モーションによる構図の遷移」で節間を接続 |
| P6 | **reveal は方向とリズムを持つ** | clip-path/scaleX wipe、stagger entrance | scroll 方向に整合した directional wipe + 要素 stagger。hover は短い（0.3s 系）状態変化 |
| P7 | **奥行きはレイヤーで作る** | 背景画 → deco → 前景の重なり | 「地 → 中景 → 前景」の重なりによる奥行きは有力な候補。ただしレイヤー数・役割は案ごとに決める（§7.2） |
| P8 | **証拠を imagery として扱う** | サムネイル列・KV・場面写真 | cover・tool preview・works 画像・keyboard 図を「一覧の小画像」ではなく**面積を持つ証拠**として再配置 |

### 1.3 明示的に採用しないもの（思想レベルの除外）

- **1 ページ完結の scroll 物語にはしない。** 本サイトは複数 route の IA を持ち、各ページの目的が異なる。scroll 演出は「ページ内の節遷移」に限定する。
- **サイトの視覚言語そのものの置き換えはしない。** direction B（MONOCHROME/SIGNAL、色は分類層のみ）は owner が選択した言語であり、アートディレクションはその**内側で**素材・奥行き・モーションを増やす。ただし「内側」の解釈範囲は探索案の中で検証する（§6 の評価基準 E-3 参照）。

v1 がここに置いていた「見出し・キャッチの画像化は採用しない」「deco の量に上限を持つ」は**撤回する**。画像化タイポグラフィは「アクセシブルな代替（DOM テキスト / visually-hidden テキスト / alt）が存在する場合」に限り正当な候補となり（§4.4）、deco の量は上限ではなく評価基準で判定する（§5.2）。

---

## 2. 素材棚卸し（全ビジュアル素材の監査）

実ファイル・スナップショット・コードを横断した棚卸し。**画質の目視評価は本環境では画像を直接描画できないため、メタデータ・生成経路・用途実績に基づく**（個別画質の確認は探索プロトコルの still 証跡で実施する）。

### 2.1 ラスター素材（committed / 配信済み）

| 素材 | 実体 | 規模 | 品質評価（メタデータ・経路ベース） | 使い道の候補 |
|---|---|---|---|---|
| **Portfolio covers / media** | R2 `portfolio/<slug>/<slug>/media_*`、`rebuildup.dev/media/<key>` 経由配信（`src/http/media`） | **169 media entries / 39 projects に cover あり**（全 74 件中）。png/webp 混在。`vlcsnap`・`videoframe_*`・`pages-to-jpg`・写真系の混合 | スクリーンショット・動画フレーム・写真が混在し画質は不均一。多くは機能的証拠であり「キービジュアル」級ではない。`rights: "unrecorded"` が全件 — **大面積使用前に権利レビューが前提**（#1303 の品質パイプライン対象） | selected works の大判プレート、project detail の hero 帯、facet section の代表画像、home の証拠帯、**作品素材からのキービジュアル再構成（§4.1）** |
| **Tool preview captures** | `public/tool-previews/*.webp` 15 点（prototype, readmark, color-palette, qr-generator, text-counter, sequential-png-preview, svg2tsx, business-mail-block, ae-expression, pomodoro, pi-game, fillgen, code-type-p5, history-quiz, mic-level） | 各 1200×669 webp。`scripts/capture-tool-previews.mjs` が `/tools/<slug>` iframe を 1440×900 Chromium で撮影した committed artefact | **全ツールを網羅した統一条件のキャプチャ**で、画面としての完成度が高い。tool index のカード画像として既に使用中だが、hero 帯・横断ギャラリー・広告ユニットにも展開可能（`src/home/ads` が既に利用） | `/tools` index の media-band 主役、home explore のツール帯、OG/ソーシャルカードの素材、各 tool detail の文脈画像、**モーション素材としての screen-recording 再取得（§4.5）** |
| **GitHub profile works 画像** | `public/github-profile/works/{multislicer,pomodoroom,kosen-fes-2025,my-web-2025,seishun}.webp` + `showcase.webp`/`showcase-light.webp`/`reel.webp` | 6 works + showcase 2 + reel 1。ADR-0025 `works.json` manifest から生成 | **owner が選定した代表作のみ**で、品質管理された少数精鋭。静止画 webp で統一 | home/portfolio の selected works と役割が近い「第二のキュレーション層」として、about/now の文脈画像や OG に使用可能 |
| **Melty スプライト** | `public/pets/melty/*.webp` 8 strip | idle 6f(1152×208) / wave 4f / run-left・right 各8f(1536×208) / look 4方向 各1f。`scripts/build-pet-sprites.mjs` で spritesheet から生成 | **サイト唯一の真のアニメーション素材**。フレーム strips + CSS `steps()` で再生。権利は owner attestation 済み（`pet-melty-rights-review.md`） | §3 のブランドモチーフ候補の一つ。**新規 pose/action の制作（§4.3）は第一級の選択肢**であり、脇役 cameo に限定しない |
| **OG / share / fixture** | `public/og/default-card.png`、`public/share/procon2026/`（index.html + assets 一式）、`public/fixtures/*.png`、`public/icons/*` | og 1 点、procon2026 は自己完結バンドル（画像・PDF・font 含む） | procon2026 は「ヘキサうどん競技仕様ガイド」の share 用静的サイト。fixture は CLS 検証用 | OG カードの差分展開、share 面のビジュアル言語参照 |
| **docs/verification/media** | `image-pipeline-compare.webp` | 画像パイプライン比較の検証 artefact | 比較資料でありサイト素材ではない | なし（記録） |

### 2.2 動的・生成可能なビジュアル

| 素材 | 実体 | 使い道の候補 |
|---|---|---|
| **Keyboard diagram** | `src/keyboard/components/KeyboardDiagram.tsx` — key-map データから位置グリッドをパラメトリック生成。`poster` mode で非対話の大判図版として既に使用可 | `/keyboard` の hero 主役（実装済み #1341）。**「データが図になる」文法の実例**として、他ページへの図版生成の参照実装 |
| **Material Symbols** | `material-symbol-paths.ts` / `material-symbol-tool-paths.ts` — Apache-2.0 の outline glyph path データを inline SVG で描画（`MaterialSymbol.tsx`） | アイコン文法の正本。**大判グリフ・幾何学モチーフ**の素材 |
| **SiteMark（samuido icon）** | `src/home/mark.tsx` — my-web-2025 から移植した owner アイコンの SVG（viewBox 840×570、#ffd627 + 白 + 黒の 4 path） | **ブランドモチーフの原型**（§3）。現状は home h1 のみ。palette は verbatim 維持の契約あり |
| **Melting-face motif** | `src/personal/melting-face/MeltingFace.tsx` — 361℃ → 『時間を溶かしています』 → melting face → SNS アイコンの連鎖。drip アニメーション（CSS）+ placeholder mark | **未決着の第 2 モチーフ候補**。コピー採否・公開 surface が owner 判断待ち（`docs/brand/melting-face.md` §未確認） |
| **Emoji catalog** | `src/reactions/emoji-catalog.ts` — D1 backed の unicode 絵文字（slug→codepoint）。home reactions widget が消費 | ユーザー生成の反応でありブランド装飾ではない。deco への転用はしない（意味を持つ絵文字と装飾の混同を避ける） |
| **StateMark / error-states / social-card** | `StateMark.tsx`（状態の silhouette）、`error-states/`、`social-card/card.ts`（OG 生成） | 状態表現・OG の既存図像文法。機能素材 |
| **書体** | self-hosted: Noto Sans JP（japanese/latin/cyrillic/vietnamese 各 weight）+ Zen Kaku Gothic New。`JetBrains Mono` は token 宣言のみで **woff2 未同梱**（ui-monospace fallback） | display tier（4xl=64px）の Zen Kaku が「組版を図像にする」主戦力。mono の実体がない点は inventory の gap であり、**mono 表現を主役にする案を選ぶ場合はフォント同梱が前提条件**になる |
| **生成グラフィック（未実装・候補）** | commit 履歴・keymap・facet・カラーパレット等の**データ由来の SVG/canvas 図版** | §4.6 の中核候補。素材が薄いページの「図版の主役」をデータから生成する余地 |
| **新規制作素材（未制作・候補）** | Melty 新規 pose/action、作品由来の再構成アートワーク、動画/screen-recording クリップ、タイポグラフィ図像化アセット | §4 で候補として列挙。制作可否・工数は owner 判断（§9） |

### 2.3 棚卸しの結論（事実として保持するもの）

1. **素材は「ある」。問題は配置と権利。** cover 169 件・tool preview 15 点・works 画像という揃った蓄積に対し、画面では小さなサムネイルに留まっている。
2. **アニメーション素材は Melty のみ**だが、これは「現状の事実」であり「上限」ではない。新規 pose/action/動画素材の制作は探索案の選択肢に含める（§4.3/§4.5）。
3. **cover の `rights: "unrecorded"` は制約。** 大面積・hero 使用の前に権利レビューが必要（#1303 と連携）。tool preview・works 画像・Melty・SiteMark は権利が明確で、**まずこれらを主素材にする**。ただし「unrecorded の cover を一切使わない」は v1 の暫定判断であり、レビュー済みのものから順次解放する運用とする。
4. **「データが図になる」文法が既にある。** keyboard diagram・Material Symbols・SiteMark がその実例。生成グラフィックはこの延長線上の候補。

---

## 3. ブランドモチーフ候補

### 3.1 現状のモチーフ資産

サイトには既に**3 つのモチーフ候補**が存在する:

| モチーフ | 実体 | 状態 | 役割の候補 |
|---|---|---|---|
| **SiteMark / samuido icon** | `src/home/mark.tsx` の SVG。owner のアイコン（my-web-2025 から移植、palette verbatim 契約） | home h1 で使用中。**アイデンティティ資産**として確立 | ブランドの顔。静止画だが形が単純（4 path）で変形・発色の余地がある |
| **Melty** | `public/pets/melty/` 8 strip。idle/wave/run×2/look×4 の pose と locomotion | ページ全体の浮遊オーバーレイ（`PetSprite`）として出荷済み。権利 attestation 済み | **唯一の動くキャラクター**。現在は「寄り添うペット」。**ブランドモチーフ・ヒーロー主役・演技する登場人物のいずれにもなりうる**（§4.3） |
| **Melting-face** | `src/personal/melting-face/`。361℃ → 『時間を溶かしています』の連鎖 | placeholder のみ。コピー・アートワーク・公開面が全て未決 | **保留**。owner が採用を決めるまで主役にはしない |

### 3.2 モチーフの使い方は案ごとに決める

v1 は「SiteMark を顔、Melty を身体、Material Symbols を文法」の 3 層を**既定の統合ルール**として提示した。v2 ではこれを**一つの有力な組み合わせ案**に格下げし、以下を明示する:

- **Melty は脇役 cameo に限定しない。** 新規 pose/action の制作を含め、ページの主役・節の語り部・スクロールに反応する演技者としての使用は第一級の候補（§4.3）。「1 画面 1 体」のような配置制限は §5.2 の評価基準で判定する heuristic であり、絶対の法則ではない。
- **SiteMark の役割も固定しない。** 署名・ヒーローの一部・地の図案・OG 主役など、案ごとに試す。
- **モチーフの統合ルール（v1 §3.3 の継承・緩和版）**:
  1. モチーフは**装飾として情報を運ばない**（`aria-hidden` / decorative）。意味を持つ表示は DOM テキストが担う —— これは a11y の床であり緩めない。
  2. **reduced-motion で resting state に落ちる。** 動きが止まっても情報が同じであることは a11y の床（§5.3）。
  3. palette verbatim を守る（SiteMark の recolor 禁止）。代わりに配置する面の ink を選ぶ。
  4. 「1 画面 1 主役」は**heuristic**。モチーフ・媒体・タイポグラフィの主役が同居する案は、評価基準（§5.2 の E-2 認知負荷）で判定する。

---

## 4. 表現空間 — 何を作れるか

v1 は「既存素材の再配置」が暗黙の前提だった。v2 では**表現の材料空間を明示的に列挙**し、探索案はこの空間から自由に組み合わせる。

### 4.1 作品そのものから作るキービジュアル（作品由来アートワーク）

cover・tool preview・works 画像は「そのまま置く」だけでなく、**作品の構成要素から新しい絵を作る**素材である:

- 複数 cover のコラージュ・グリッド断片化・大判トリミング・色抽出による再構成
- tool preview の UI 要素（ウィンドウ枠・ボタン・タイポ）の切り出しによる「UI 文法」の図像化
- works.json のメタデータ（年代・技術・facet）を図版のラベルとして組み込むデータ・アートワーク
- cover 群のモンタージュをスクロール連動で「めくる」「重ねる」構成

権利上の注意: 再構成しても元素材の権利状態は変わらない。unrecorded の cover を使う案は §2.3 のレビュー前提を引き継ぐ。

### 4.2 新規制作グラフィック

ラスタ素材がない・既存素材では表現が足りない場合、**アセットを新規制作する**ことは正当な選択肢:

- hero/節の専用キービジュアル（静止画・アニメーション付き SVG/Lottie 的な軽量モーション）
- deco モチーフの描き起こし（bleed する図形・筆致・幾何パターン）
- タイポグラフィを図像化したアセット（§4.4）
- ページ/節ごとの「絵」となる挿絵的グラフィック

制作手段は owner のリソースに依存する（AI 生成・手描き・既存ツール出力の再編集など）。**工数・権利・一貫性の評価は §5 の基準で行い、事前に禁止しない**。

### 4.3 Melty の pose / action / アニメーション制作

Melty は「現在ある 8 strip の再配置」だけでなく、**新しい演技を制作する対象**である:

- **新規静止 pose**: point（指差し）/ read（読む）/ celebrate（完成）/ sleep（休止）等 —— v1 で挙げた候補を継承
- **新規 locomotion / action**: ジャンプ、登場、モノを持つ、画面端との往復など、スクロールや節遷移に同期する動き
- **アニメーションの質の向上**: 現行 strip は CSS `steps()` のコマ送り。より滑らかな動き（補間・パララックス・多重レイヤーのずれ）が必要なら、制作パイプライン（`build-pet-sprites.mjs` 型）の拡張か、別フォーマット（video/webm・Lottie・CSS transform 合成）の選択になる —— **どれを選ぶかはモーション案の要求から逆算する**（§7.3）
- **役割の昇格**: hero の主役、節の語り部（例: 「次の節へ進む」誘導）、スクロールに応じて位置・表情・動きを変える演技者、複数節を跨いで状態を引き継ぐキャラクター（§7.1 の protagonist hand-off）

制作は owner 判断（§9-1）。ただし**探索案の中で「Melty を主役にする案」を 1 つは試すことを推奨**する —— 脇役としての使い方しか検証しないと、モチーフとしての可能性を測れない。

### 4.4 タイポグラフィ・-as-image（図像化タイポグラフィ）

v1 は「見出しの画像化は a11y を壊す」として全面禁止した。v2 では条件付きで候補に戻す:

- **採用条件**: 同一テキストの DOM 実装（または visually-hidden テキスト + aria-label）が存在し、読み上げ・コピー・SEO・i18n が損なわれないこと。装飾的なタイポ図像（節タイトルの装飾版、ヒーローキャッチの図像版）は「見た目のレイヤー」として重ね、意味は DOM が担う。
- **候補**: Zen Kaku Gothic / Noto Sans JP の weight・サイズ・トラッキングを振った display タイポの図像化、欧文 display の大判配置、和文の縦組・変形。
- **mono フォント gap**: JetBrains Mono の woff2 が未同梱のため、mono 書体を主役にする案はフォント同梱を前提条件とする（§2.2）。

### 4.5 動画・スクリーンレコーディング素材

- **既存の動く証拠**: `vlcsnap`・`videoframe_*` 系の cover は動画由来。`public/share/procon2026/` は自己完結のリッチな静的体験。
- **新規取得の候補**: `/tools/*` の実操作を screen-recording した短いクリップ（hero 帯・tool detail の証拠・OG 動画化）。tool preview capture と同じ Playwright 構成で拡張可能（`recordVideo` + ffmpeg、#1354 監査 §5）。
- **埋め込みの制約**: `check-a11y-video-caption.mjs` が `<video autoplay>` を拒否し、reduced-motion 契約もある。動画を使う案は**ポスター + 明示再生**または muted loop の reduced-motion opt-out 設計が前提（§7.4）。
- **軽量化**: webm/mp4 の容量・モバイル回線を考慮し、hover/scroll での `preload="none"` 静止扱いも選択肢。

### 4.6 生成的構成（generative compositions）

データ・乱数・ユーザー入力から**その場で構図を生成する**候補:

- commit 履歴・activity・stack 工程・カラーパレット・keymap からの SVG/canvas 図版（keyboard diagram の延長）
- seed 固定の generative パターンを deco/背景に使う（毎回同じ = SSR と整合、毎回変わる = mount 後生成）
- ユーザーのスクロール位置・viewport・時刻に応じて構図自体が変わる generative hero
- 訪問ごとに変わる「その日の一枚」（activity データ由来）

SSR との整合（初期 HTML とクライアント生成の一致）と reduced-motion 時の静止版は設計時に必須検討事項。実装コストは案ごとに見積もる。

### 4.7 表現空間のまとめ

| 材料 | 既存で使える | 新規制作が必要 | 主な制約 |
|---|---|---|---|
| 既存ラスター素材の再配置 | ✅ | — | cover 権利レビュー |
| 作品由来アートワークの再構成 | △（要加工） | 加工パイプライン | 同上 + 画質不均一 |
| 新規グラフィック制作 | — | ✅ | 工数・権利・一貫性 |
| Melty 新規 pose/action | — | ✅（制作 Issue） | owner 承認・制作工数 |
| タイポグラフィ図像化 | △（フォント・DOM 代替が前提） | アセット化 | a11y 代替必須 |
| 動画/screen-recording | △（既存 cover の動画由来分） | ✅（撮影・編集） | a11y・容量・reduced-motion |
| 生成的構成 | △（keyboard diagram 等の先例） | ✅（実装） | SSR 整合・コスト |

### 4.8 構図語彙の候補（非拘束の部品表）

v1 §4 が定義した以下の語彙は**有力な候補として残す**が、採用数・配置・上限は案ごとに決める。ここにない語彙を発明してもよい。

- **色面の文法（候補）**: `accent.field.<facet>` の全幅/大判 color band、`bg.inverse` の地の反転、`bg.subtle` の sunken well、`border.strong` の hairline rule、`accent.category.*` の小さな分類 mark。新しい色は増やさないのが direction B の既定だが、逸脱案は E-3 で検証する。
- **deco の文法（候補）**: bleed shape（viewport 端から bleed する図形）、motif cameo（モチーフが節の脇に「顔を出す」）、rule ornament（罫線・index の幾何学的配置）、media plate（額縁に入れた媒体）。v1 の「1 ビューポート 3 要素まで」は撤回 —— 量は E-2 で評価する。
- **レイヤーの文法（候補）**: 「地（ground/色面）→ 中景（媒体・図版）→ 前景（モチーフ・deco がグリッドを横断）」は有力な既定。レイヤー数・役割・境界の動的変化は案ごと。
- **グリッド横断の構図（候補）**: hero の非対称（copy 4–5 track + media 7–8 track）、`Breakout` による viewport bleed、節先頭のフレーミング要素。12-track grid は内容の座標系であり、deco/モチーフ/モーションはその外にはみ出してよい。

### 4.9 ページ別の出発点メモ（非拘束）

v1 §5 のページ別表は「各ページの目的と主素材の対応」として有用なので、**拘束力のない出発点**として残す。実際の主役・構図・モーションは §6 の探索で決める。

| route | ページの目的 | 主素材の候補 | 補足 |
|---|---|---|---|
| `/` | positioning + selected works 導線 | selected works cover、tool preview、Melty、SiteMark | 全モチーフ・素材・モーションの統合検証面 |
| `/portfolio` | selected works の大媒体 | cover 169 件、facet field band | 「作品集の展覧会」方向が有力だが、生成図版・タイポ主役の案もありうる |
| `/portfolio/$slug` | case study media-led | その作品の media 全点 | 既に media-led。節の切れ目の表現は探索対象 |
| `/about` | 人物像の narrative | SiteMark、作品 cover、Melty、portrait（あれば） | portrait がなければ複数素材の組合せで検討 |
| `/now` | 進行中作品の roster | 進行中作品の cover/thumbnail | data-led に媒体を添える方向が有力 |
| `/stack` | 工程の物語 | 生成グラフィック、keyboard diagram 的図版 | spec dump を畳み図版主役にする案が有力 |
| `/activity` | 編集された活動記録 | media thumbs、生成図版、generative motion | 年別 timeline + 媒体導線 |
| `/tools` | tool 群の媒体カタログ | tool preview 15 点 | preview を hero 帯と一覧の主役にする案が有力。動画素材の候補面 |
| `/keyboard` | keyboard 図 | KeyboardDiagram poster | 図版が hero 主役（実装済み）。モーション・構図の発展余地 |
| `/projects/dotfiles` | プロジェクト固有図版 | dotfiles の visual anchor（要検討） | screenshot・構造図・生成図版のいずれか |
| `/contact` `/links` `/commission` `/design-system` | 接続・一覧・受付・仕様 | SiteMark、field band、最小限の図版 | 目的が明確なページは装飾を抑える判断もありうる（E-2 で評価） |

---

## 5. 制約の再定義 — 上限ではなく評価基準

v1 の「deco 1 ビューポート 3 要素まで」「3 層モーションのみ」「Melty は cameo のみ」「ゼロ依存モーション」を**撤回**し、以下の**評価基準**に置き換える。これらは探索案を**却下するためではなく、比較して選ぶための物差し**であり、適用は常に探索（§6）の後である。

### 5.1 探索前に固定するもの（変えない床）

以下は表現の自由度に関わらず守る。これは「表現を狭める制約」ではなく「壊してはいけない契約」:

- **a11y の床**: resting document が情報を運ぶ。reduced-motion で全ての動きが resting state に落ち、意味が変わらない。装飾は `aria-hidden`。動画の autoplay 禁止と caption/reduced-motion 対応。
- **権利の床**: `rights: "unrecorded"` の素材は大面積使用前にレビュー。Melty・SiteMark・tool preview・works 画像は権利明確。
- **direction B の床（暫定）**: mono ground + field tone + ink accent の言語は owner が選択したもの。ただし「色を分類層のみに限定するか」「deco に色を許すか」は案ごとに検証し、owner が判断する（§5.2 E-3）。
- **意味と装飾の分離**: 情報を運ぶものは DOM/テキスト、装飾は decorative。混同は a11y・SEO・copy gate の破壊。

### 5.2 探索後に適用する評価基準

各案（still + video 証跡つき）を以下で採点・比較する。**基準は絶対の上限ではなく、案間の相対比較と owner 判断の材料**である:

| # | 基準 | 問い |
|---|---|---|
| E-1 | **第一印象の主役性** | first-view だけを見て「このページの主役は何か」が視覚的に判別できるか。テキストだけの画面になっていないか |
| E-2 | **認知負荷** | 装飾・モーション・素材の量は、ページの目的（読む・比較する・操作する）を助けているか、妨げているか。「多い/少ない」の絶対値ではなく、**目的に対する過不足**で判定 |
| E-3 | **言語の一貫性** | direction B（mono/field/ink）および editorial の文法と矛盾しないか。逸脱する場合、それは「言語の拡張」として owner が承認できるだけの強度と必然性があるか |
| E-4 | **素材の誠実さ** | 使う素材は「その作品・その人の証拠」になっているか。無関係な賑やかし・意味のない generative パターンになっていないか |
| E-5 | **モーションの意味** | 動きは状態変化・因果・空間的連続性・attention のいずれかの意味を運んでいるか。それとも「動いているだけ」か（`motion-system` Skill の Motion Gate に準拠） |
| E-6 | **実装可能性** | 必要な機構（IO、scroll-timeline、ライブラリ、新規アセット制作）が #1354 の監査と現実的な工数の範囲にあるか。**不足する機構は「選ぶべきもの」として明記し、コストを見積もって比較する**（§7.3） |
| E-7 | **a11y / performance** | reduced-motion で同じ情報が読めるか。CLS・コントラスト・動画の扱いは契約を満たすか |

### 5.3 v1 の具体的制約の処遇

| v1 の制約 | v2 での扱い |
|---|---|
| deco 1 ビューポート 3 要素まで | **撤回**。量は E-2 で評価。deco grammar（bleed shape / motif cameo / rule ornament / media plate）の**種類の整理**は候補語彙として残すが、採用数・配置は案ごと |
| 3 層モーション（ambient/reveal/reaction）を唯一の語彙とする | **緩和**。3 層は有用な分類として残すが、scroll-linked 構図変化・parallax・素材切替・hand-off・演技・節間シーケンスを追加候補とする（§7.1）。層の混在も案の一部として許容 |
| Melty は常に脇役・1 画面 1 体 | **撤回**。主役・語り部・演技者としての使用を第一級候補に（§4.3）。「1 画面 1 主役」は E-2 の heuristic |
| ゼロ依存モーション（CSS + IO のみ） | **撤回**。#1354 の監査が示す通り依存ゼロで多くは賄えるが、scroll-linked な構図変化や複雑なシーケンスには scroll-driven animations・軽量ライブラリ・新規 JS 機構が必要になりうる。**必要な機構を選択肢として明記し、コストと引き換えに採用を判断する**（§7.3） |
| 見出し・キャッチの画像化禁止 | **条件付き採用に変更**（§4.4）。DOM/aria の代替があれば正当な候補 |
| 「テキストだけの節」をなくす | **維持**。ただし「視覚の主役」の定義を素材・図版・タイポ・モーションに拡張（§1.2 P2） |

---

## 6. 表現探索プロトコル（EXPRESSIONS EXPLORATION）

v1 は案 A/B/C の比較で「採用」を先に決めていた。v2 では**選定を探索の後に置く**ため、以下のプロトコルを全 flagship ページに適用する。

### 6.1 対象ページ

「flagship」= アートディレクションの効果を最も検証すべきページ。初期対象:

- `/`（home）— 全モチーフ・素材・モーションの統合面
- `/portfolio` — cover 素材の主戦場
- `/tools` — tool preview 15 点の媒体カタログ
- `/keyboard` または `/projects/dotfiles` — 生成図版・固有ビジュアルの検証

（最終的な対象と優先度は owner が決める。§9）

### 6.2 各ページで作るもの

各 flagship ページについて、**構造的に異なる 2–3 案**を制作する。「異なる」の定義:

- **主役が違う**（例: 作品 cover 主役 vs Melty 主役 vs タイポグラフィ主役 vs 生成図版主役）
- **構図が違う**（例: media-band 型 vs poster 型 vs field-tone 型 vs 全画面スクロール物語型）
- **モーションの性格が違う**（例: 静かな reveal のみ vs scroll-linked 構図変化 vs キャラクター演技あり vs 素材切替シーケンス）

案は §4 の表現空間と §7 のモーション空間から自由に組み合わせる。**既存素材の再配置だけに留まらず、新規制作・生成・動画を含む案を最低 1 つは含める**ことを推奨する（そうしないと表現空間の拡張を検証できない）。

### 6.3 成果物と選定根拠

各案について以下を揃える:

- **still 証跡**: first-view / mid / bottom（desktop + mobile、light + dark）
- **video 証跡**: load → scroll → 主要なモーション（Playwright `recordVideo` + ffmpeg、#1354 監査 §5 のパイプライン。PR #1362 が基盤トライアルとして実績を示した）
- **reduced-motion 版**: `prefers-reduced-motion: reduce` での静止状態
- **評価シート**: §5.2 の E-1〜E-7 に対する自己評価 + still/video へのリンク

**選定は still + video の比較を根拠に owner が行う。** エージェントは評価シートと証跡を揃えるところまでが責務であり、最終的な「かっこよさ」の判断は owner に委ねる。

### 6.4 探索の記録

採用案だけでなく**不採用案も記録に残す**（`.tmp/` または `docs/verification/design/`）。「なぜその案を捨てたか」は次のページの探索を速くする。同じ構造的選択を全ページに一律適用しない —— ページの目的が主役を決める（§1.2 P2 / hero-protagonist-vocabulary の継承）。

---

## 7. モーション設計空間

本節は**設計要求と候補の列挙**であり、実装基盤は #1354 の監査と #1362 のトライアルが土台を提供する。v1 の「3 層のみ・ゼロ依存」を撤回し、**正当なモーション候補の空間**を定義する。

### 7.1 モーション候補の空間

以下は全て正当な候補。案ごとに組み合わせ・取捨選択する:

| 候補 | 内容 | 例 |
|---|---|---|
| **ambient** | 常駐・情報を運ばない微動 | Melty idle loop、SiteMark の微動、背景図形の呼吸 |
| **reveal** | scroll/viewport 進入に連動した出現 | directional wipe、clip-path、stagger entrance、scale/translate の立ち上がり |
| **reaction** | ユーザー操作への即応 | hover lift、focus 表現、ボタンの fill、カードの反応 |
| **scroll-linked 構図変化** | scroll 位置に連動して構図自体が変わる | hero の copy がスクロールで退き媒体が拡大、色面が反転、レイアウトが再配置 |
| **inter-layer parallax / 相対移動** | レイヤー間の速度差・ずれ | 背景の図形が遅れて動く、前景の deco が本文より速く横切る、素材の重なりが scroll で解ける |
| **asset switching** | scroll/時間/状態で素材自体が切り替わる | cover のクロスフェード、tool preview の切替、Melty pose の遷移、frame strip のコマ送り |
| **protagonist hand-off** | 主役が節を跨いで引き継がれる | hero の作品プレートが節で別の媒体に「変身」、SiteMark が節ごとに役割を変える、Melty が登場して次の節へ導く |
| **character acting** | キャラクターが演技する | Melty が指差す・読む・驚く、表情/pose が文脈に応じて変わる、スクロール速度に反応する |
| **cross-section sequences** | 節を跨ぐ連続したモーション | スクロールで物語が進行する（例: 「作品が集まる→整理される→結論」）、複数節の reveal が一つのシーケンスになる |
| **page transition** | ルート遷移の連続性 | View Transitions API で cover/作品画像の連続性、shared element 的な遷移 |
| **generative motion** | データ/入力に応じた動き | activity の最新がモーションで強調、counter の roll、generative 図版の変形 |

### 7.2 モーションと構図の関係

- **モーションは構図の一部である。** 「動きを後から足す」のではなく、主役・構図・モーションを一体で設計する。例: 「作品 cover が hero で大きく、スクロールで節の脇に移動して証拠として残る」は一つの構図案。
- **レイヤーの数は案ごと。** v1 の「地→中景→前景 3 層」は有力な既定だが、2 層や 4 層以上、あるいはレイヤーの境界がスクロールで変わる構成も候補。
- **静止画でも成立すること。** video 証跡で「動き」が良くても、still（reduced-motion 状態）で構図が成立しない案は E-7 で減点される。

### 7.3 基盤が不足するとき — 選ぶべき機構

モーション案が要求する表現に対し、現行基盤（CSS keyframes + `data-motion` 2 層契約 + IntersectionObserver）で足りない場合、**必要な機構を明記して選択する**。ゼロ依存に事前限定しない:

| 要求 | 候補機構 | コスト/注意 |
|---|---|---|
| scroll 連動の reveal/構図変化 | IntersectionObserver + class（現行の延長） | 最小依存。離散的な発火に向く |
| scroll 位置に連続的に連動する構図変化・parallax | CSS scroll-driven animations（`animation-timeline`/`view-timeline`） | guarded feature。manifest 昇格 + ADR が前提。Safari 対応が浅い → IO + scroll listener の JS 実装も候補 |
| 複雑なシーケンス・timeline 制御・複数要素の連動 | framer-motion / GSAP / motion 等のライブラリ | bundle budget・SSR との整合を評価。#1354 は「追加しない」を推奨したが、それは**現状の要求が単純だったため**であり、案が要求すれば再検討の余地がある |
| scroll の慣性・smooth 化 | lenis 等の smooth scroll | scroll-linked 表現と組み合わせる場合に検討。reduced-motion での無効化が前提 |
| ページ遷移の連続性 | TanStack Router `defaultViewTransition` + `::view-transition-*` | 技術的には 1 オプション。guarded feature の manifest 昇格 + ADR + reduced-motion opt-out が前提（#1354 監査 §4） |
| 動画・リッチモーション素材 | `<video>` / Lottie / spritesheet 拡張 | a11y（autoplay 禁止・caption）と容量の制約内で |

**原則**: 「このモーションにはこの機構が必要」という対応を案ごとに明記し、E-6（実装可能性）でコストと引き換えに比較する。「ゼロ依存で実装できるから採用」ではなく「この表現に値するコストか」で判断する。

### 7.4 a11y / performance の床（維持）

- **resting document が情報を運ぶ。** 全てのモーションは「動かなくても意味が同じ」。要素は初期状態で可視か、JS が「動かす」class を付ける方式。
- **reduced-motion で resting state に落ちる。** `usePrefersReducedMotion` + `data-motion` + `styles.css` の 2 層 opt-out（#1354 監査 §1.3、#1362 で scroll-reveal の実績あり）。
- **合成のみを優先。** `transform`/`opacity`/`clip-path` が基本。ただし scroll-linked で layout を動かす表現が必要なら、CLS への影響を評価した上で採用を判断する（絶対禁止ではなく、コストとして扱う）。
- **opacity entrance の axe 問題。** 半透明の途中状態が color-contrast スキャンに引っかかる既知の問題があるため、entrance に opacity を使う場合は reduced-motion/resting での最終状態と axe 結果を確認する。
- **長時間再生の pause。** 5 秒超の自動再生は WCAG 2.2.2 の対象。ambient loop を増やす場合は pause 手段を設ける。
- **動画の扱い。** autoplay 禁止・poster + 明示再生・reduced-motion で静止/非再生。

### 7.5 v1 §7 からの変更点まとめ

- 3 層（ambient/reveal/reaction）を**候補の一つ**に格下げ、scroll-linked/parallax/asset switching/hand-off/acting/cross-section/page transition/generative を追加
- 「CSS transition/transform/opacity のみ・JS は IO のみ」を**撤回**。必要な機構を選択肢として明記
- 「framer-motion/GSAP の導入は #1354 の判断」を**更新** —— #1354 は監査として「現状は追加不要」と結論したが、案が要求すれば再検討可能。本書は「必要なら選ぶべき機構を明記せよ」と要求する
- view transitions は「#1354 で検証」のままだが、**採用する場合の前提条件（manifest 昇格 + ADR + reduced-motion opt-out）を明記**

---

## 8. 実装への橋渡し（探索プロトコルへの入力）

v1 は #1355 プロトタイプへの固定入力を示した。v2 では **§6 の探索プロトコルが #1355（および後続の実装 Issue）への入力**となる:

1. **対象ページ**: §6.1 の flagship 群（home / portfolio / tools / keyboard or dotfiles）
2. **各ページ 2–3 案**: §4 の表現空間 + §7 のモーション空間から構造的に異なる案を制作
3. **成果物**: still + video + reduced-motion の証跡と §5.2 の評価シート
4. **権利確認**: cover の `rights: "unrecorded"` を使う案は #1303 と連携してレビュー。tool preview・works 画像・Melty・SiteMark は権利明確で先行使用可
5. **PR #1362 の位置づけ**: 基盤トライアルとして受理。`data-motion` 契約・IO reveal・証跡パイプラインは再利用可能なインフラだが、media-band + scroll reveal という**具体的デザインは本正本の表現を規定しない**

---

## 9. Owner 判断が必要な点

1. **flagship ページの対象と優先度** — §6.1 の初期案（home/portfolio/tools/keyboard or dotfiles）でよいか。探索の予算（ページ数 × 案数）
2. **新規制作の許容範囲** — Melty 新規 pose/action、作品由来アートワーク、タイポグラフィ図像化、動画素材、生成図版のうち、どこまでを「制作してよい」か。工数・権利・一貫性の許容度
3. **Melty の役割** — 脇役 cameo に留めるか、hero 主役・語り部・演技者として昇格させる案を探索に含めるか（§4.3 は「含めることを推奨」としたが、最終判断は owner）
4. **cover 素材の権利レビュー** — `rights: "unrecorded"` の 169 件をどこまで大面積使用するか。#1303 の品質パイプラインと連携。レビュー済みのものから解放する運用でよいか
5. **melting-face motif の採否** — コピー・アートワーク・公開面が全て未決。採用されれば第 2 モチーフ候補として探索案に含められる
6. **portrait 素材の有無** — `/about` の「人物像」を視覚化する portrait が存在するか。なければ SiteMark + 作品証拠・Melty・タイポグラフィで代替するか
7. **モーション機構の許容** — scroll-driven animations・View Transitions・モーションライブラリの導入を「案が要求すれば検討」に格上げしたが、manifest 昇格・ADR・bundle budget を伴うため、owner の許容範囲を確認したい
8. **direction B の境界** — 「色は分類層のみ」を絶対とするか、deco/モーションに色を許す探索案を試すか

---

## 10. 参照

- `docs/visual/site-concept-2026.md` — サイト全体コンセプト（案 A 採用）
- `docs/visual/hero-protagonist-vocabulary.md` — 第三波 hero variant 語彙
- `docs/verification/design/1354-motion-infra-audit.md` — モーション/インタラクション基盤監査（#1354）
- `docs/verification/design/site-audit-2026-11-28.md` — 全ページ監査
- `docs/adr/ADR-0022-editorial-composition-contract.md` / `ADR-0023` / `ADR-0028`
- `docs/brand/melting-face.md` — melting-face motif の未決事項
- `docs/domain/pet-companion.md` / `docs/verification/legal/pet-melty-rights-review.md` — Melty の権利と契約
- `src/editorial/tokens.ts` / `semantic-tokens.ts` — direction B token
- `src/editorial/hero/vocabulary.ts` — hero variant 定義
- `src/editorial/reduced-motion.ts` — モーション契約
- `quality/composition-contract.json` / `docs/visual/composition-principles.md` — 構成 lint
- design-skills: `form-design` / `typesetting` / `motion-system` / `motion-implement` / `reduced-motion-design` / `information-density`（`.reference/design-skills/skills/`）— 表現探索と評価の際の設計判断の参照
- Issue #1354（モーション基盤）/ #1355・PR #1362（プロトタイプ・基盤トライアル）/ #1303（cover 品質）/ #1304（作品メタデータ）/ #1363（本改訂）
