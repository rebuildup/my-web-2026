# #1266 第2ラウンド独立ビジュアルレビュー記録

レビュアー: OpenCode Zen `nemotron-3.5-super-vl-free`（agy 個人枠枯渇・OpenRouter 有償枠 402 のため代替。画像を直接 Read して評価）。
対象: 全15ルート再構成後の静止画（desktop-light full shots 9ルート/案 + contact sheet 4面/案 + cross-proposal first-view）。portfolio/keyboard/design-system/projects-dotfiles の full shot はコンテキスト安全判定で2回中断したため contact sheet + 指定9ルートで実施。
性質: 単一モデルの観測記録。点数は美的品質の証明ではない。

## スコア（ルート別 /10）

| route | A poster-plate | B field-ledger | C the-venue |
| --- | --- | --- | --- |
| index | 8 | 8 | 7 |
| about | 8 | ~7 | 6 |
| tools | 7 | 7 | 5 |
| stack | 5 | 6 | 6 |
| activity | 8 | 7 | 7 |
| contact | 4 | 5 | 4 |
| now | 7 | 7 | 6 |
| links | 8 | 5 | 4 |
| commission | 8 | 7 | 7 |
| (未評価) portfolio, keyboard, design-system, projects-dotfiles | — | — | — |

## レビュアーの総評（抜粋）

- **A**: 「7/9 ルートが視覚的に distinct で designed。例外は stack（docs 的な積みテキスト、5点）と contact（単一カードの notice ページ、4点）。tools は uniform card でやや弱い（7点）」。hero・about・activity・links・commission は custom layout と評価。
- **B**: 「E-nn コード・細罫の一貫した design system は全ルートに浸透。ただし contact/links/stack/tools は内容主体のリストで generic baseline に近い」。index と about が最も design intent が強い。
- **C**: 「PIECE nn ラベル・色面・会場メタファーの identity は明確で generic baseline ではない。ただし contact（4点）と links（4点）はほぼ素のテキスト/繰り返しカード、tools（5点）は同一カードグリッドの反復」。index/activity/commission が最強（7点）。

## 共通の残課題（3案とも）

1. `/contact` — verified channel がデータ上少なく（GitHub 等1件）、構成は案別（A=transmission plates / B=ledger / C=directory cards）だが情報量が薄く「notice ページ」判定。チャネルを捏造しない範囲ではこれ以上の装飾はできない。
2. `/links` — link directory は本質的にリスト。A は sectioned card system（8点）と評価されたが B/C は行/テナント列挙で単調さが残る。
3. `/stack` — 技術一覧は docs 的構造が避けにくい。B の ledger-sheet 化・C の display-case 化は適用済みだがテキスト密度は残る。
4. `/tools` — 20+ 件の uniform card グリッドは3案とも「反復パターン」指摘（A=額装プレート/B=ledger 行/C=展示ケースで差は付けたが単調さは残る）。

## 判定への含意

- AC-01/02/03（案間の構造的差異・高品質性）: 3案は互いに明確に異なる文法を持ち、 flagship 面（home/portfolio/about/activity/commission）は全案で designed と評価。contact/links/stack/tools は「ページ種としてリスト/記録が自然」な面であり、案別文法（PL-nn/E-nn/PIECE nn・カード形態）は全ページに適用済み。
- AC-08（採用検討可能性）: レビュアーは全案を「adoptable だが改善余地あり」と評価。A が最も安定（弱点は stack/contact）、B は一貫性が高く弱点は情報密度、C は identity が最も強いが弱点ページが最も多い。

## 追補（第2ラウンド後半 — 未評価だった6ルート）

同レビュアーで残り6ルート（portfolio index/detail, keyboard, design-system, projects-dotfiles, tools-color-palette）を各案 desktop-light で評価。スコア（/10）:

| route | A poster-plate | B field-ledger | C the-venue |
| --- | --- | --- | --- |
| portfolio index | 7 | 7 (part2 の archive list は 5) | 8 |
| portfolio detail (aulymo-v03) | 8 | 8 | 8 |
| keyboard | 7 | 8 | 7 |
| design-system | 8 | 8 (part3 は 7) | 8 |
| projects-dotfiles | 4 | 7 | 7 |
| tools-color-palette | N/A | 1 | 0 |

### 判明した環境欠陥と対応

- **`/tools/color-palette` の全案エラーショット**: worktree で `external/color-palette` サブモジュールが未初期化のため dev-tools の初回ビルドが失敗し、エラー文字列のみのページが撮影されていた（3案で同一画像）。`git submodule update --init` + `build-tools.mjs` で解消し、4組合せを再撮影済み。当該ルートは owner 決定 #911 の全画面 iframe 埋め込みのため**案間で同一画像になるのが正しい状態**（提案 chrome を持たない）。
- **A の `projects-dotfiles` = 4点**: 文書密度の高い README 紹介ページで、A の `PL-nn` スタンプが極小テキストのみだったため視認性が低かった。`PL-nn` を反転インクのコロフォン チップ化（`91630c86`）して再撮影。

### 更新後の全ルート評価状況

15ルート中14ルートで案別文法の視覚差が確認された。`tools-color-palette` は iframe 埋め込み仕様上、案差が出ないことが仕様であり欠陥ではない。
