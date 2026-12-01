# Round 8 — cover grade（実素材の加工）

heads: A `426027b4` / B `4e4bf62d` / C `065b4350`（`1266-proposal-*`）

公開カバー（作品 evidence）に各案固有の「仕上げグレード」を適用。
home・portfolio・commission・/now の全 `PortfolioMediaFigure` / cover `<img>`
が対象で、ホバー（または注視）でフルカラーへ戻る 200ms の filter transition 付き。

- A poster-plate: `saturate(0.88) contrast(1.04)` — 印刷インクの plate 調 → hover で発色
- B field-ledger: `saturate(0.72) contrast(1.03)` —  archival field record 調 → hover で `saturate(0.95)`
- C the-venue: `sepia(0.09) saturate(1.06)` —  gallery light の暖色調 → hover でほぼ neutral

実装: `coverGrade`（`SystemStyleObject`）を各案の editorial 層に定義
（A/B `editorial/spatial/cover-grade.ts`、C `editorial/venue/cover-grade.ts`）、
cover `<img>` の `css({ ... })` に spread。hero の `plateFrameStyle` と
`PortfolioMedia` の `imageStyle` にも同値を適用。

## captures

- `*-home.webp` — home first-view（FV の cover が grade 済み）
- `*-portfolio.webp` — `/portfolio` index first-view
- `*-portfolio-hover.webp` — 最初の cover にホバーした状態（グレード解除の確認用）

console error 0 ×3、`tsc --noEmit` / `biome` / portfolio vitest（458/456/456）グリーン。

## 追加: grade の適用範囲を全公開メディアへ拡張（A `499f10cc` / B `e3e48394` / C `b7933a0b`）

初回適用で漏れていた残りの cover surface を網羅:
- `/portfolio` exhibition view の featured plate（A `PortfolioList`、B `FieldPortfolioList`、C `VenuePortfolioList`）
- `PortfolioArchive` の facet 別コンパクト索引サムネイル（`rowThumbClassName`）
- `PortfolioProjectHistory` のイベント画像（`imageClassName`）

DOM 実測で `/portfolio` の `/media/` 画像の graded 率が A 18/18・B 44/44・C 41/41 に。

## 追加2: grade を activity / about / tools の実素材へ拡張（A `426027b4` / B `4e4bf62d` / C `065b4350`）

- `/activity`: timeline カバー（`thumbImg`/`thumbClassName`/C は `PieceImage` + selected works）、Highlights の work カバー（`workCoverClassName`）
- `/about`: AboutPage の cover plate
- `/tools`: ツール preview キャプチャ（`previewImage`）

DOM 実測: `/activity` 40-41/40-41、`/about` 2/2、`/tools` 30/30 graded、console error 0。
`*-activity.webp` を追加撮影。
