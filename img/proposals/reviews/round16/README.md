# round16 — 第2グループ VL review（keyboard / tools / design-system / projects-dotfiles）

head at capture: A `cb7d0fc9` / B `6895c60c` / C `8f188dc3`
（keyboard 修正前の capture。修正後 head は comparison.md §追加17 参照）

mistral-large-4 による first-view レビュー 12 面。
これで全公開ルートの VL カバレッジが完了。

## スコア一覧

| route | A | B | C |
|---|---|---|---|
| /keyboard | 8 | 8 | 7 |
| /tools | 8 | 7 | 7 |
| /design-system | 8 | 8 | 6.5 |
| /projects/dotfiles | 6 | 8 | 6 |

## 修正（実害確認済み）

- **A `85620216` / B `ba2572e9` / C `53fd5d2d`**: keyboard keycap 内
  action label の折返し崩れ。`→QWERTY` が 3 行に mid-word 分割、
  `Option` が `Opti/on` に分割（DOM 実測で 3 案とも再現）。
  - `actionStyle` を `fontSize: 2xs` + `fontFamily: mono` に変更
    （12px sans → 8px mono で 1u cap の 30px 内容幅に収まる）
  - `format.ts` の layer 矢印に空白を挿入（`→QWERTY`→`→ QWERTY`）
    し、cap 内で `→` / `QWERTY` の clean な 2 行改行を実現
  - `format.test.ts` の `⇩HUB` 期待値を `⇩ HUB` に更新
  - 検証: F1 = 2 行 clean wrap、Option = 1 行、wrap 残存 0 件 ×3
- **A `cb7d0fc9` / B `6895c60c` / C `8f188dc3`**: /keyboard hero caption
  の「配列とレイヤー」セクション言及にページ内 anchor
  （`#${baseId}-layers`）を付与（VL「link affordance なし」指摘）。

## 誤検出・意図的判定（DOM 検証済み）

- A /tools「no H1」→ `h1`「ツール」実在。FP。
- A /design-system swatch footer「9px 薄グレーで非可読」→ 実測
  `rgb(16,16,18)` on `rgb(236,72,153)` で高コントラスト。FP。
- C /design-system「彩度バーの caption 低コントラスト」→ 実体は
  ink probe バー（黒文字 on 彩度地、意図的なコントラスト実習要素）。
- C /tools「hero panel から intro がはみ出す」→ bordered panel は
  存在せず、Container の measure 差を誤認。doorPlate の中央揃えも
  viewport 中央 = container 中央で正しい。FP。
- C /projects/dotfiles「floor-plan が hero に重なる」→ plan (x16–164)
  対 leaf text overlap 0 件（他ページと同じ余白内浮遊）。
- A /projects/dotfiles「PL-01 tag が右端で clip」→ `PL-` 要素は
  DOM に存在しない。FP。
- B /keyboard「diagram clipped、scroll fallback なし」→
  ScrollRegion は keyboard-reachable な `overflow-x:auto`
  （scrollWidth 710 > clientWidth 537、tabIndex + aria-label 付き）。
  macOS overlay scrollbar で非表示なだけで scroll は機能。FP。
- A /keyboard marginalia「K.00 — LAYOUT / REFERENCE の lone /」→
  実測 1 行レンダリング。FP。
- consent pill / mascot / 日本語 headline / floor-plan 微細文字 =
  仕様・idiom（従来通り）。

## 残課題（次ラウンド候補、いずれも subjective）

- A /projects/dotfiles「dotfiles が 3 回出る」「header-hero 間の
  dead band」— 階層・リズムの改善余地
- B /tools stat cell の label-value 対応、B /design-system table の
  列揃え — 微細な整列
- C /design-system hero の dead beige（MEDIA:NONE の意図的空間か）
