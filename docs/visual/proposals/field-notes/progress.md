# FIELD NOTES（観察帖）— 実装進捗

Issue #1266 / proposal K。ブランチ `1266-proposal-k`、worktree `my-web-2026-1266k`。

## 完了

- `note.*` セマンティックトークン追加（`src/editorial/semantic-tokens.ts`）:
  `paper` / `stock` / `grid` / `margin` / `tape` / `flag.{important,reference,done}`。
  light = コピー紙 + 赤罫線、dark = 「暗い実験ノート」。flag は必ず文字と併記（WCAG 1.4.1）。
- 生成テクスチャ `public/v2/k/`（grid-light/dark, grain, stitch-light/dark,
  tape-light/dark, arrow-sketch）を手書き SVG でコミット。
  `quality/asset-license-inventory.json` に `field-notes-textures` レコード追加
  （repository-generated / MIT、監査 PASS）。
- `src/editorial/field-notes/` ビジュアルキット新設（display-only、binding/route 非依存）:
  - `FieldLog` — ノート地面（紙色 + 方眼 + grain + 製本スパイン。`viewport={false}` で高さいっぱいを譲れる）
  - `FieldSection` / `FieldHeading` — 章見出し文法（`CH.n —` eyebrow + FIG スタンプ）
  - `FieldPaper` / `Tape` / `FigStamp` / `MarginNote` — 台紙・マスキングテープ・図版番号・欄外注
  - `ObservationEntry` — 採取日 → 観察 → 考察 の 3 拍カード
  - `SpecimenFigure` — 切り抜き写真（テープ + FIG + 欄外注 + sketch 矢印）
  - `Postcard` — 葉書面（連絡先 CTA 用）
  - `MeltyResearcher` — 調査員 Melty の inline ポーズ（observe/record/discover、gaze は reduced-motion で停止）
  - `Reveal` — 印画紙を押し込むスクロール登場（transition のみ、SSR/無 JS で最終状態）
- Home（`/`）: `src/home/fieldlog/Hero.tsx` 新設 — 「FIELD LOG — 本日の観察」の日付入り
  エントリ、採取物 SpecimenFigure（`home-hero-work` / `data-slug` フック維持）、
  MeltyResearcher、残り採取物の ObservationEntry、目次 EditorialIndex。
  `composer.tsx` を FieldLog で包み、Works/Status を FieldSection、Contact を Postcard に。
  7 セクション契約・h1・skip link・reactions/counter/status/ads/privacy は全て維持。
- Portfolio index: `FieldLog` ground + ヒーローに CH.00 スタンプ、
  Selected/Archive/Commission を FieldSection/FieldHeading + FIG スタンプ化。
- Portfolio detail: 表紙をテープ留めの標本シート化（Tape + FIG.01）、欄外に MarginNote。
- Tools index: FieldLog ground + 2 セクションを FieldSection 化。
  Tools detail: `ToolChrome`（404/blocked/disabled の 3 状態）を FieldLog 化。
  **埋め込み iframe 状態は chrome 無しのまま**（owner decision #911 維持）。
- その他公開ルート（about/now/stack/activity/contact/commission/keyboard/links/
  projects.dotfiles/design-system）: `FieldLog` で包んで全サイトを一冊のノートに。
- 併せて composition-contract の `heroVariant` 未宣言を修正:
  about/tools/stack/activity/now/keyboard の hero `PageSection` に `hero="statement"` を付与
  （CL-14 FAIL の解消。契約はもともと statement を宣言していた）。

## 検証

- `pnpm exec tsc --noEmit` — clean
- `pnpm exec biome check`（変更ファイル）— clean
- `node scripts/check-architecture.mjs` — OK
- `node scripts/check-reduced-motion.mjs` — OK（field-notes は animation を持たず、
  Reveal は transition のみで reduced-motion 下では hidden を arm しない）
- `node scripts/check-asset-licenses.mjs` — OK（field-notes-textures reviewed）
- `pnpm build` — OK
- `vitest run src/portfolio/components src/home` — 363 tests pass
- `composition:collect` + `composition:lint`（dev server + local D1 migrate 後）:
  13 ルート中 12 PASS。`portfolio-detail` のみ CL-6 FAIL — ローカル開発環境で
  `/media/...` のオブジェクトが存在せず画像が 404（portfolio index も CL-13 で
  21 枚の画像失敗を警告）。メディア実体がある環境では解消する見込み。コード起因ではない。

## 既知の残件 / ギャップ

- `src/home/hero.tsx`（旧 Hero）は `hero.stories.tsx` が参照するため残置。
  本番ルートからは未使用。
- portfolio-detail の CL-6 はローカルメディア不在による環境要因（上記）。
- 各ページの章番号・FIG 採番は手動。今後ページが増えたら採番規約の明文化が望ましい。
- e2e smoke（playwright）は未実行。契約フック（h1/section ids/testids）はコード上維持済み。
