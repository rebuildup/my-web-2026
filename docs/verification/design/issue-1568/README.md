# `/commission` — Home トーン再構成の実画面証跡（Issue #1568）

確定 tree: ブランチ `1568` の HEAD（PR #1699）。撮影は
`pnpm run build` 済みの `vite preview`（`http://127.0.0.1:3010`）に対し、
Playwright `chromium`・`deviceScaleFactor: 1`・full-page PNG で行った。
`prefers-color-scheme` は既定（light）。

| ファイル | 面 | viewport | 内容 |
| --- | --- | --- | --- |
| `before-pc1280.png` | `/commission` | 1280×900 | v0.26.3 本番（旧デザイン） |
| `before-sp390.png` | `/commission` | 390×844 | 同上 |
| `after-pc1280.png` | `/commission` | 1280×900 | 本 Issue の確定 tree |
| `after-sp390.png` | `/commission` | 390×844 | 同上 |
| `home-pc1280.png` | `/` | 1280×900 | 座標整合の基準面（Home） |
| `home-sp390.png` | `/` | 390×844 | 同上 |

- before は v0.26.3 本番の取得済み full-page キャプチャを再掲したもの。
  after は本ブランチのビルド結果で、**旧デザインの監査 PASS は今回の
  受入に含めない**（`AGENTS.md` §6 / #1551）。
- full-page の高さは after が PC 2601px / SP 3829px、before が PC
  3634px / SP 4471px。情報を落とさずに縦積みを圧縮した結果である。

## 構成の差分（意図）

| 面 | before（v0.26.3） | after（本 tree） |
| --- | --- | --- |
| ヒーロー | 見出し＋説明文＋3 つの非対話 Badge（Web 開発 / アプリケーション開発 / 映像制作）＋Status 節が別ブロック | 見出し＋冒頭文（3 領域を文で明示）＋受付状況パネルを右カラムに並置。重複ピルは削除（#1551 要件 2） |
| 受付状況 | 独立セクション | ヒーローの aside（ページの主題が「受付停止」であることを 1 画面目で示す） |
| 依頼できる内容 | 縦積みの用語リスト（開発 / 映像の 2 見出しの下に 4 項目ずつ） | 2 列カード（PC）／縦積み（SP）。各項目は名称＋補足の 2 行 |
| 依頼の流れ | 縦積みの番号付きリスト | 3 列 × 2 段の番号付き図式（PC）／縦レール（SP） |
| 見積もりに必要な情報 | 1 列の箇条書き | 2 列の番号付きグリッド（PC）／縦積み（SP） |
| 使用ソフトウェア | 4 列グリッド＋背景パネル | 2 列の見出し＋インライン列挙。パネルは廃止 |
| 連絡方法 | テキストのみ | contact channel への操作（`/contact` へのリンク）を 1 つだけ置く |

## 受入条件との対応

- 範囲・進め方・連絡導線を図式化: 「依頼の流れ」が PC で 3 列 × 2 段の
  図式、`ProcessSection` のレールは `md` 以上で非表示（SP は縦レール維持）。
- 既存の料金・条件等を根拠なく追加しない: 料金・納期・追加サービスは
  追加していない。`logic.ts` の `COMMISSION_STEPS` /
  `COMMISSION_REQUIREMENTS` / `COMMISSION_SOFTWARE` の語彙のみを使用。
- contact 共通ファイルを変更しない: 変更は
  `src/contact/commission/**` と `src/routes/commission.tsx` に閉じている。

## 機械検証

| ゲート | 結果 |
| --- | --- |
| `npx vitest run src/contact` | 3 files / 44 tests pass |
| `npx tsc --noEmit` | clean |
| `npx biome check` | clean |
| `pnpm run layout:check` | ALL GATES PASS（1280 / 1440 / 390 / 375 × 14 面・60 cells） |
| `pnpm run ui:contract:check` | 0 violation(s) / 210 suppressed / 0 stale |
| `pnpm run validate:fast` | 75/75 step OK |
| `pnpm run docs:contamination:check` | clean |
