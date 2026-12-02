# Issue #1384 — wave-4 動的ページ実装の証拠

`/` と `/portfolio` に `docs/visual/spatial-direction-2026.md` の
spatial grammar を実装した記録。対象コードは `src/editorial/spatial/`
（spine / field ribbon / ticker / Melty actor / plate / stage）と
`src/home/composer.tsx`・`src/home/hero.tsx`・
`src/portfolio/components/PortfolioList.tsx` の chrome 配置。

## 観測方法

- `pnpm dev`（local D1、`pnpm db:migrate:apply:local` 適用済み）を
  `http://127.0.0.1:3000` で起動し、Playwright chromium
  （viewport 1440×900）で撮影。
- `home-scroll.webm` — `/` を先頭から末尾まで 700px 刻みでスクロール
  した録画。spine の station 点灯、works band の field ribbon
  bleed、2 本の ink ticker、MeltyActor の pose schedule
  （look→wave→idle / run-right→dash-turn→wave→idle）と
  MeltySprite の wave ループが確認できる。
- `home-works-station.png` / `home-ticker-now.png` /
  `home-contact-wave.png` — `/` の station 別静止画。
- `portfolio-hero.png` / `portfolio-selected.png` /
  `portfolio-archive.png` / `portfolio-bottom.png` — `/portfolio`
  の station 別静止画（P.00 ENTRY / P.01 SELECTED / P.02 ARCHIVE /
  P.03 COMMISSION）。
- `home-reduced-motion.png` / `portfolio-reduced-motion.png` —
  `reducedMotion: 'reduce'` context の静止画。computed style 実測で
  `[data-motion="spatial-melty"]` / `[data-motion="spatial-ticker"]`
  を含む全 data-motion 要素の `animation-name` が `none` であることを
  確認済み（resting frame / 静止コピーが完成形）。

## 補足

- spine・セクション内 Melty actor は lg 以上のみ表示（base は
  PetCompanion の corridor と measure を優先）。ticker と ribbon は
  全 viewport で表示。
- Melty strip の `steps()` アニメーションは Panda の静的抽出が
  必要なため `animation` 値はリテラル文字列で宣言している
  （`src/editorial/spatial/melty.tsx` のコメント参照）。
