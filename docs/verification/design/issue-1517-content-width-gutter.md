# Issue #1517（DS-1）検証記録 — コンテンツ幅・ガター規定のデザインシステム昇格

- **Issue**: #1517（親 #1484）
- **PR**: #1528（base: `release-0-25-0`、head: `1517`）
- **基準**: `origin/release-0-25-0` = `25ba1e8fd`（0.25.0 release assets staging 済み）で rebase 済み
- **検証日**: 2026-12-18
- **検証環境**: 専用 worktree（`~/.vibe/worktrees/my-web-2026-451045638194/issue-1517`）。`pnpm install --frozen-lockfile`、submodule 初期化済み。

## 実装サマリ

- `src/editorial/type/tokens.ts` — raw token `sizes.measure`（800px / 読書カラム）、`sizes.page`（1024px / ページキャンバス）を新設。`spacing.8`（32px）を追加し、Container の `paddingInline` ランプ `4 / 6 / 8`（16 / 24 / 32px）が全段プロジェクト token ファイル所有に。
- `panda.config.ts` — `theme.extend.tokens.sizes` に登録。
- `src/editorial/primitives/layout/Container.tsx` — `variant` prop（`default` = `sizes.measure` / `wide` = `sizes.page` / `fullBleed` = 上限なし・ガター維持）を `cva` レシピで実装（静的解決。`RECORD[prop]` 参照の silent-drop 回避、Issue #1110 の教訓）。実測・E2E 用の `data-container-variant` を出力。
- `src/editorial/primitives/blocks/PageSection.tsx` — 内部 Container を `variant="wide"` で明示し、既存セクションの 1024px キャンバスを不変に維持（互換移行）。
- スコープ内の直接呼び出し（about / admin / editorial error・loading / dotfiles freshness note）— `variant="wide"` を明示し描画幅を不変に維持。
- `src/editorial/layout-system.md` — §5.0「コンテンツ幅とガター」新設、§5.1 をバリアント中心に改訂。
- Storybook / テスト — `Container.stories.tsx` に 3 バリアントの story、`Container.test.tsx` 新設。
- **rebase 時の競合解消（1 件）**: `src/editorial/measurement/AnalyticsConsent.tsx`。旧コミットは同 band を `Container variant="wide"` へ置換していたが、trunk では #1509 により確認済みプレビューの consent band（`maxWidth: 56rem`、本文に根拠コメント付き）が復元されている。trunk 側の意図（56rem = スナップショットの `content` measure。band は page furniture であり reading column に揃える）を優先し **trunk 版を採用**。本ファイルは Issue #1517 の対象ファイル境界外であり、56rem は `sizes.measure`（800px）とも `sizes.page`（1024px）とも異なる band 固有の判断のため、無理にバリアントへは寄せていない（#1293 の全体調整に渡す残差として記録）。

## Proof 1 — 生成 CSS に token が出力され Container が消費する

`pnpm exec panda cssgen`（716 files 抽出）後の `styled-system/styles.css`:

- トークン定義: `--sizes-measure: 800px;` / `--sizes-page: 1024px;` / `--spacing-8: 32px;`
- Container レシピ出力（実クラス）:
  - `max-w_{sizes.measure}` → `max-width: var(--sizes-measure)`
  - `max-w_{sizes.page}` → `max-width: var(--sizes-page)`
  - `max-w_none`（fullBleed）
  - `px_4` / `md:px_6` / `lg:px_8` → `var(--spacing-4 / 6 / 8)`

`Container.tsx` は literal を一切持たず `default: { maxWidth: '{sizes.measure}' }` / `wide: { maxWidth: '{sizes.page}' }` / `fullBleed: { maxWidth: 'none' }` で参照する。未使用 token なし（`sizes.measure` / `sizes.page` / `spacing.8` はいずれも Container 経由で実 CSS に出力・消費される）。

## Proof 2 — gates

| gate | 結果 |
|---|---|
| `pnpm run validate:fast`（73 step の offline gate 一式） | **OK（exit 0、73/73 step 完走）** — rebase 後 trunk `25ba1e8fd` 上で再実行 |
| `pnpm exec tsc --noEmit` | pass（exit 0） |
| `pnpm run lint:check`（`biome lint .`）/ `pnpm run format:check`（`biome format .`） | pass（1906 files、指摘なし） |
| `pnpm run ui:contract:check` | pass（validate:fast step 13 内） |
| `pnpm run docs:contamination:check` | pass（3187 files、clean） |
| `pnpm exec vitest run src/editorial/primitives src/editorial/measurement` | 7 files / **167 tests pass**（Container.test.tsx を含む） |
| `pnpm run test`（validate:fast step 45 / vitest 全体） | **257 files / 4001 tests pass**（1 expected fail / 1 skipped は設計通りの negative fixture） |
| `pnpm exec storybook build` | pass（Preview built、exit 0） |
| `pnpm exec biome check .`（assist organizeImports 込み） | trunk 既存の 5 error（本 ticket 未触碰ファイル: `scripts/check-cf/secrets.mjs` ほか4、`src/home/hero.tsx`）。リポジトリの正 gate は `biome lint` / `biome format` であり両方 pass。trunk の checkout でも同 error を確認済み（本 PR 由来ではない） |

**本 ticket 起因で修正した gate**: `scripts/check-layout/stress.test.mjs` の fixture ミラー test（`still mirrors the Container width and its page margins`）は、従来 Container ソースから literal `maxWidth: '1024px'` を正規表現で読んでいた。DS-1 により幅が token 参照になったため、test を `wide` / `default` バリアントの `'{sizes.*}'` 参照を `tokens.ts` の `sizes` block から解決する形に更新（`scripts/check-layout/stress-fixture.mjs` 側の fixture CSS 実体は `sizes.page` = 1024px のまま不変）。単体再実行 41/41 pass、validate:fast 全体でも pass。

**環境メモ**: 本検証マシンの global git config に `url.*.insteadOf` 書き換えがあり、`tools:provenance:check` が fail するため `GIT_CONFIG_GLOBAL` を一時差し替えて実行した（checkout 内の実 submodule pin は 15/15 pass）。 trunk 由来の問題ではない。

## Proof 3 — 実測幅（default / wide バリアント）

実 Container を `react-dom/server` で静的出力し、**panda cssgen 後の実 `styled-system/styles.css` を適用して** Playwright（Chromium headless）で実測。`data-container-variant` で要素を特定。

| variant | viewport (幅) | 要素幅 (offsetWidth) | computed max-width | padding-inline | 内容幅 |
|---|---|---|---|---|---|
| `default` | desktop 1440 | **800px** | 800px (`--sizes-measure`) | 32px (`lg`) | 736px |
| `default` | mobile 390 | **390px**（full 幅） | 800px | 16px (`base`) | 358px |
| `wide` | desktop 1440 | **1024px** | 1024px (`--sizes-page`) | 32px (`lg`) | 960px |
| `wide` | mobile 390 | **390px**（full 幅） | 1024px | 16px (`base`) | 358px |
| `fullBleed` | desktop 1440 | 1440px（上限なし） | none | 32px | 1376px |
| `fullBleed` | mobile 390 | 390px | none | 16px | 358px |

- `default` = 読書メジャー 800px、`wide` = ページキャンバス 1024px が意図どおり実描画される。モバイルでは全 variant が viewport 幅（ガター 16px）に収まる。
- ガターランプの実測: base 16px（`spacing.4`）→ md 24px（`spacing.6`）→ lg 32px（`spacing.8`）。

## 影響一覧（default 反転 → 1024 → 800px に寄る無 props 呼び出し）

`default` を「読書メジャー 800px」に定義した結果、以下の **props なし `<Container>` 呼び出しは従来の 1024px から 800px に寄る**（`src/routes/**` と `src/home/**` は Issue の対象ファイル境界外のため本 ticket では触れていない）。ページ単位での `variant` 指定（`wide` 保持 or `default` 受け入れ）はオーナー判断事項として #1293 / 後続 ticket へ渡す:

- `src/home/chrome/composer.tsx` — L242（masthead）、L351 / L357 / L367（本文 section）、L482
- `src/home/chrome/footer.tsx` — L50
- `src/home/privacy/compact.tsx` — L86
- `src/routes/projects.dotfiles.tsx` — L75
- `src/routes/admin.login.tsx` — L100
- `src/routes/privacy.tsx` — L64
- `src/routes/contact.tsx` — L91
- `src/routes/tools.index.tsx` — L483
- `src/routes/portfolio/index.tsx` — L176
- `src/routes/tools.$slug.tsx` — L287 / L509 / L589

Home（`src/routes/index.tsx`）自身は 800px measure を自前の grid / `min(800px, ...)` で成立させており、API 破壊（props 必須化等）はない。既存呼び出しはすべて引数なしのまま型・実行ともに壊れない（互換移行）。

## 残事項

- 上記「影響一覧」の各ページを 1024px 幅に固定したい場合の `variant="wide"` 明示は、ページ側の後続調整（#1293 系）での判断。
- consent band（AnalyticsConsent）の 56rem は band 固有の値として残す（trunk #1509 の確認済みデザイン）。
