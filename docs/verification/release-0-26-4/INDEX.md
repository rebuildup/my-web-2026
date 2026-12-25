# release-0-26-4 frozen-candidate vs production captures (Issue #1731)

このブランチは **マージしません**。#1731 の恒久ゲートに従い、公開判断前に
実際の公開候補と現行本番を同一条件で比較するための実 PNG だけを固定して置きます。

## 対象

- **候補（candidate）**: `release-0-26-4` HEAD `00c60d58689a30f4149a2f44ea0499bc124af5e0`
  （#1704 統合済み merge commit）。**注意**: 最終候補 SHA は #1734（Issue #1733
  `generateApiKeyPlaintexts` 修復）の統合でさらに進む可能性がある。#1734 の差分は
  `scripts/` 配下の test fixture のみで表示面に影響しないため、本セットは
  `00c60d586` 時点の表示証跡として有効。最終 SHA 確定後に差分が表示へ影響しない
  ことが確認できればそのまま再利用できる（#1731 §4）。
- **本番 baseline**: `https://rebuildup.dev`（撮影日 2026-12-25、撮影時点の
  現行 production）。

## 撮影条件（candidate / production で同一）

- Playwright `chromium`、`deviceScaleFactor: 1`、full-page PNG。
- viewport: PC 1280×900 / SP 390×900 の 2 幅（#1731 指定）。
- consent 状態: 両側で「同意する」を押下（同意済み状態で統一）。
- 画像は全件 `loading=eager` 化 + scroll 走査 + `decode()` 検証済み
  （全 PNG で `UNLOADED` 0 件）。
- candidate の配信: `MY_WEB_2026_DATA_SOURCE=production-readonly` の
  `pnpm dev:production-data`（`remoteBindings` で本番 D1/R2 を read-only 参照、
  書込みは runtime が拒否）。本番と同じ実データ・reactions 有効状態で描画。
- `/tools/<slug>/app/` の tool artifact は `vite dev` が `dist/client` を
  配信しないため、`ev-pages` worktree の `pnpm run build` 済み
  `dist/client/tools/`（13MB、全 14 tool）を candidate worktree の
  gitignore 済み `public/tools/` へ複製して配信。artifact の入力は同一:
  submodule gitlink 15 件が candidate `00c60d586` と ev-pages HEAD で完全一致、
  かつ `scripts/build/tools.mjs`・`src/tools/{manifest,artifact-inventory}` も
  candidate と byte 同一のため、生成物は同一入力・同一 script で build されたもの。
- candidate には dev 専用の data-source badge（Issue #377 の開発表示）が
  乗る。これは capture 条件の既知差分で、コンテンツ差ではない。

## ファイル

`prod-<route>-<viewport>.png`（本番）と `cand-<route>-<viewport>.png`（候補）の
ペアで 15 surface × 2 viewport = 30 ペア、計 60 枚。

| route tag | path |
| --- | --- |
| home | `/` |
| about | `/about` |
| activity | `/activity` |
| commission | `/commission` |
| contact | `/contact` |
| keyboard | `/keyboard` |
| links | `/links` |
| now | `/now` |
| portfolio | `/portfolio` |
| portfolio-slug | `/portfolio/my-web-2026` |
| privacy | `/privacy` |
| projects-dotfiles | `/projects/dotfiles` |
| stack | `/stack` |
| tools | `/tools` |
| tools-slug | `/tools/prototype` |

## 一致度の機械計測（参考・最終判断は監督の実目視）

- 全 30 ペアで PNG 寸法（width×height）が完全一致。
- ファイルサイズ差は全ペア 3KB 以内（再撮影後）。初回撮影では
  `tools-slug` が artifact 未配信で差が出たため `public/tools/` 複製後に
  全 30 枚を同一 server 状態で撮り直した（`rel-cand2` が最終版）。
- `home-pc1280` 等に残る微差は dev badge・reactions の実データ描画差分の
  範囲。ピクセル単位の同一性は保証しない — #1731 に従い監督が実 PNG を開いて
  対象別に PASS/HOLD を記録する。
