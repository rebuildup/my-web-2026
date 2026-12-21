# Issue #1561 — /keyboard 再構成 証跡

`/keyboard`（read-only キーボード配列リファレンス）のプレゼンテーション chrome を
Home トーンへ再構成した Draft PR の視覚証跡。コミット済みスナップショット・
パーサ・キー位置ジオメトリ・safe display model は不変で、表示面のみの変更。

## 並置スクショ（Before / After / Home）

- PC 1280px: `keyboard-pc1280-compare.png`
- SP 390px: `keyboard-sp390-compare.png`

## After 単体

- PC 1280px: `after-keyboard-pc1280.png`
- SP 390px: `after-keyboard-sp390.png`

## 撮影条件

- 同一 worktree（`.tmp/worktrees/1561`）、同一シード（D1 projects=73 / media=160）、
  Before = `origin/main` 実装直前、After = ブランチ `1561` HEAD。
- Home は同一 worktree の `/`（全 74 画像の読み込み完了を確認済み）。
- データソース: `MY_WEB_2026_DATA_SOURCE=local` のローカル D1 + R2。

## 主な変更点（表示 chrome のみ）

- インタラクティブな図（プラットフォーム / レイヤー切替、キー配置図、key detail）を
  1 枚の白い丸角 Panel の主役ブロックへ再配置（wide キャンバス、rhythm=feature）。
  同期状態は Panel 上のコンパクトなメタ行に縮約し、`tone="sunken"` / `tone="raised"`
  の帯と `01 —` 〜 `04 —` の機械的番号 eyebrow は撤去。
- 「二段階で決まる」は macOS / Windows の 2 枚の白い Panel に、モノ番号の縦積みではなく
  ノード付き縦棒レール（タイムライン型）で手順を図式化。
- 採用 status 文は白 Panel で提示。key detail は主役 Panel 内の subtle well。
- 図の内部横スクロール契約（ラベル付き region、390px で overflow > 0、ページ全体の
  横スクロールなし）は維持。既存機能・データ・リンク・アクセシビリティ挙動は不変。
