# §15 再制作 — 独立ビジュアルレビュー Pass A（修正前・中間ビルド評価）

- 実施日: 2026-12-10
- 対象: §15 共通正本への初回再制作ビルド（`s15-r1`、Desktop Light / Mobile Light 計 22 枚）
- レビュアー条件: 実装履歴・ソースコードを参照しない新規コンテキストの独立視覚レビュアー（マルチモーダル画像読取）。外部 `codex exec` はアカウント利用上限（2026-12-12 解除予定）により実行不可だったため、Goal §7 の方針に従い、実装文脈から分離された視覚入力レビュアーで同等の冷徹批評を実施した。

## 主な指摘（`[defect]` / 主要 `[polish]`）と解消対応

### 案 J（SCREENING ROOM）
1. **`[defect]` `/portfolio` の探索 UI が左縦インデックス＋右カードで案 K と構造類似**:
   - 対応: 上段フル幅シネマスクリーン＋下段 3 列スプロケット付きフィルムストリップデッキ（`REEL 01`〜`03`）へ全面再構成し、K（左縦台帳＋右標本）・L（上部横ピル＋傾斜作業台）との構造差別化を確定。
2. **`[defect]` Home 右下 `Projectorist` のクリップ枠崩れ**:
   - 対応: Panda CSS の動的テンプレートリテラルをインライン `style` に置き換え、`loading="eager"` 化。
3. **`[defect]` `/now` の `my-web-2026` が 1440×900 ファーストビューに収まらない・補助文字コントラスト不足**:
   - 対応: 2 列ダーク・ライブ上映ヒーローへ圧縮し、`my-web-2026` をファーストビュー内へ収容。キャプション・`PICTURE START` の明度を改善。
4. **`[polish]` `/about` 3 枚目の代表作品カードで `青春コンプレック / ス` の 1 文字折り返し**:
   - 対応: 年号をロール行（`MV制作 · 2026`）へ移し、タイトルを 1 行維持。

### 案 K（FIELD NOTES）
1. **`[defect]` `/portfolio` 左インデックスでの語中折り返し（`202 / 5`、`ウェブサ / イト`）**:
   - 対応: `shortTitle`（`宇部高専祭2025`）と `wordBreak: 'keep-all'` を適用し、不自然な途中改行を完全解消。
2. **`[defect]` Home 右下の `MeltyResearcher` 空スケルトン枠・二重 Melty**:
   - 対応: 空カードを削除し、実コンテンツの `NOTE.01 FIELD COLOPHON`（公開記録の読み方）へ置換。
3. **`[defect]` `/portfolio/$slug` の英語ラベル漏出（`"the plate pinned to the hero"`）および `宇部高専祭ウェブサイト2025` 折り返し**:
   - 対応: 日本語注記へローカライズし、`TitleRuns` による自然な改行制御と右列バランス調整（`OBSERVATION NOTE` + `Aulymo_v03`）を反映。
4. **`[defect]` `/now` モバイルの 33px 横はみ出し・曖昧な 4 点進捗グリフ**:
   - 対応: `FocusFacts` をモバイル折り返し許可（`overflowX: 0`）へ修正し、`主軸` / `並行` の明示ラベルへ置換。

### 案 L（WORKSHOP FLOOR）
1. **`[defect]` Home の水平継ぎ目線（`BenchSurface`）および 3 作品が 1440×900 に収まらない余白過多・二重 Melty**:
   - 対応: `BenchSurface` を `top: 0; bottom: 0` に統一し、上下パディングを圧縮して 3 作品すべてを 1440×900 ファーストビューへ収容。重複 `WorkshopLeadWorks` 帯とベンチ右下 `MeltyFigure` を撤去。
2. **`[defect]` `/portfolio` 上部ピルの重複年号（`宇部高専祭2025 2025`）**:
   - 対応: タイトル末尾に年号を含む作品では重複年号バッジを省略。
3. **`[defect]` `/portfolio/$slug` の `MultiSlice / r` 語中折り返し・モバイル横はみ出し**:
   - 対応: 全幅 `<h1>` に変更し、モバイルでは傾き（`tilt`）を無効化＋`overflowX: 'clip'` で `overflowX: 0` を達成。
4. **`[defect]` `/now` の灰色 `"NO COVER PUBLISHED"` プレースホルダー箱**:
   - 対応: プレースホルダー枠を廃止し、内容にフィットするタイポグラフィ中心の `JobTicket`（`alignSelf: 'start'`）へ刷新。
5. **`[defect]` `/about` のカード外へ浮いたテープ（`TAPE_EDGE_STYLE`）および重複ピン**:
   - 対応: `decor.tsx` のテープ配置基準をカード端へ修正し、均一なフラッシュタブへ整理。

上記すべての修正を反映・再ビルド・全ルート決定論監査（WCAG AA `axe` 0 違反、ジオメトリ 0 はみ出し）を通過したうえで、最終ビルドに対する Pass B 独立レビューへ進んだ（詳細は `independent-review-pass-b.md`）。
