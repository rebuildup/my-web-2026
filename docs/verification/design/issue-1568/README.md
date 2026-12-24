# `/commission` — Home トーン再構成の確認手順（Issue #1568）

確定 tree: ブランチ `1568` の HEAD（PR #1699）。撮影は `pnpm run build` 済みの
`vite preview` に対し、Playwright `chromium`・`deviceScaleFactor: 1`・full-page PNG で
行った（`prefers-color-scheme` は既定の light、解析同意バーは「拒否する」で閉じた状態）。

## 画像の置き場所

**画像はこのブランチに置かない。** `#1551` の「画像は PR artifact・非 landing 固定 SHA 等に
一時提出し、repo 本体へ証跡を再蓄積しない」に従い、確定 tree の実画面は証跡専用ブランチ
`evidence-0-26-4-stack` の固定 SHA に置いてある（このブランチはマージしない）。

- 固定 SHA: `18c09ab26e892440c62e709c852e3a3555d20645`
- 一覧: `docs/verification/design/stack-tip/INDEX.md`
- `/commission` の 3 面（`commission-pc1280.png` / `commission-pc1440.png` / `commission-sp390.png`）
- Home 基準面（`home-pc1280.png` / `home-pc1440.png` / `home-sp390.png`）

v0.26.3 本番の Before は、当該リリースの full-page キャプチャ（1280×900 / 390×844）を
PR #1699 のコメントに添付している。**旧デザインの監査 PASS は今回の受入に含めない**
（#1551 / `AGENTS.md` §6）。

## 構成の意図（before → after）

| 面 | before（v0.26.3） | after（本 tree） |
| --- | --- | --- |
| ヒーロー | 見出し＋説明文＋3 つの非対話 Badge＋Status 節が別ブロック | 見出し＋冒頭文（3 領域を文で明示）＋受付状況パネルを右カラムに並置。重複ピルは削除（#1551 要件 2） |
| 受付状況 | 独立セクション | ヒーローの aside（1 画面目でページの主題を示す） |
| 依頼できる内容 | 縦積みの用語リスト | 2 列カード（PC）／縦積み（SP）。各項目は名称＋補足の 2 行 |
| 依頼の流れ | 縦積みの番号付きリスト | 3 列 × 2 段の番号付き図式（PC）／縦レール（SP） |
| 見積もりに必要な情報 | 1 列の箇条書き | 2 列の番号付きグリッド（PC）／縦積み（SP） |
| 使用ソフトウェア | 4 列グリッド＋背景パネル | 2 列の見出し＋インライン列挙。パネルは廃止 |
| 連絡方法 | テキストのみ | `/contact` への操作を 1 つだけ置く |

## 受入条件との対応

- 範囲・進め方・連絡導線を図式化: 「依頼の流れ」が PC で 3 列 × 2 段、`ProcessSection` の
  レールは `md` 以上で非表示（SP は縦レール維持）。
- 料金・納期・追加サービスは追加していない（`logic.ts` の語彙のみ使用）。
- contact 共通ファイルは変更していない（変更は `src/contact/commission/**` と
  `src/routes/commission.tsx` に閉じている）。

## 機械検証（確定 tree）

| ゲート | 結果 |
| --- | --- |
| `npx vitest run src/contact` | 3 files / 44 tests pass |
| `npx tsc --noEmit` | clean |
| `npx biome check` | clean |
| `pnpm run layout:check` | ALL GATES PASS（1280 / 1440 / 390 / 375 × 14 面） |
| `pnpm run ui:contract:check` | 0 violation / 210 suppressed / 0 stale |
| `pnpm run validate:fast` | 75/75 step OK |
| `pnpm run docs:contamination:check` | clean |
