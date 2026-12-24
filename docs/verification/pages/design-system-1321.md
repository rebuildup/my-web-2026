# 公開 `/design-system` を「実装が使っている語彙」だけに縮める — 実測記録（第 1 段）

Issue #1321（親 #1551、v0.26.3 本番再監査）。owner 指摘は

> 現在のデザインシステムは意味を成していない。巨大なコンポーネント見本集と実ページが乖離している。
> 公開 URL は維持したまま、実際の Home / 各ページで使用し成立している設計語彙だけをコンパクトに示す。
> 利用者に不要な内部規約・デバッグ・variant 羅列は公開面に置かない。機械的な 49 セクション、
> 過去の使用していない primitive、冗長な説明を削除。ページの存在意義は実例で伝える。

この記録は **第 1 段**（公開面の構成削除 + 共通化）の実測である。計測用フィクスチャの非公開化は
第 2 段として残っている（§7）。

## 1. 変更前（本番 v0.26.3 と同じ tree、production ビルド実測）

| 幅 | ページ高 | 名前付き `<section>` | `<section>` 総数 | セクション index |
| --- | --- | --- | --- | --- |
| 1280 | 22,583 | 32 | 50 | 11 アンカー |
| 1440 | 22,652 | 32 | 50 | 11 アンカー |
| 390 | 30,828 | 32 | 50 | 11 アンカー |

内訳（1280、主要ブロック）: color 3,632 / typography 2,110 / spacing 490 / surface 688 /
tone matrix 2,830 / interactive states 1,165 / status 793 / image 3,145 / CJK 3,162 /
table & code 2,171 / composition（ADR-0023 の原語デモ）。

## 2. 削除したもの

| ブロック | 何だったか | なぜ消したか |
| --- | --- | --- |
| Status / category matrix | 状態 + 4 分類の記号を並べた一覧 | 語彙ではなく台帳。分類色は 01 色がすでに実例で示す |
| Interactive states matrix | 4 系統 × 4 状態の静的グリッド | 「variant 羅列」。実部品を 1 つずつ置く 05 部品と状態に置換 |
| Color ramp（5 段 × 4 系統） | raw palette の階調 | 内部実装の数値。公開面の語彙ではない（semantic layer のみ残す） |
| Token 台帳 | 全 semantic token の hex 表 | 同上。contrast の検証値であって、訪問者が使う語彙ではない |
| Section index（11 アンカー） | 24k px のページを走査するための索引 | ページが短くなれば不要。索引自体が「大きすぎる」ことの症状だった |
| Composition primitives | 12 トラック / Breakout / Overlap の宣言的デモ | ADR-0023 の原語デモ。実ページの consumer が無く、`composition.stories.tsx`（Storybook / 内部）が同じ原語を持つ |

削除したファイル: `sections/color/Accents.tsx`、`sections/widgets/InteractiveStates.tsx`、
`sections/layout/Composition.tsx`。`quality/ui/contract.json` の該当 allowlist 7 件も撤去
（`--emit-allowlist` で署名を再生成し、stale 0 にした）。

## 3. 残した構成（公開面）

1. 入口: `Design System · 実装から` + h1 + 1 行（実装が正本であること）+ **実例ページへのリンク**
   （ホーム / 自己紹介 / 制作物 / ツール / 連絡）
2. 01 色 — 地の墨役割・分類 4 系統・状態・操作
3. 02 文字 — 出荷している scale と 3 family
4. 03 幅と余白 — 800 / 1024 の 2 段と spacing step
5. 04 面 — canvas / surface / accent.surface の 3 段
6. 面の地 — 8 tone（tone × variant 対比ゲートの実測対象）
7. 05 部品と状態 — 実 Button / TextLink / Panel / Badge を 1 つずつ + 出荷中の reaction dialog
8. 画像の枠 / 表とコード / 禁則処理 — 計測用フィクスチャ（説明文で「計測用」と明示）

`h1` は `<main>` の**外**に出ていた（page 唯一の見出しが、それが名指す領域の外にある）。
Issue #1321 で `<main id="design-system-main">` の内側へ移し、`SkipLink` も付けた。

## 4. 変更後（同じ tree、同じ計測）

| 幅 | ページ高 | 名前付き `<section>` | `<section>` 総数 |
| --- | --- | --- | --- |
| 1280 | 22,583 → **17,653**（−21.8%） | 32 → **30** | 50 → **41** |
| 1440 | 22,652 → **17,653** | 32 → 30 | 50 → 41 |
| 390 | 30,828 → **25,099**（−18.6%） | 32 → 30 | 50 → 41 |

横 overflow は 0（1280 / 1440 / 390）。

残る高さの大半は **計測用フィクスチャ**（tone 2,830 / image 3,145 / CJK 3,162 / table 2,171 ≈ 11,300px）で、
これが第 2 段の対象である（§7）。

## 5. 共通化（#1619 と並行）

`/tools`（#1560）`/contact`（#1558）`/design-system`（この単位）が同じ
`css(bodySansMd, { margin: '0', textWrap: 'pretty' })` を書いており、UI contract **C-7** が
duplicate group として検出した。`bodySansMdPretty`（`src/editorial/primitives/type/shared-styles.ts`）
を追加して 3 箇所を置換 → C-7 duplicate 0。

## 6. 検証

- `node scripts/check-ui/contract.mjs` — 0 violation / 386 suppressed / **0 stale / 0 duplicate**
- `pnpm run knip:check` — 0 new（削除した 3 ファイルの export を残さない）
- `npx tsc --noEmit` — clean
- Playwright（`/design-system` に依存する 5 spec）: **56 pass / 1 skipped**
  — `a11y/system-tones.spec.ts`（tone × variant の実画面対比）、`image-cls.spec.ts`（枠予約）、
  `a11y/keyboard-navigation.spec.ts`（dialog の focus trap）、`a11y/public-routes.spec.ts`（axe）、
  `nav.spec.ts`（shell / aria-current）
- `pnpm run validate:fast` — 75/75

## 7. 第 2 段（この単位の外、#1321 の残り）

計測用フィクスチャ（tone matrix / image CLS / table & code / CJK）を公開ページから
**非公開の計測面**へ移す。理由と制約:

- どれも実ブラウザで DOM を測る harness が読む（`tests/browser/a11y/system-tones.spec.ts`、
  `tests/browser/image-cls.spec.ts`、`scripts/capture-a11y/code/snippet.mjs`、
  `scripts/cjk-line/break-measure.mjs`）。**Storybook は代替にならない** —
  `scripts/cjk-line/break-measure.mjs` の冒頭が記録しているとおり、この repo の
  storybook build は preview `iframe.html` を出さない（既知の欠陥）。
- 移動先の新ルートは 1 本の追加で済まない: `scripts/_seo/status-contract.mjs`（status 行列、
  route tree に対して網羅検査）、`src/editorial/share/contract.json`（OGP 契約の網羅）、
  `quality/composition-contract.json`、`scripts/publication/surface.mjs`（公開面 snapshot）、
  `scripts/tasks/client-bundle.mjs`（bundle 予算）、`tests/browser/compat/contract.ts`、
  axe manifest — これらを同時に更新する必要がある。よって独立 unit とする。
- 移動が済めば `/design-system` は約 6,000px（語彙 5 節 + 実例）まで落ちる見込み。
