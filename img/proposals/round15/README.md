# round15 — /portfolio/[slug] + /links VL review → rail wrap + plan-lane fixes

head at capture: A `639ac409` / B `74268045` / C `3e2e8272`

first-viewport VL review (mistral-large-4) of `/portfolio/kosen-fes-2025`
×3（score A 7 / B 7 / C 6）と `/links` ×3（C は前ラウンドで stream 中断
していた分を取得、score 6）。

## 修正

- **A `639ac409` / B `74268045` / C `945c5faf`**: detail page の station
  `no` label が縦 rail で wrap / 圧迫（VL 全案共通指摘）→ 短縮。
  - A: `/ №02 — kosen-fes-2025` → `/ №02`（slug は hero 側に既出）
  - B/C: `/ KOSEN-FES-2025` → `/ CASE FILE`
- **C `3e2e8272`**: `/links` DIRECTORY BOARD が fixed FLOOR PLAN
  （x16–164, y254–646, z20, 不透明）に leaf text 3件（見出し・
  グループ名・最初の listing）を潜らせていた実害を DOM 実測で確認
  → section を `paddingInlineStart lg:44` の非対称にし plan lane を
  確保。全13ルート走査で leaf-text overlap は `/links` のみだった
  ことを確認済み（他ページは Container 余白で自然にクリア）。

## 誤検出・意図的判定

- A `/links`「□ tofu」（VL 指摘）→ group icon は inline SVG
  （`MaterialSymbol` path 方式、フォント非依存）。DOM 実測で
  `□`/U+FFFD 0件、svg 4件正常 → 誤検出。
- C `/links` doorPlate `DIR.01 — Games & more` vs 和文見出し →
  venue の bilingual directory 慣習（labelEn 併記）で意図的。
- hero dead space / preview fold-cut の指摘は DOM 計測で
  viewport 内に case media が収まることを確認、許容範囲。

## 証跡

- `a-portfolio-detail.webp` / `b-portfolio-detail.webp` /
  `c-portfolio-detail.webp` — 修正後の detail first-view
- `c-links-plan-lane.webp` — plan lane 確保後の `/links`
