# v22 — GitHub profile SVG entrance motion evidence (2026-11-29, #1359)

Issue #1359 / visual doc `docs/visual/github-profile-readme.md` §27
の entrance-motion 契約に対する実測 evidence。対象は 4 つの
standalone surface（`identity` / `vitals` / `top-langs` /
`activity-map`）× 2 theme（dark / light）× 2 layout（desktop
800px / mobile 400px）= 16 variant。

## Files

- `svg/<surface>-<theme>-<layout>.svg` — motion 適用後の実
  render（`composeBand1Model` / `composeBand2Model` + 各 renderer、
  test fixture と同一データ）。
- `<surface>-<theme>-<layout>-sheet.png` — 6 枚タイルの contact
  sheet。左から `60ms / 260ms / 560ms / 960ms / 1460ms` の
  entrance 途中フレーム + `reduced-motion` フレーム。

## 撮影方法

各 SVG を **top-level document**（`file://` 直接遷移）として
Playwright Chromium で開き、load 直後からの経過 ms で screenshot。
document 遷移を採用した理由は 2 つ:

1. `<img>` 埋め込みでは CSS `@keyframes` は再生される（§27.2
   probe）が、**Blink の SVG-as-image CSS parser は
   `animation:` shorthand に 2 つの fill-mode keyword
   （`... backwards forwards`）を含む宣言を丸ごと drop する**。
   実装は fill-mode を `animation-fill-mode` longhand に分離して
   回避（probe16 で全 role の中間フレーム進行を画素確認）。
2. `prefers-reduced-motion` の `@media` は document 文脈では
   正しく評価される。`<img>` 埋め込み文脈では embedder の
   reduced-motion preference が SVG image document に伝播しない
   ことを probe15/16 で確認（reduce context でも animation が
   進行した）。GitHub の `<img>` + Camo 経路での kill-switch 実効性は
   engine 依存の制約として残る — markup 契約（§27.4 の
   `@media` rule）は仕様どおり埋め込んである。

## 観測結果

- 全 16 variant で entrance が 1 回だけ再生され、最終状態は
  base presentation attribute と一致（`from` は keyframes のみ、
  `opacity="0"` 等の hidden base なし — §27.4）。
- `reduced-motion` フレームは全 variant で最終状態と画素一致
  （activity-map-dark-desktop / identity-dark-desktop は
  0px diff、vitals-light-mobile は末尾要素の animation 完了前
  1 コマ分の 49px 差のみ）。
- `viewBox` / 幾何は motion 有無で不変（before/after 16 variant
  全て `viewBox` 一致、差分は `<style>` block と
  `class`/`animation-delay` 属性のみ）。
- 最終要素の終了は全 surface で ≤1.8s（activity-map の
  stagger 末端が最大、test で delay 値を pin）。

## 再現

撮影に使った harness（`entry.ts` の fixture + render driver、
`build.mjs` の esbuild bundle、`sheets.mjs` の Playwright
contact-sheet 生成）は **session-local の `.tmp/motion-1359/`**
に置かれ、gitignore 規約により repo には含まれない（v23-visual
と同じ運用）。クリーン checkout では以下の手順で再構成する:

1. fixture + driver: `composeBand1Model` / `composeBand2Model` /
   `renderBand1Svg` / `renderBand2Svg` / `renderVitalsSvg` /
   `renderTopLangsSvg` を `bands.test.ts` の `FULL_STATS` /
   `band1()` / `band2()` と同等の実データ fixture で呼び、
   4 surface × 2 theme × 2 layout の SVG を書き出す
   （esbuild 等で TS → ESM bundle して node 実行。bundle 対象は
   `src/http/github-profile/` の純粋 render 経路のみ）。
2. frame capture: 各 SVG を **top-level document**（`file://`
   直接遷移）で Playwright Chromium に開き、load 後
   60/260/560/960/1460ms と `reducedMotion: 'reduce'` context で
   screenshot（`<img>` ではなく document 遷移である理由は上記
   「撮影方法」参照）。
3. contact sheet: 6 frame（5 motion + reduce）を canvas で
   横並びタイル化。
