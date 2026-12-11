# §15 再制作 — 独立ビジュアルレビュー Pass B〜B-3（最終ヘッド評価）

- 実施日: 2026-12-10
- 評価方法: 実装文脈・ソースコードを持たない新規コンテキストの独立視覚レビュアーが、比較コンタクトシート 8 枚（Desktop Light/Dark・Mobile Light/Dark・サブページ 8 面）および原寸静止画 18 枚（1440×900 / 390×844）のピクセル描画のみを直接観察して評価。
- 結果推移:
  - **Pass B（初回最終ヘッド評価）**: `PASS WITH MINOR POLISH`（構造差別化・§15 準拠は PASS だが、リリース候補として解消すべき `[defect]` 4 件を検出）
  - **Pass B-2（4 件修正後の再検証）**: 3 件 `RESOLVED`、1 件 `STILL OPEN`（L Desktop `/now` 3 行目の ISO 日付途中改行と `git` 孤立）
  - **Pass B-3（残余 1 件＋J Dark `SceneBreak` 再撮影後の最終検証）**: **`ALL 3 PASS`**

---

## Pass B 検出 `[defect]` と解消ログ

| # | 案 | 検出内容（Pass B ピクセル実測） | 修正内容 | Pass B-2 / B-3 判定 |
| --- | --- | --- | --- | --- |
| 1 | J | Dark mode の Home ヘッダー（`ScreeningMasthead`）と `SCENE 01 — REPERTOIRE` 帯が `bg.inverse` 反転で明色クリームになり、黄文字 `NOW SHOWING` のコントラストが崩壊。`/contact` Dark mode でも右カードが白箱に反転。 | `ScreeningMasthead` / `MastheadNav` / `SceneBreak` を暗色シネマ固定（`#120f1c` / `#f4f1fb` / `#f5c451`）へ統一。`ContactRoutePanel` を `<Panel variant="surface">` 化し、内部 `mono.ink.disabled` を `text.muted` へ統一（`axe` 0 違反確認）。`/about`・`/now` の Dark `SceneBreak` も再撮影・確認。 | **RESOLVED**（Pass B-2 / B-3） |
| 2 | K | Mobile `/portfolio/multislicer` で静止画＋YouTube PV がタイトル・3 CTA の上に積まれ、H1 が最下端・全ボタンがファーストビュー外へ押し出されていた。 | `PortfolioDetail.tsx` 右ドシエ列に `order: { base: -1, lg: 0 }` を適用し、モバイルでは `← 作品一覧に戻る` → H1 → 担当/根拠 → 3 アクションボタンが最上部に来る構成へ修正（Desktop の左右分割は不変）。 | **RESOLVED**（Pass B-2） |
| 3 | L | Mobile `/portfolio/multislicer` でアートワーク＋YouTube PV の下にジョブチケット（3 CTA）が押し出され、ファーストビュー外になっていた。 | `PortfolioDetail.tsx` の `actionDeck` に `order: { base: -1, lg: 0 }` を適用し、H1・リード直下に 3 アクションボタン＋関連作品チケットを配置。 | **RESOLVED**（Pass B-2） |
| 4 | L | Desktop `/now` の 2 列カッティングマット内で `my-web-2026` カード幅が狭く、ISO 日付途中改行 `(2026-11- / 01 時点)`・`git` 孤立・`<figcaption>` インデントずれが発生。 | 2 列幅を `minmax(0, 1.75fr) minmax(0, 1fr)` に広げ、`PortfolioMediaFigure` に `captionFlush` を適用、`FocusFacts` を `xs` 縦行レイアウト＋Desktop `nowrap` へ変更し、`制作記録を見る →` まで 900px 内に完全収容。 | **RESOLVED**（Pass B-3） |

---

## Pass B-3 最終判定（原文要旨）

> **判定: `ALL 3 PASS`**
>
> J（SCREENING ROOM）・K（FIELD NOTES）・L（WORKSHOP FLOOR）の3案すべて、指摘した `[defect]` が残らず解消され、§15 要件・AC-01 構造差別化・Light/Dark・Desktop/Mobile 品質ともにオーナー最終選定にそのまま提示できるリリース候補水準に達しています。

## 案別ハイライトと残余 `[polish]` / `[trade-off]`（オーナー判断材料）

### 案 J: SCREENING ROOM
- **強み**: 暗色シネマステージ上で MultiSlicer の青図版や宇部高専祭の黄色チケットが最も鮮やかに発光。`/portfolio` のワイドスクリーン＋下段 3 連フィルムリール（`REEL 01`〜`03`）は Desktop・Mobile とも一目で操作意図が伝わる。Mobile `/portfolio/multislicer` の情報優先度も極めて明快。
- **任意 `[polish]`（非ブロッカー）**: `/tools` 上部見出し余白（ツールカード開始位置が K/L より下）、画面最上端のスクロール進行バー初期 0% 線。
- **`[trade-off]`**: Light mode でも冒頭ステージが常時ダーク。Home ファーストビューの主役は MultiSlicer 1 点に集中（残り 2 作は直下の `SCENE 01` 以下）。

### 案 K: FIELD NOTES
- **強み**: 3 案中もっとも安定したタイポグラフィ・Light/Dark 両立性・サブページ 8 面の均一な完成度。`/portfolio` の左縦索引台帳×右標本シートや `/now` の `STAGE GAUGE` により、技術者・設計者としての論理性・実物根拠の確認しやすさが最優秀。
- **任意 `[polish]`（非ブロッカー）**: `/about` Desktop でドシエ右上と画面右下に Melty が 2 箇所表示。Mobile Home の `MultiSlicerを詳しく見る` ボタンが 844px 下端直下（上部 `作品一覧へ` / `About` は FV 内）。
- **`[trade-off]`**: 抑制された記録帳・標本トーンのため、J のドラマ性や L のアトリエ感と比べると硬派・実務寄り。

### 案 L: WORKSHOP FLOOR
- **強み**: Home 1440×900 ファーストビューに代表 3 作品すべて（クリップ留め・テープ留め・画鋲留め）＋3 領域ピルを 0 スクロールで一望できる唯一の設計。物理的ディテールと Dark mode でのウォールナット／濃緑マットのトーンダウンが自然で、最も記憶に残る個性を持つ。
- **任意 `[polish]`（非ブロッカー）**: Home / About の左上 `SiteMark` と右下フローティング Melty の同時表示。`/about` 目次の `experience`/`skills` 順微差。クラフト紙サブページ（`/stack` 等）上の細字コントラスト。
- **`[trade-off]`**: 傾き・ピン・テープ・クラフト紙の装飾的メタファーは好みが分かれうる。

## 全 3 案共通の確認事項・観察限界（正直な記録）

- `/portfolio/multislicer` の即時アクションボタンは 3 案共通で `デモ・映像を見る` / `BOOTHで配布を見る` / `GitHubでソースを見る` の 3 点構成（GitHub Releases 専用の独立 4 つ目ボタンは設けず、配布は BOOTH・ソースは GitHub に整理）。
- 本レビューの観察対象は静的スクリーンショット（Desktop Light/Dark・Mobile Light/Dark・サブページ Light）であり、YouTube 埋込の実再生・ホバー/タブ切替の動的トランジション・実機タッチ操作感は対象外（これらは別系統の `video-s15/*.mp4` および `*-interaction-s15.json` / `*-perf-s15.json` にて検証）。
