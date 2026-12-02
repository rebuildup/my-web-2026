# Issue #1379 — 空間構成・統合ストーリーボード・モーション研究（Epic #1266 wave-4）

日付: 2026-11-29 / ブランチ: `1379`（base: `1266v3`、`origin/1373` マージ済）
成果物: `docs/verification/design/1379-spatial/`（本書と同 PR）
前提: PR #1373 の 4 キー・ビジュアル方向（`docs/visual/keyvisual-production-2026.md`）を受け、
**ページ全体を一つの空間構成として設計し直す**フェーズ。キー・ビジュアル単体ではなく、
セクションをまたぐ色フィールド・spine・プレートの重なり・Melty の動線を通しで検証する。

## 0. このフェーズの位置づけ

#1373 は「一枚絵としての強度」を比較した。本フェーズはその発展形で、

1. **ページワイドの空間構成** — home / portfolio を通しで組んだ静止画コンポジション
2. **統合ストーリーボード** — スクロール途中状態の連続コマ + 動く/留まる/引き継ぎの注記
3. **モーション・スタディ** — 各方向 5 本の HTML モーション + webm/gif 録画
4. **Melty 新規ポーズ** — 既存コマの再配列と squash & stretch による 5 ポーズ

を制作物として残す。実装判断の材料であり、出荷コードではない。

## 1. 選んだ 2 方向（1373 の 4 方向から統合）

1373 の H-A/H-B（home）と P-A/P-B（portfolio）を**方向ごとに 1 つずつ選び、ページ間で文法を揃えた**。

| 統合方向 | 源流 | 性格 | 採用した文法 |
|---|---|---|---|
| **field-ledger** | H-B sprite-field × P-A ledger-plates | dark ground・cyan field・№ 目録 | 左端 spine（S.00–S.05 station）+ 色フィールドがセクション境界を斜めに食う bleed + ledger 行 + Melty がフィールドを横断 |
| **poster-plate** | H-A publish-poster × P-B dark-gallery | paper ground・ポスター版面 + 暗い展示室 | 左端 spine（H.00–H.05 / P.00–P.06）+ プレートの crop（境界またぎ）+ facet 色チップ + dark gallery room への落とし込み |

却下した組み合わせと理由は `1379-spatial/README.md` に記録。

## 2. 成果物一覧

```
docs/verification/design/1379-spatial/
├── README.md                  # 方向比較・却下記録・再現方法
├── poses.md                   # Melty 新規ポーズ 5 種のレシピと作画メモ
├── checks.json                # プログラム検査結果（overflow / 画面外 / 文字 clip = 全 0）
├── tools/
│   ├── capture.mjs            # Playwright 撮影・検査・動画録画・ストーリーボードコマ生成
│   ├── vision-review.mjs      # OpenRouter VL 批評（max_tokens=3500, reasoning=low）
│   └── prompt-composition.txt # 批評プロンプト
├── _assets/                   # Melty 派生ストリップ 10 種（再パック 5 + 新規合成 5）
├── field-ledger/
│   ├── home.html / portfolio.html
│   ├── home-composition.png (1440×5914) / portfolio-composition.png (1440×9202)
│   ├── storyboard.html / storyboard.png (1600 幅 full-page)
│   ├── frames/ frames-port/   # スクロール途中状態 PNG 各 10–11 枚
│   └── motion/m1–m5 .html + .webm + .gif
└── poster-plate/              # 同構成（home 5738→5795px、portfolio 7862px）
```

## 3. 空間構成の要点（両方向共通の「通し」の仕掛け）

1. **spine** — 左端 52px に station ドット + `S.00 FIELD` 式のモノスペースラベル。
   ページの「現在地」を常に示し、セクションをまたいで切れ目なく続く。
2. **field bleed** — 次節の色フィールドが前節の下端（または上端）を `clip-path` 斜め端で
   190–230px 食う。セクション境界が「壁」ではなく「色の侵食」になる。
3. **crop plate / xt plate** — 作品プレートがフィールド境界をまたいで前節から侵入
   （回転 2–3deg + z-index 重なり）。「額に入ったまま境界を越える」リテラルな crop 表現。
4. **Melty の動線** — idle → look → run → wave のポーズがセクションごとに引き継がれ、
   「見ている→横断する→振る」の物語がスクロールに同期する。

## 4. モーション・スタディ（各方向 5 本）

| # | field-ledger | poster-plate | 検証したい動き |
|---|---|---|---|
| m1 | hero-entrance | poster-register | 初期構成の組み上がり（marks snap / sun spin / ticker） |
| m2 | field-bleed | crop-plate | 色フィールドの斜め侵食 / プレートの境界またぎスライド |
| m3 | melty-traverse | ledger-reveal | Melty 横断 / № 行の stagger reveal + spine tick |
| m4 | gates-open | ribbon-bleed | facet ゲートの展開 / cyan ribbon が dark room を貫く |
| m5 | sky-gate | plate-edge | closing 空の bleed / spine に沿った plate ピン留め |

録画は Playwright `recordVideo` → webm、ffmpeg palette で gif 化（720px, 15fps）。
静止画で「成立しているか」を見て、動きの仮説はスタディ HTML で検証する二段構え。

## 5. Melty 新規ポーズ（詳細は `1379-spatial/poses.md`）

新規作画なし。既存 12 コマから:

- **再パック strip 5 種** — idle2 / look(4 方向一周) / run-left / run-right / wave
- **新規合成 5 種** — `peek`（look↔idle の間のある視線）/ `dash-turn`（右走→左走の U ターン）/
  `celebrate`（wave×3→idle 着地）/ `hop`（squash 0.86→stretch 1.16 の跳躍予備動作）/
  `hover`（0.94–1.05 の微小 squash 呼吸）

squash & stretch は全フレームを 208px キャンバス下端揃えで再配置し接地線を維持。
hop/hover は「新規コマなしで跳躍・呼吸が読める」ことを確認した最も実用的な派生。

## 6. 批評ループの記録（OpenRouter VL, nemotron-3.5-super-vl）

スライス幅 1850px、1 ページ = 4–5 枚/回、`max_tokens=3500` + `reasoning.effort=low`
（6000 以下だと推論トークンで尽きるため高めに確保。OpenRouter 週次クレジット上限あり）。

- **Round 1–2**（前スレッド）: 「セクションが積み上がった箱に見える」「nav が連続性を切る」
  「featured card が nav に重なる」等を指摘 → bleed / crop / spine / gate へ修正。
- **Round 3**（本スレッド、修正後 4 ページ全件）: 全ページ **good**。
  残存 weakness: fl-port の空 field と浮遊カード、pp-home の stat ブロックの generic 感、
  pp-port の Design/Code 行の単調さ。
- **Round 4**（fl-home のみ再撮影後）: good を維持。残課題は hero のカード重なりと
  closing CTA 周辺の階層。fl-port / pp-home の r4 はクレジット枯渇で未実施
  （変更は追加的: facet 母数ゴースト数字・stat idx/大型数字・tools ドット格子で、
  `checks.json` は全項目 0 を維持）。

## 7. 却下した方向・保留（記録）

- **home-sprite-field × portfolio-dark-gallery の混合** — dark 同士で地続きになりすぎ、
  facet 色の「入口」意味が薄まるため不採用。
- **poster-plate × ledger-plates** — paper×paper で両ページの表情が近づきすぎる。
- **Melty spin / backflip** — 回転コマ不在、既存フレーム回転はメッシュ崩れで却下。
- **Melty sleep / carry** — 表情差分・小物がなく新規作画必須のため本フェーズ対象外。
- **nav バーの常設** — 両方向とも「ナビは spine が担う」設計にし、横棒ナビを廃止
  （round 1–2 の「連続性を切る」指摘への回答）。

## 8. 実装への示唆（次フェーズへの引き継ぎ）

- bleed の `clip-path` 斜め端は CSS のみで再現可能。facet 色は既存 semantic tokens に対応。
- ledger 行の `nth-child` パディング揺らぎは「帳簿の手書き感」として採用余地あり。
- Melty strip は `steps(2)` コマ送りで十分。hop/hover の squash は CSS `scaleY` でも近似可能。
- prefers-reduced-motion 時は全 `rv`/`melty-float` を静止化する前提で設計済み。

## 9. 再現方法

```bash
cd docs/verification/design/1379-spatial
node tools/capture.mjs shots     # 4 ページの full-page PNG
node tools/capture.mjs checks    # overflow / off-canvas / text clip 検査
node tools/capture.mjs video <direction>/motion/<name>.html <out>.webm 8
# ブラウザで直接開いてもよい（file:// で完結、フォントは _assets/fonts 経由）
```

## 10. 実装ステータス（Issue #1384）

wave-4 の動的ページとして `/` と `/portfolio` に実装済み。正本コードは
`src/editorial/spatial/`（spatial-motion の唯一の owner）と、各ページ側の
chrome 配置（`src/home/composer.tsx`、`src/portfolio/components/PortfolioList.tsx`）。

- **spine**: `SpatialRail`（左端 hairline、lg 以上）+ `StationMark`
  （`H.00–H.05` / `P.00–P.03`、IntersectionObserver で現在地を点灯。
  `-30% / -55%` の reading band は `SectionSpy` と同じ契約）。
- **field bleed**: `FieldRibbon` — 次セクション側の wrapper から
  `top: -80px` で前セクションの下端パディングへ食い込む斜め
  `clip-path` 帯。広告面（leaderboard / sponsored）には掛けない。
- **ledger ticker**: `SpatialTicker` — `bg.inverse` の ink 帯、
  `spatialTicker` keyframes で -50% シームレスループ。内容は
  セクションが既に公開している語彙の反復のみ（aria-hidden）。
- **Melty**: `MeltyActor`（セクション進捗 0→1 の schedule で
  `MELTY_SPATIAL_STRIPS` の strip を選択、`steps()` コマ送り）と
  `MeltySprite`（単一 strip のループ）。strip は
  `public/pets/melty/spatial-*.webp`（1379-spatial の生成物を
  `poses.md` の squash & stretch レシピで再パック）。
- **scroll 駆動**: `SpatialStage` が rAF + scrollY の progress bus
  を 1 ページ 1 組だけ持ち、`useSpatialScrub` / `MeltyActor` が
  購読。CSS scroll-driven animations（`animation-timeline`）は
  guarded feature のため不採用（#1354 audit §3.2/§6.1）。
- **poster plate**: `SpatialPlate` — hairline mount + mono caption +
  `№` badge。hero の lead plate（Issue #1339 の evidence rail）が
  最初の採用例。
- **reduced motion**: bus は listener を attach せず、actor は
  schedule 未登録・strip アニメーション不発行で resting frame
  （先頭コマ）が完成形。ticker は 1 コピーの静止表示。
  `data-motion="spatial-melty"` / `"spatial-ticker"` +
  `styles.css` backstop + `SPATIAL_*_MOTION` contract 定数で
  `check-reduced-motion.mjs` を通過。

モバイル（base）では spine とセクション内 Melty actor を出さない
（PetCompanion の bottom-right corridor と measure を守るため）。
`aria-hidden` / `pointer-events: none` の装飾 chrome であり、
ランドマークと reading order は PageSection が従来通り所有する。
