# Issue #1571 — `/projects/dotfiles` 再構成の視覚証跡

`rebuildup/my-web-2026` ブランチ `1571-shots`。レビュー用の実 PNG
(PC 1280px / SP 390px、同一条件・フルページ) を置く。撮影元は worktree
`.tmp/worktrees/1571` (ブランチ `1571`) のローカル dev server
(`MY_WEB_2026_DATA_SOURCE=local`)。

## 並置 (Before / After / Home)

- [composite-pc.png](./composite-pc.png) — PC 1280px
- [composite-sp.png](./composite-sp.png) — SP 390px

## 単体

- [before-pc1280.png](./before-pc1280.png) / [before-sp390.png](./before-sp390.png) — 改修前 (origin/main e7a44e5b7 時点)
- [after-pc1280.png](./after-pc1280.png) / [after-sp390.png](./after-sp390.png) — 改修後 (1571 HEAD)
- [home-pc1280.png](./home-pc1280.png) / [home-sp390.png](./home-sp390.png) — 視覚正本 Home (同一ワークツリーから撮影、画像 74/74 読み込み確認済み)

## 確認項目

- 機械的な「01 —」「02 —」等の番号 eyebrow を撤去した。
- 境界セクションを 12 トラックの非対称図式に再構成: dotfiles 主役面
  (span 7、エージェント chip 群 + 実行時 secret 注入) + pc-setup 補助面
  (span 5) + リポジトリ直下リストを主役面の直下に配置。
- 関連リポジトリ・来歴テーブルを白い丸角 Panel に面化し、raised/sunken
  の交互縞を解消 (freshness の sunken ストリップは保護のため維持)。
- PageHero・freshness 状態・pinned commit・README 抜粋 Disclosure・来歴
  全項目は保護。snapshot schema / reader (`snapshot.ts` / `types.ts`) は
  非変更。
