# round10 — first-viewport / sheet-tag defect fixes

head at capture: A `c273f4d6` / B `6264b4df` / C `54ba9324`

## 内容

- `a-links-firstview.webp` / `c-links-firstview.webp` — /links の
  first viewport に実リンクが入ることを確認（A は poster spread の
  80vh 下限を除去して hero を圧縮、C は header の大きな summary board
  を marginalia 化。B は変更不要・first link y821 で元々 viewport 内）。
- `b-stack-sheet-tags.webp` / `b-now-sheet-tags.webp` — B の
  `SHT.*` absolute タグが section header / counts / lede と
  glyph 衝突していた問題の修正後。/stack は counts readout に
  右レーン余白、/now は sheet 列に `paddingInlineEnd` + タグ短縮。
- `b-activity-sheet-tags-mobile.webp` — 390px で sheet タグが
  heading と衝突していた問題。`position: { base:'static', lg:'absolute' }`
  で mobile はシート先頭の静的スタンプとして流す（6ファイル共通
  sheetTag 定義に適用: now/activity/stack/commission/AboutHero/LinksPage）。

## 検証

- Playwright DOM 実測（1280×900 / 390×844）: sheetTag vs 可視テキストの
  rect 衝突 0 件（`/` の 5% opacity aria-hidden ウォーターマークと
  transect gauge readout は意図的オーバーレイとして除外）。
- `tsc --noEmit` / `biome check` / `vitest run src/routes` 54/54 グリーン。
