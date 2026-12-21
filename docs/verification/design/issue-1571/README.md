# Issue #1571 — `/projects/dotfiles` 再構成の視覚証跡

`rebuildup/my-web-2026` ブランチ `1571-shots`。レビュー用の実 PNG
(PC 1280px / SP 390px、同一条件・フルページ) を置く。撮影元は worktree
`.tmp/worktrees/1571` (ブランチ `1571`) のローカル dev server
(`MY_WEB_2026_DATA_SOURCE=local`)。

ラウンド4再提出 (HEAD `eae078a16`) で After / composite / 状態 PNG を
撮り直した。Before と Home は base が `e7a44e5b7` から不動のため
前回撮影分を維持。 consent の状態は全 PNG で同一 (同意済み chip 表示)。

## 並置 (Before / After / Home)

- [composite-pc.png](./composite-pc.png) — PC 1280px
- [composite-sp.png](./composite-sp.png) — SP 390px

## 単体

- [before-pc1280.png](./before-pc1280.png) / [before-sp390.png](./before-sp390.png) — 改修前 (origin/main e7a44e5b7 時点)
- [after-pc1280.png](./after-pc1280.png) / [after-sp390.png](./after-sp390.png) — 改修後 (1571 HEAD `eae078a16`)
- [home-pc1280.png](./home-pc1280.png) / [home-sp390.png](./home-sp390.png) — 視覚正本 Home (画像 74/74 読み込み確認済み)

## 代表的な状態 (実サイズ)

- [after-structure-pc1280.png](./after-structure-pc1280.png) /
  [after-structure-sp390.png](./after-structure-sp390.png) — 構造図セクション
  (pc-setup 下層面 → bootstrap コネクタ → dotfiles 主役面)
- [after-excerpt-open-pc1280.png](./after-excerpt-open-pc1280.png) /
  [after-excerpt-open-sp390.png](./after-excerpt-open-sp390.png) — README 抜粋
  Disclosure 展開後 (全 5 セクション)
- [after-provenance-open-pc1280.png](./after-provenance-open-pc1280.png) /
  [after-provenance-open-sp390.png](./after-provenance-open-sp390.png) — 来歴
  Disclosure 展開後 (pinned commit / blob / 日付 / availability)

## 確認項目 (ラウンド4再提出)

- Hero を目的の一文 + README lead (出典・本文は保護) に集約。意味の弱い
  件数 (impact counts) と重複する導入説明・badge 群を削除。
- pc-setup と dotfiles を 1 枚の縦 2 層構造図へ: pc-setup 補助面
  (`Panel subtle`) → bootstrap 完了後コネクタ → dotfiles 主役面
  (`Panel surface` + accent badge)。3 責務は定義行で、各行が上流 README
  の該当セクション (Principles / Agent configuration / Agent launcher /
  Decisions and research) へリンクし、リポジトリ直下リストを主役面の
  内部 (Layout) に接地的に配置。
- 関連リポジトリの孤立セクションを廃止 — pc-setup が構造図の下層そのもの。
- 来歴を補助情報へ階層化: 閉じた状態でも pinned revision (`README @
  237af59`) と最終確認日が 1 行で見え、全項目 (commit / blob / 日付 /
  availability) は Disclosure 内で参照可能。白い Panel は廃止。
- freshness 状態 (sunken ストリップ)・README 抜粋 Disclosure・出典・
  pinned commit は保護。snapshot schema / reader (`snapshot.ts` /
  `types.ts`) は非変更。
