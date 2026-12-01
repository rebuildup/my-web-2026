# round17 — /stack cargo map + /projects/dotfiles badge alignment

head at capture: A `e822dab9` / B `b9cdb922` / C `9d5ced97`

round16 VL レビューの残課題から、実害のあった2件を修正。

## 修正

- **A `e822dab9` / B `b9cdb922` / C `9d5ced97`**: `/stack` REQ PATH
  の各 station が「役割」だけを示し、どの技術がその段を担うかが
  分からなかった（VL info-design 3–4/10 の中核指摘）→ station ごとに
  カタログ実 item を `cargo` として解決・併記。
  - EDGE → Cloudflare Workers
  - APP → TanStack Start · React · Hono
  - DATA → Cloudflare D1 · Cloudflare R2 · Static Assets
  - REQ / OUT は境界ノードのため cargo 無し
  - item 名は `data.sections` から id 解決（catalog 変更に追従、
    未解決 id は自動で非表示）
- **A `8a1b15f8` / C `0d3adbf2`**: `/projects/dotfiles` hero の tag
  badge が space-between row 内で 1+2 に崩れて折返していた
  （VL「tag pills misaligned」実害、DOM 実測で確認）→ subtitle の
  直下・タイトルカラム内へ移動し 1 行左揃えに。

## 検証

- cargo 名が3案とも SSR/DOM に描画（`Cloudflare Workers` 等）
- badge 3 件が同一 y・左揃えで描画（A x280/407/512、C x240/367/472）
- `tsc --noEmit` / `biome` / stack vitest 28・projects vitest 18 ×3
- console error 0

## 証跡

- `a-stack.webp` / `b-stack.webp` / `c-stack.webp` — cargo 併記後
- `a-projects-dotfiles.webp` / `c-projects-dotfiles.webp` — badge 整列後

## 追補（VL 再レビュー round17b）

cargo 追加後の /stack first-view を VL 再評価: A 8 / B 8 / C 7。
- A `b4b7e8c6` / B `979347c0` / C `2f804bb6`:
  APP cargo から station 名と重複する `react` を除外、flow 矢印を
  text.default + bold に強調、B の `INDEX — 8 GROUPS` を
  `SECTIONS` に統一（hero count との用語揃え）。
- C の「empty framed rectangle」「underlined room titles」等は
  DOM 検証で誤検出（枠要素・下線スタイル共に不存在）。
