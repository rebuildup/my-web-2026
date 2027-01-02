# bd34edb65 修正前の反例（counterexample）

凍結候補 `bd34edb6503`（PR #1830 統合直後）の全経路実測で検出した
2 件の非回帰不整合の証拠。#1831 / PR #1832 で修正し、`8b42a56c9` の
再実測（同ディレクトリ階層の `../8b42a56c9/`）で解消を確認した。

## skip-link（実操作タスク、390px / 1280px）

- 期待: 最初の Tab でフォーカスが `本文へスキップ`、Enter で `#about-main`。
- 実測: 最初の Tab のフォーカスが `samuido`（ナビのブランドリンク）。
- `/privacy` `/portfolio` `/tools` には SkipLink 自体が存在しなかった
  （`__root.tsx` が `PublicNav` を `Outlet` より先に描画する構造が原因）。
- 証拠: `actions/actions.json`（両幅 FAIL）、`actions/*-skip-link-error.webp`。

## external-home（ジャーニー、390 / 820 / 1280px）

- Home の GitHub アイデンティティリンクが `target="_blank"` 無しで
  同一タブ遷移していた。同ファイル内の他の外部リンクはすべて別タブ。
- 証拠: `journeys/records.json`（`external-home` が ok 無し）、
  `journeys/*-external-home-error.webp`。

## 修正後の対応証拠

`../8b42a56c9/actions/actions.json` で skip-link 両幅 OK、
`../8b42a56c9/journeys/records.json` で external-home 全幅 OK
（1280 では `samuido の GitHub（@rebuildup）` → `https://github.com/rebuildup`
を新規タブ遷移として捕捉）。
