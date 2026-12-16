# #1474 Home recovery classification

対象: `wip/1474-1475-snapshot` @ `7a45dc8040cf1e1d998d2c75d3c8cd68486e7b2d` の Home 再構成を、`1475` HEAD `1549e3359` を単一編集ベースラインとして再適用した記録。統合先は `release-0-23-0`、PR base は `1475`。

## 採用・適応した回収変更

| 回収変更 | 判定 | 適応内容 |
| --- | --- | --- |
| Hero（プロフィール重なり、文字単位登場、意味に沿った delay） | 採用 | `src/routes/index.tsx` の `HomeHero` / `HeroFlow` / `LinkLabel` を移植。`heroSettle` / `heroLetter` / `heroDetail` / `heroFlow` keyframe を `panda.config.ts` に追加。 |
| 作品ギャラリー（mini-map + main slide、モノクロ→カラー sweep、caption 1行） | 採用 | `WorkGallery` / `WorkThumbnail` / `WorkLink` / `WorkCaption` / `workFrame` を移植。`workColorSweep` keyframe を追加。 |
| フッター（4列リンク、profile band、compact counter、PrivacyNotice） | 採用・適応 | `HomeFooter` を移植。`CounterTile` は現行 digit WebP 実装を維持し、footer 用に `compact` presentation を追加。`PrivacyNotice` は現行 `src/home/privacy/{load,notice}` を使用。 |
| リンクの共通 hover/press/focus | 採用・適応 | `useControlHoverMotion`（`src/editorial/primitives/controls/control-hover.ts`）と `animejs@5.0.1` を採用。`MediaLink` / `WorkThumbnail` / hero h1 は DOM contract（`data-btn-fill` / `data-btn-char` / `data-btn-icon`）で choreography を共有。 |
| Button の icon / subtle frame | 適応 | snapshot の Button 全面差し替えは採用せず、現行 Button に `icon` slot と `secondary` の `frame="subtle"` だけを追加。全 control の chrome contract（ADR-0022 C-6）を維持しつつ、Home が必要とする leading glyph を満たす。 |
| `listHomeWorks` / `homeWorks` | 採用 | `src/portfolio/public.ts` に public server fn、`src/portfolio/data/selected.ts` に pins-first / selection fallback を追加。cover は `composeMediaUrl(env, r2Key)`、links は displayOrder + URL dedupe。 |
| profile bands | 適応 | snapshot の production absolute URL workaround は不採用。現行 baseline は github-profile renderer redesign 済みなので `/api/v1/github-profile/*` の relative URL を使う。 |
| reduced-motion / data-motion | 採用 | `BUTTON_POP_MOTION = 'button-pop'`、`buttonPop` keyframe、`src/styles.css` の reduced-motion selector を追加。 |

## 不採用・保留

| snapshot 側 | 判定 | 理由 |
| --- | --- | --- |
| `src/portfolio` の `records/` / `projection/` / `delivery/` / `loading/` 再配置 | 不採用 | #1475 の分類どおり、guard 適合と独立した構造 rename。`portfolio/public.ts` / `data/selected.ts` / `media/assets.ts` / `notion/reader.ts` の現行 path に適応した。 |
| `src/about/facts/*`、`src/editorial/navigation/*`、`src/editorial/primitives/{actions,icons,styles}` の旧 path | 不採用 | 現行は `about/profile/*`、`editorial/menu/*`、`editorial/primitives/{controls,media,type}`。import のみ現行 path へ写像。 |
| snapshot の monolithic `HomePage` / composer 分割の全面置換 | 不採用 | 現行 `src/home/**` の composer・fieldlog・privacy・access 実装を保持し、`/` route が必要とする section だけを `routes/index.tsx` に集約した。 |
| snapshot の Button 全面実装（fill sweep / char split / controlFloat shadow） | 不採用 | 現行 Button は別の確定 contract を持つ。Home 専用の `MediaLink` と最小限の `icon` / `frame` 追加で要件を満たし、他 surface の button chrome を変えない。 |
| 旧 counter SVG/animejs 実装 | 不採用 | 現行 `CounterTile` は digit WebP + `counterDigitRoll` + `COUNTER_ROLL_MOTION` を持つ。snapshot の `counterDraw` / `counterClear` / `counterVertex` / `counterFill` / `counterFinish` / `counterPulse` keyframe は現行 Home が使わないため追加しない。 |

## reconcile fix（回収差分とは別の最小修正）

- `src/home/fieldlog/MoreWork.tsx`: `Grid gap` の `lg: '5'` は `FlowGapToken` に存在しない rhythm token で `tsc` が失敗したため `lg: '6'` へ修正（spacing rhythm `6 = 24px`）。同ファイルの import order は Biome に合わせた。
- `src/home/ExploreSection.tsx`, `src/home/status/tiles.tsx`: `pnpm format:check` が検出した既存の format 差分を `biome format --write` で正規化（format-only、挙動変更なし）。

## 検証（この worktree / SHA で実施）

- `pnpm install --lockfile-only` / `pnpm install --frozen-lockfile`: OK（`animejs@5.0.1` を lockfile へ反映）
- `pnpm typecheck`: OK
- `pnpm lint:check`: OK（1940 files）
- `pnpm format:check`: OK（1940 files）
- `pnpm architecture:check`: OK
- `guard check`: no violations
- `pnpm exec biome check <changed files>`: OK
- `pnpm vitest run src/home/access/tiles.test.tsx src/portfolio/public-errors.test.ts`: 2 files / 19 tests passed
- `pnpm vitest run test/contract/platform/home-consistency.test.ts test/contract/edge/index-boundary.test.ts`: 2 files / 13 tests passed

未実施: desktop/mobile・light/dark の実ブラウザ visual、keyboard/focus の手動確認、`pnpm validate:fast` / release validation 全体。候補確定後の release 検証で実施する。
