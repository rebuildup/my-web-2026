# 編集反映・質感 CSS の実描画確認

2026-12-12、branch `1471` の dev server (`http://127.0.0.1:4174`) を Chromium で確認。

- `/` の実描画で FIELD NOTES の grid / grain / stitch / tape が computed `background-image` に現れ、`/v2/k/*.svg` の light / dark 7 asset がすべて HTTP 200。
- `/about` の FieldPaper を含めて light / dark の grid / grain / stitch / tape が computed `background-image` に現れた。light は `grid-light.svg`、dark は `grid-dark.svg` に切り替わり、7 asset の response はすべて HTTP 200。描画画像は `about-texture-light.webp`、`about-texture-dark.webp`。
- `pnpm exec panda cssgen --outfile .tmp/panda-field-notes.css` の生成 CSS に同7 URLの rule があることを確認。
- 編集反映を確認するため、`src/editorial/field-notes/parts/surfaces.tsx` の紙色を一時的に `note.paper` → `note.stock` として、computed background が `rgb(243, 237, 218)` → `rgb(251, 247, 234)` になることを確認。ファイルを復元すると値も `rgb(243, 237, 218)` に戻った。サーバー再起動・ビルドはしていない。
- 確認画像: `hmr-before.webp`、`hmr-after-edit.webp`、`hmr-after-restore.webp`。`texture-dark.webp` は dark media query、`texture-mobile-light.webp` は 390×844 light の実描画。

一時的な紙色変更は復元済み。branch に残る変更は Home / About の CSS URL を Panda が静的抽出できる文字列リテラルへ直し、未使用となった定数 registry を削除した修正。
