# Issue #1392 — wave-4 spatial grammar の残ページ展開エビデンス

Issue #1386 が `/` と `/portfolio` に確立した spatial 構成
（`docs/visual/spatial-direction-2026.md`、spine station / field
ribbon / Melty traverse / ticker / reveal）を、残りの公開ページへ
展開した実装の視覚エビデンス。全ページ `production-readonly`
データで描画し、スクロール連動の可逆モーションが本番データ上で
成立していることを記録する。

## 対象ルートと構成

| ルート | station | ticker | Melty | 備考 |
| --- | --- | --- | --- | --- |
| `/about` | A.00–A.08 | 外部ハンドル | なし | `PetCompanion` が actor 役を継続。装飾 hue field はページ契約で禁止のため ribbon なし |
| `/now` | N.00–N.03 | プロジェクト名 | N.00/N.01/N.02 + exit wave | `NowHero` が protagonist を継続 |
| `/stack` | S.00–S.NN + EXIT | 技術名 | hero + 各 ledger 節 + exit wave | `StackAtlas` が protagonist を継続 |
| `/activity` | A.00–A.02 | 記録タイトル | A.00/A.01 + exit wave | highlight band が protagonist を継続 |
| `/tools` | T.00–T.02 | ツール名 | T.00–T.02 | media-band hero が protagonist を継続 |
| `/keyboard` | K.00 | レイヤー名 | K.00 | read-only catalog が protagonist を継続 |
| `/projects/dotfiles` | F.00 | セクション見出し | F.00 | 検証済み snapshot が protagonist を継続 |
| `/contact` | C.00 | verified channel | C.00 | fail-closed channel list が protagonist を継続 |
| `/links` | L.00 | リンク先タイトル | L.00 | verified inventory が protagonist を継続 |
| `/commission` | M.00 | サービス名 | M.00 | parked status notice が先頭を継続 |
| `/design-system` | Y.00 | トークンパス | Y.00 | token ledger が protagonist を継続 |

`/tools/$slug` は iframe 埋め込み / placeholder の配信面であり、
editorial 構成を持たないため対象外（`e2e/compat` と
`check-a11y-heading-landmarks` が `main: 'none'` を登録済み）。

## ファイル一覧

各ルートディレクトリに 3 点:

- `prod--desktop.webp` — 1440px 全頁静止画
- `prod--mobile.webp` — 390px 全頁静止画
- `scroll-hover.webm` — 1440px でのスクロール掃引 + ホバー通過動画

`design-system/` と `stack/` のモバイル静止画は全頁高さが
WebP の寸法上限を超えるため PNG のまま保存（#1386 と同じ扱い）。

## 撮影条件

- `pnpm run dev:production-data`
  （`MY_WEB_2026_DATA_SOURCE=production-readonly`、port 3000）で
  起動し、実際の本番 D1/R2 リードで描画。
- 静止画は全頁（`fullPage`）スクリーンショットを WebP q82 に変換。
- 動画はページ高を等分スクロールした後、先頭の実リンクへホバー
  する一連の操作を Playwright `page.video` で録画。
- 撮影スクリプト: `tools/capture.mjs`（`EVIDENCE_BASE_URL` で
  対象 origin を差し替え可能）。

## 実装メモ

- 全ページ `SpatialStage` + `SpatialRail` + `GrainOverlay` で包み、
  `SpatialSection` の `station` が spine 上の A.xx/N.xx/… を刻む。
- ticker は各ページが既に公開している実データ（プロジェクト名、
  技術名、チャンネル名、トークンパス等）を `slice(0, 24)` で
  bounded にしたもの — 第二の情報源ではなく chrome。
- `MeltyActor` はセクション進捗 0→1 の schedule で pose を遷移し、
  `SpatialBus` の 1-viewport 仲裁で同時に 1 体だけが可視。
  reduced-motion では bus が attach されず resting state のまま。
- `/about` は `PetCompanion` が既に actor 役のため Melty を置かず、
  InterestsSection の「装飾 hue field 禁止」契約に従い ribbon も
  置かない。
- actor / OrbitLabel / exit sprite の配置リテラルは
  `src/editorial/primitives/shared-styles.ts` の `spatial*` export
  に一元化（C-7 duplicate-literal ゲート対応、Issue #1109 の
  仕組みと同じ）。

## ゲート

- `tsc --noEmit` / `biome check` / `check-ui-contract`（0 violations,
  0 duplicate groups）/ `check-reduced-motion` / `check-architecture`
  / `publication:check` / `copy:i18n:check` / `copy:internal-ids:check`
  / `index:boundary:check` / `routes:quality:check` — すべて PASS。
- `pnpm run test`（vitest 250 files / 3903 tests + script tests）
  PASS。
