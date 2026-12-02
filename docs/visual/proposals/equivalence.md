# #1266 — D/E/F 機能・ルート同等性表

3案は同一の route / データ / 機能実装を共有し、差分は `data-proposal` 属性と `src/editorial/proposal.css`（+ semantic hook 追加）に限定される。以下は実装レベルの同等性確認であり、視覚品質の同等性を意味しない。

## 共有されるもの（3案で同一コード）

- 全 route component・loader・server function・データソース（local mock / local D1 / production-readonly）
- ナビゲーション項目・フッター・現在地表示・Breadcrumb
- consent / analytics / reactions / ads / GitHub profile 埋め込み等の既存機能
- hero variant 割当（`composition-contract.json` の CL-14 契約を維持。`data-hero` 属性は不変）
- i18n / glyph / SEO / structured data / sitemap 系の出力

## 案ごとの差分（意図的）

| 層 | D screening-room | E control-surface | F festival-grounds |
| --- | --- | --- | --- |
| `data-proposal` | `screening-room` | `control-surface` | `festival-grounds` |
| token 系 | 暖色上映室・accent 黄 | cool console・accent cyan | 暖色祭り・accent 橙 |
| nav | sticky＋下罫線 | sticky＋console grid 背景 | 非 sticky＋pill リンク＋太い下枠 |
| hero 構造 | 左 copy 7列＋右 rail 罫線分離、縦中央 | 左 readout 6列＋右 instrument panel | 全パーツ中央揃え 1列積層 |
| 見出し(spread) | sticky cluster＋右罫線 | panel 化 cluster＋accent 左バー | 回転看板 cluster（accent 面） |
| panel/record/index/media | 角張り・番組罫線 | console カード・mono ラベル | booth/チケット状・角丸・offset 影 |

## 検証済みの同等性

- 16 公開 route × 3 案: HTTP 200・横 overflow 0（desktop 1440、`dev:mock` + local D1）
- `typecheck` / `css:check` / `biome lint` / `a11y:reduced-motion:check`: 3 worktree pass
- DOM hook: `data-proposal` / `data-hero-part` / `data-grid` が SSR HTML に出力されることを curl/playwright で確認

## 機能 parity 実測（2026-12-02, playwright）

以下 6 route で 3 案の DOM 計測値が完全一致: nav link 数、iframe 数、button 数。

| route | navLinks | iframes | buttons |
| --- | --- | --- | --- |
| / | 7 | 0 | 13 |
| /portfolio | 14 | 0 | 22 |
| /tools | 14 | 0 | 14 |
| /tools/color-palette | 0 | 1 | 2 |
| /contact | 14 | 0 | 14 |
| /now | 14 | 0 | 3 |

## 性能実測（2026-12-02, dev:mock + local D1, Chromium, dev server 条件）

| route | D LCP/CLS | E LCP/CLS | F LCP/CLS |
| --- | --- | --- | --- |
| / | 300ms / 0.277 | 260ms / 0.278 | 300ms / 0.001 |
| /portfolio | 92ms / 0.0003 | 88ms / 0.0003 | 96ms / 0.0004 |
| /about | 252ms / 0.0007 | 240ms / 0.0003 | 252ms / 0.005 |

注意: dev server 条件の参考値。本番ビルドでの再計測が必要。home の CLS は D/E で同意/初期描画由来の可能性があり、F で小さいのは hero 構造差の影響を含む可能性がある（未切り分け）。

## 未検証（残リスク）

- 動的ルートの全データ網羅（portfolio detail は代表2件のみ smoke）
- 機能操作の実動作比較（reactions 投稿、consent 同意後状態、ツール iframe 操作、外部リンク）
- 性能指標の本番ビルド計測（現値は dev server 参考値）
- a11y: axe-core WCAG 2.2 A/AA を dev server + axe 4.14.0 で 15面×light/dark×3案 実測済み（`*-axe-audit2.json`）。color-contrast は全件解消（初回 175/161/258件 → 0件）。残: 正式 e2e harness（preview build 前提）での再確認と実機キーボード/スクリーンリーダー監査
- reduced-motion 時のレイアウト実測比較（`img/proposals/*/reduced-motion/` に静止画証跡あり。スクロール連動 transform は `prefers-reduced-motion: no-preference` + JS 側変数除去の二重ゲートで無効化されることをコード上確認済み。D で scroll 0→2000px の `--proposal-scroll` 0.0000→0.1921・transform -5.38px を実測済み）
