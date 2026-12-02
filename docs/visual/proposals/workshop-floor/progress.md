# Proposal L — WORKSHOP FLOOR 実装ログ

Issue #1266 / branch `1266-proposal-l` / worktree `my-web-2026-1266l`。

## 完了

- **トークン**: `src/editorial/tokens.ts` に workshop 素材ランプ
  （wood / paper / mat / cork / tape / metal / lamp / tool 色）、
  `src/editorial/semantic-tokens.ts` に `workshop.*` セマンティック群
  （base/_dark 両対応）。
- **プリミティブ** `src/editorial/workshop/`:
  - `textures.ts` — 木目・紙・方眼・コルク・ペグボードの SVG data-URI
    （base/_dark 両バリアント内蔵）。
  - `decor.tsx` — `Tape` / `Pin` / `BinderClip`（テープは `maskImage`、
    Safari の `-webkit-mask-image` 非対応に注意）。
  - `artifact.tsx` — `PinnedArtifact` / `Polaroid` / `NoteCard`。
  - `shelf.tsx` — `Shelf` / `PegboardPanel` / `Corkboard`。
  - `melty.tsx` — `MeltyFigure`（既存 `public/pets/melty/*.webp` を
    pose 別にマップ）。
  - `camera.ts` — スクロールカメラフック。`prefers-reduced-motion` と
    coarse pointer では `--ws-cam` を書かない＝静止フレームがそのまま
    reduced-motion 形（2層ポリシーの component 側）。
  - `stage.tsx` — `WorkshopStage` / `BenchLayer`（back/mid/front、
    `--ws-cam` で視差）/ `BenchSurface`（奥行きのある作業台面）。
    Panda の `css()` は静的抽出が必須なので、深度ごとの transform は
    `BENCH_LAYER_CLASS` の3定数に分解。

### ルート別の世界観

- **Home** (`src/home/hero.tsx`, `composer.tsx`, `explore/`,
  `current/`): ヒーローは傾斜した作業台ジオラマ（`WorkshopStage` +
  `BenchLayer` 3層、`--ws-cam` でスクロールドリー）。セクションの
  `aria-labelledby` アンカーと順序は smoke/pet-companion spec の契約
  どおり維持。explore は方眼紙、current はカッティングマット。
- **Portfolio** (`PortfolioList.tsx`, `PortfolioDetail.tsx`): index は
  ヒーローウォール＋ Selected Works をコルクボードにピン留め、
  フィルタ／ビュー切替を棚へ、アーカイブを淡い木目に。detail は
  作業指示書（work order）— クリップ付きチケット、ピン留めカバー、
  方眼紙の本文、ペグボードのリンクレール。
- **Tools** (`tools.index.tsx`, `tools.$slug.tsx`): index は工具箱の
  中身 — ヒーローがペグボードの壁、棚卸数がクリップ留めの作業指示、
  プレビュー帯がコルクボード上のポラロイド（テープ留め・Melty 巡回）、
  使えるツールが棚の板、準備中が同じペグボードのフック。
  `$slug` の embeddable shell は owner 決定 #911（全画面 iframe・
  chrome 無し）を守り一切触れず、404 / host_disabled / blocked の
  プレースホルダのみ薄い作業台＋ピン留めチケット化。
- **Now** (`routes/now/NowHero.tsx`): ヒーローはカッティングマット、
  「いまの焦点」ロースターはコルクボード＋ Melty（working pose）。
- **Links** (`about/components/LinksPage.tsx`): 各グループが
  コルクボード上のピン留めクラスタ（掲示板）。
- **Contact / Commission** (`contact/page.tsx`,
  `contact/commission-page.tsx`): verified channel 一覧はカウンターの
  棚板、commission ヒーローは店先カウンターの木目。
- **About** (`about/components/AboutPage.tsx`): Experience subset を
  ポートフォリオと同じコルクボードにピン留め。
- **Activity** (`routes/activity/ActivityPage.tsx`): ヒーローは方眼の
  記録用紙、ハイライトはコルクボード、アーカイブは淡い木目の記録棚。
- **Stack** (`routes/stack/StackPage.tsx`): アトラス（部品一覧）は
  ペグボード。
- **Keyboard** (`keyboard/components/KeyboardPage.tsx`): 図面ヒーローは
  方眼紙。
- **Design system** (`routes/design-system/DesignSystemPage.tsx`):
  トークンシートはコルクの材料見本板。
- **Projects/dotfiles** (`projects/DotfilesIntroductionPage.tsx`):
  dotfiles リポジトリ紹介は設定ノートの方眼紙。

## 検証

- `pnpm typecheck` ✅
- `pnpm exec biome check`（全変更ファイル＋`pnpm lint:check` 全リポジトリ）✅
- `pnpm architecture:check` ✅
- `pnpm build` ✅ 全緑（`vite build` + `build-tools` 15ツール +
  `check-client-bundle` — submodule 初期化済みで完走）
- 未実行: e2e（smoke / pet-companion / tools-index / prod-smoke）—
  dev server 起動が必要。コードレビューで data-* フック・
  `aria-labelledby`・リンク構造・Label-in-Name は維持を確認済み。

## 残ギャップ

- 各ルートの視覚 QA（実際の見た目）は未実施 — コードと computed
  style のみで検証。
- `Tape` の `maskImage` は Safari での描画未検証（`-webkit` プレフィックス
  なし — 必要なら対応）。
- `about` のヒーロー（poster name）と `PortfolioDetail` 以外の
  detail 系、admin 系ルートは対象外（公開面のみ）。

## コミット

1. `feat(editorial): add workshop-floor material tokens and bench primitives`
2. `feat(home): dress the home surface as a workshop bench`
3. `feat(portfolio): place works on corkboard and shelves`
4. `docs(proposals): log workshop-floor implementation progress`
5. `feat(tools): furnish the toolbox index and placeholder bench`
6. `feat(surfaces): extend the workshop world to now, links, contact, about`
7. `feat(surfaces): dress the reference entries in workshop materials`
