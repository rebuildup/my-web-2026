# Issue #1373 — PRE-WEB ビジュアル制作フェーズ（Epic #1266 wave-4）

日付: 2026-11-29 / ブランチ: `1373`（base: `1266v3`）
成果物: `docs/verification/design/1373-keyvisuals/`（本書と同 PR）

## 0. このフェーズの位置づけ

オーナーは PR #1372 の 3 提案を却下した。理由は「**既存アセットのコンポーネント配置であり、実際のグラフィックデザイン制作物がない**」こと。本フェーズは Web 実装に先立ち、Home / Portfolio の**キー・ビジュアル・スタイルフレーム・ストーリーボード**を、実制作素材（カバー画像・tool プレビュー・スプライト・SiteMark・生成 SVG/ラスター装飾・組版）から組み立て、**方向ごとの表現力を比較**することを目的とする。

本書は制作の**美術指導書**であり、成果物そのものは `docs/verification/design/1373-keyvisuals/<direction>/` に HTML ソース + PNG として置く。PNG は headless Chrome で HTML を撮影したもので、HTML/SVG/CSS を編集すれば再現できる。

## 1. 参照解析 — yell-movie2024.com の再分析

`https://www.yell-movie2024.com/` の HTML / CSS / 画像アセットを取得して解析した。**模倣ではなく原理の抽出**が目的。

### 1.1 構造（時間軸 = スクロール物語）

セクション順: `HOME → NEWS → TRAILER → INTRODUCTION → STORY → CHARACTER → STAFF&CAST → TICKET → THEATER → GOODS → SPECIAL`。

これは「映画のパンフレットを縦にスクロールする」構造であり、各セクションが**別の媒体物**（予告編映像・あらすじ紙面・キャラ紹介・グッズ写真）として設計されている。スクロールは「ページ遷移」ではなく「冊子をめくる」体験。

### 1.2 制作素材の実態（ストックではなく制作物）

CSS（`assets/css/index/style.css`, 336KB）と画像一覧から確認できる制作物:

- **メインヴィジュアル**: `img_mainvisual_2.png` (2748×2967) — キャラクターイラストを含む一枚絵
- **手描きテクスチャ装飾**: `deco_mainvisual_brush_01〜03.png`（筆致の PNG）、`deco_mainvisual_fragment_01〜04.png`（画面の欠片モチーフ）、`deco_brush.png`
- **空・雲モチーフ**: `deco_cloud.png`, `deco_character_cloud.png`（キャラ紹介セクション専用の雲フレーム）, `deco_story_cloud.png`
- **リボン / 三角 / 帯**: `deco_ribbon_01/02.png`, `deco_triangle.png`, `deco_bottom_cloud.png`
- **セクション別背景**: `bg_header.jpg`, `bg_credit.png`, `bg_footer.png`（footer は専用の絵背景）
- **キャラアイコン**: `icon_hanae.png` 等 9 点 — キャスト一人ひとりに専用アイコン
- **Swiper** による TRAILER / CHARACTER のカルーセル

つまり「装飾」は CSS の図形ではなく、**アーティストが描いた PNG 素材の集合**であり、それらが意味を持つ: 筆致 = 映像制作の手仕事、欠片 = 「作る」行為の断片、雲 = キャラの居場所、リボン = 舞台/興行の記号。

### 1.3 統合のされ方（原理）

1. **各セクションが固有の「場」を持つ** — 背景・装飾・構図がセクションごとに別物。共通するのは配色と書体だけ
2. **装飾は意味を持つ** — 雲はキャラのフレーム、筆致は制作の比喩、欠片は「モノづくり」の断片
3. **媒体の多様性が物語になる** — 動画・紙面・写真・グッズが混在し、「作品を作る人」の多面性を体現
4. **時間軸は一方向** — scroll が「上映時間」のように進み、後戻りしない物語構造
5. **キャラ/作品が常に主役** — 装飾は主役を引き立てる脇役だが、装飾自体が制作物である点が「作る人のサイト」としての説得力を生む

### 1.4 我々への翻訳

- 「装飾 PNG を描く」→ 我々は SVG/CSS/Canvas/PIL で**生成する**（同じ「制作物」であることが本質）
- 「セクションごとの場」→ facet / 状態 / 証拠で**場の性格を変える**（全ページ同一テンプレートの批判と一致）
- 「キャラが主役」→ Melty は飾りではなく**案内役・証人**として配置
- 「時間軸の物語」→ スクロールを「閲覧」ではなく「巡回」にする

## 2. 素材棚卸し（制作に使える実物）

| 素材 | 場所 | 性質 |
|---|---|---|
| Portfolio covers | `rebuildup.dev/media/<r2Key>`（39 件取得済、`_assets/covers/` に 28 点 WebP 化） | 実作品の表紙・videoframe・スクリーンショット |
| Tool previews | `public/tool-previews/*.webp`（15 点、1200×669） | 実ツールのキャプチャ |
| Melty sprites | `public/pets/melty/*.webp`（8 strip、各コマ 192×208） | 自作キャラ。`idle-strip.webp` は既存コマの連結（**derivative**、新規描画なし） |
| GitHub works | `public/github-profile/works/*.webp`（5 点） | works.json の表紙 |
| SiteMark | `src/home/mark.tsx` → `_assets/sitemark.svg` | 識別マーク（#ffd627/#fff/#000） |
| 書体 | `public/fonts/` → `_assets/fonts/fonts.css` | Zen Kaku Gothic New（見出し）+ Noto Sans JP（本文）。**JetBrains Mono の woff2 は同梱されていない**ため mono は OS フォールバックで表現（要フォント追加検討） |
| 配色 | `src/editorial/tokens.ts` / `semantic-tokens.ts` | paper `#fcfcfd` / charcoal `#0a0b0e` / brand `#0ea5e9` / facet4色（design `#ec4899` / code `#06b6d4` / writing `#eab308` / tool `#6366f1`） |
| 生成装飾 | `_assets/ornaments/`（halftone / grain / perf / hatch を PIL で生成） | 本フェーズで新規制作したラスター素材 |

## 3. モチーフと文法（全方向共通の「制作言語」）

4 方向は互いに**発散**させるが、以下の共通文法で「同じサイトの別の顔」として統一する:

- **プレート（plate）**: 作品は「カード」ではなく「額装された表紙」。細い罫線 + mono キャプション + 任意で sky のコーナーマーク
- **番号（№）**: 各作品に通し番号を振り、目録・detail・home の evidence を貫く住所にする
- **facet ドット**: 分類は色ドット + mono ラベルで示し、面は中立に保つ（semantic-tokens の category/field の使い分けに対応）
- **mono メタ行**: 作品名・facet・年・slug は JetBrains Mono 系の等幅で「目録の声」として統一
- **フィルム・パーフォレーション**: 動画作品（WRITING facet）は「動きの記録」としてフィルムコマの比喩で扱う
- **スプライト**: Melty は「案内役・証人」として、作品を指し示す・手を振る・走る姿で配置（新規ポーズは作らず、既存 strip のフレームを選択）

## 4. 方向一覧と根拠

### HOME — 2 方向

#### H-A: `home-publish-poster` — 「ポスター一枚絵」

- **コンセプト**: Home の第一画面を「印刷された一枚のポスター」として設計。巨大 SiteMark・日輪・レジストレーションマーク・トリミング線・下部の作品スラッグ・ティッカーが一つの図像を作る
- **根拠**: 映画ポスター / スイス・ポスターの系譜。サイトを「作品集の表紙」として扱い、訪問者に「これは一つの作品だ」と最初に伝える。SiteMark を主役に据えることで、個人サイトであることを装飾ではなく識別で示す
- **素材**: SiteMark SVG + brand.500 の日輪 + 生成 ring SVG + covers（selected works 帯）+ tool-previews（tools 帯）+ facet field（explore 帯）+ mono ティッカー
- **スクロール物語**: ポスター → 証拠帯 → データパネル（dark）→ tool 壁 → facet field → 青い CTA 面。light → dark → 色面のリズムで「紙 → 信号 → 海」へ進む
- **web 実装性**: 高い。SVG/CSS のみで再現可能。ティッカーは CSS animation、パララックス不要

#### H-B: `home-sprite-field` — 「スプライト・フィールド」

- **コンセプト**: ダーク ground に、作品プレートと Melty が「散らばったフィールド」として配置。縦書きの大見出しが唯一のタイポ主役、作品は「物」として置かれる
- **根拠**: レコード/ジオラマ/フィギュア棚の比喩。ダークだからこそ彩度が効き、facet 色の field が「開く」瞬間がある。Melty が「この場の案内役」として機能し、サイトに「住人」がいることを示す
- **素材**: charcoal ground + grain/halftone/perf 生成テクスチャ + covers + tool-previews + Melty idle-strip + 縦書き Zen Kaku Gothic
- **スクロール物語**: フィールドに降り立つ → 壁になる証拠 → HUD パネル → marquee → facet fields → 青い海へ。parallax（背景遅く・プレート速く）で奥行きを出す
- **web 実装性**: 中〜高。CSS animation + transform で実現可能。縦書きは `writing-mode: vertical-rl` で対応。prefers-reduced-motion で静止化

### PORTFOLIO — 2 方向

#### P-A: `portfolio-ledger-plates` — 「目録プレート」

- **コンセプト**: index を「カードの羅列」ではなく「番号付きの目録（ledger）」として設計。表紙プレート + № + facet + 年の四点で構成し、facet ごとに見開きを分ける
- **根拠**: 博物館の収蔵目録 / アーカイブの帳簿。74 件という量を「密度」で見せ、各作品に「住所（№）」を与える。home の evidence と同じ発想を index 全体に拡張する
- **素材**: covers（featured plate + facet sections + index wall）+ ledger 行（thumb + mono メタ）+ facet ドット
- **スクロール物語**: 見開き表紙 → featured plate → ledger rows → facet sections → index wall → case study teaser。ページを「めくる」感覚
- **web 実装性**: 高い。グリッド + 罫線 + mono タイポのみ。№ の採番は displayOrder または新規の通し番号が必要

#### P-B: `portfolio-dark-gallery` — 「展示ケース」

- **コンセプト**: ダークな展示室で、作品が「照らされる」体験。featured はスポットライト + 破線リング、WRITING facet はフィルムコマの連なり、残りは「棚」に並ぶ
- **根拠**: 美術館の展示室 / 映画館のスクリーン。ダークな空間で作品の色が主役になり、facet 色は「ドットと見出し」に節約される。フィルム・パーフォレーションが「動きの記録」の比喩になる
- **素材**: covers（featured + film strip + facet walls + index wall）+ perf 生成テクスチャ + spotlight SVG/CSS
- **スクロール物語**: 展示室の入口 → スポットライトの featured → フィルムストリップ → facet walls → index wall → 次の部屋（case study）。「歩いて回る」物語
- **web 実装性**: 中。spotlight は CSS radial-gradient + box-shadow、film strip は flex + perf 背景。ダーク ground は既存 charcoal トークンで実現可能

## 5. 比較フレームワーク

各方向を以下の軸で評価する（詳細は `1373-keyvisuals/README.md`）:

1. **構図（composition）**: 第一画面の視覚的強度、主役の明確さ、視線誘導
2. **素材統合（material integration）**: covers / previews / sprites / 装飾が「一つの作品」として機能しているか、バラバラの貼り付けに見えないか
3. **モーション含意（motion implications）**: スクロール・ホバー・ロード時の動きが物語を補強するか
4. **web 実現性（feasibility）**: 既存トークン・primitive・パフォーマンス予算で実装できるか、どこまでが「絵」として許容できるか
5. **サイトとの整合（fit）**: editorial 言語（MONOCHROME/SIGNAL、facet 色、Zen Kaku Gothic）と矛盾しないか

## 6. 却下した方向（記録）

- **「3 カラムカードグリッド」**: PR #1372 の却下理由と同じ — コンポーネント配置であり制作物ではない
- **「全画面動画ヒーロー」**: メリハリはあるが、74 件の作品を「一つの動画」に還元する暴力。サイトの主役は「作ったもの」であり「サイト自体の演出」ではない
- **「Brutalist / 端末風」**: ターミナル・レトロ PC の比喩は技術者的だが、映像・デザインも作る creator の多面性を狭める。facet の多様性と矛盾
- **「手描きイラスト風」**: Melty はいるが、全編手描き風にすると「サイトの声」がキャラに吸収され、作品の証拠性が下がる
- **「新聞/雑誌風タイポグラフィ」**: portfolio-ledger-plates に近いが、新聞の「号」概念は個人サイトには重すぎる。日付・号数の嘘をつくことになる

## 7. 次のステップ（オーナー選択後）

1. 方向選択 → web 実装 Issue 起票
2. JetBrains Mono の woff2 を `public/fonts/` に追加するか検討（現在 mono は OS フォールバック）
3. Melty の新規ポーズが必要になった場合、既存 strip のフレーム選択か新規スプライト生成かを別途判断
4. 各方向の「動く版」（スクロール連動）を検証用にプロトタイプ化するか検討
