# Round 8 — cover grade（実素材の加工）

heads: A `02fe14ed` / B `5dc499d0` / C `e0daa971`（`1266-proposal-*`）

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

## 追加3: 印刷スタイルシート（print dossier）（A `3d90e742` / B `094019ce` / C `86d51f0a`）

`@media print` を各案の `styles.css` に追加。画面用の計器類を全て除き、
文書として印刷される:

- 非表示: Public nav / footer / SpatialRail / SpatialTicker / MeltyActor
  （新設 `data-melty-actor`）/ PetCompanion（`data-testid`）/ analytics consent /
  SectionSpy（fixed のため全ページに重複印字される）/ B の TransectGauge
  （新設 `data-transect-gauge`）
- `[data-motion="spatial-rise"]` を resting transform にリセット
  （IO 未発火でも全文が印字される）
- `[data-spatial-plate]`（SpatialPlate root に新設）に `break-inside: avoid`
- A のみ `print-color-adjust: exact` — plate の ink/paper をそのまま印刷

検証: Playwright `emulateMedia({media:'print'})` で chrome の computed
display が全て none、`page.pdf()` で A4 19-29 ページの PDF 生成を確認。
`*-print-p1.webp` は print エミュレーションの first view。
editorial vitest 448/448 ×3、`tsc`/`biome` グリーン。

## 追加4: closed disclosure の印刷完全性（A `02fe14ed` / B `6b44dab9` / C `ec826da0`）

`/activity` の年別アーカイブ等、既定で閉じた `<details>` が印刷で
内容ごと欠落する問題を `details::details-content { content-visibility: visible }`
で解消（Chromium/Firefox 対応、非対応 UA は従来動作に退化）。
print エミュレーションで archive section の高さ 12–20k px を実測、
`page.pdf()` で 33/37/52 ページを確認。`*-print-activity-p1.webp` 追加。

## 追加5: aspect-ratio 未確保カバーの CLS 解消（B `5dc499d0` / C `e0daa971`）

comparison.md §6 で観測された B home の scroll CLS 0.23–0.32 の原因を特定:
本番データの cover に width/height が無く、B の WORKS wall（8枚）と
`/portfolio` specimen plate、C の `/portfolio` vitrine cover が
`aspect-ratio: auto` のまま lazy load で領域を確保していなかった。

- B WORKS wall: `WALL_ASPECTS`（4/3・1/1・3/4・16/10 の散らばりプレート用サイクル）を
  inline `aspectRatio` で付与 + `objectFit: cover` — 散らばり標本の意匠を維持しつつ box を確保
- B `/portfolio` specimen plate: `aspectRatio: '4 / 3'`（placeholder と同一）
- C `/portfolio` vitrine: `aspectRatio: '4 / 3'`（placeholder と同一）

DOM 実測: B home の `/media/portfolio/` img で `aspect-ratio: auto` が 8→0、
C `/portfolio` も 0。残る auto は固定サイズ box 内（archive thumb 4.5rem、
C centerpiece の 4/5 frame 内）のため CLS 対象外。
portfolio+home vitest 764/764 ×2、`tsc`/`biome` グリーン。
`b-works-wall.webp` / `c-portfolio-vitrines.webp` 追加。
