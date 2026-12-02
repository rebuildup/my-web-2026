# Proposal L — WORKSHOP FLOOR 実装ログ

Issue #1266 / branch `1266-proposal-l` / worktree `my-web-2026-1266l`。

## 完了

- **トークン**: `src/editorial/tokens.ts` に workshop 素材ランプ
  （wood / paper / mat / cork / tape / metal / lamp / tool 色）、
  `src/editorial/semantic-tokens.ts` に `workshop.*` セマンティック群
  （base/_dark 両対応）。
- **プリミティブ** `src/editorial/workshop/`:
  - `textures.ts` — 木目・紙・方眼・コルク・ペグボードの SVG data-URI。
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
- **Home**: ヒーローを作業台ジオラマ化。`aria-labelledby` アンカーと
  セクション順は smoke/pet-companion spec の契約どおり維持。
  composer 各セクションに棚・コルクボード・工具の装飾を付与。
- **Portfolio index**: ヒーローウォール＋ Selected Works をコルクボード
  にピン留め、フィルタ／ビュー切替を棚へ、アーカイブを淡い木目背景に。
- **Portfolio detail**: 作業指示書（work order）として再構成 — クリップ
  されたチケット、ピン留めカバー印刷、方眼紙の本文、ペグボードの
  リンクレール。

## 検証

- `pnpm typecheck` ✅
- `pnpm exec biome check`（変更ファイル）✅
- `pnpm architecture:check` ✅
- `vite build` ✅（`✓ built in` ×2）
- `node scripts/check-client-bundle.mjs` は `dist/client` が空のため失敗
  → 実アセット `.cloudflare/output/v0/workers/default/assets` に対して
  実行し ✅（cloudflare:workers 指定子なし）。
- `pnpm build` 全体は `scripts/build-tools.mjs` で失敗 — worktree の
  `external/*` git submodule が未初期化のため（環境起因、本変更と無関係）。
- `pnpm lint:check` は `consent-shot.local.mjs`（ローカルスクラッチ、
  未追跡）1件のみ。本変更ファイルはクリーン。

## 未完了 / ギャップ

- **Tools index/detail の workshop 化は未着手**（時間切れ）。
- Safari での `maskImage` テープ描画は未検証。
- e2e（smoke / pet-companion）は未実行 — 要 dev server。
- `pnpm build` 全緑には submodule 初期化が必要。

## コミット

1. `feat(editorial): add workshop-floor material tokens and bench primitives`
2. `feat(home): dress the home surface as a workshop bench`
3. `feat(portfolio): place works on corkboard and shelves`
