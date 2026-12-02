# #1266 — G/H/I 機能・ルート同等性表

3案は同一の route / データ / 機能実装を共有し、差分は `data-proposal` 属性と `src/editorial/proposal.css`（+ semantic hook 追加）に限定される。以下は実装レベルの同等性確認であり、視覚品質の同等性を意味しない。

## 共有されるもの（3案で同一コード）

- 全 route component・loader・server function・データソース（この検証では `MY_WEB_2026_DATA_SOURCE=production-readonly`）
- ナビゲーション項目・フッター・現在地表示・Breadcrumb
- consent / analytics / reactions / ads / GitHub profile 埋め込み等の既存機能
- hero variant 割当（`composition-contract.json` の CL-14 契約を維持。`data-hero` 属性は不変）
- i18n / glyph / SEO / structured data / sitemap 系の出力

## 案ごとの差分（意図的）

| 層 | G specimen-archive | H signal-deck | I companion-garden |
| --- | --- | --- | --- |
| `data-proposal` | `specimen-archive` | `signal-deck` | `companion-garden` |
| token 系 | warm paper/ink、vermilion accession、indigo/ochre | cool console、signal green、amber、alert | sky/grass/leaf、coral、sun、skyblue |
| nav | 棚札状 mono label、朱の current mark | ON AIR/timecode 的常駐デッキ、signal green current | 小道標識状 rounded link、coral marker |
| hero 構造 | accession label + specimen plate、copy/来歴と evidence/標本を分離 | master monitor + program guide、copy/readout と monitor/rail を分離 | meadow/sky + seed packet、copy と packet/rail を dashed container で分離 |
| 見出し | catalog rule + mono eyebrow | hairline rule + amber mono eyebrow | 罫線なし + leaf eyebrow + seed marker |
| panel/record/index/media | paper plate、catalog row、ledger dashed rule | console bezel、corner tick、channel row、program record | rounded packet/pot、dashed border、field note |

## route inventory（公開 editorial surface）

| surface | route | 証跡 |
| --- | --- | --- |
| Home | `/` | first-view/full-page/video/compare |
| About | `/about` | first-view/full-page/video/compare |
| Now | `/now` | first-view/full-page |
| Portfolio index | `/portfolio` | first-view/full-page/video/compare |
| Portfolio detail（代表） | `/portfolio/my-web-2026` | first-view/full-page/video |
| Stack | `/stack` | first-view/full-page |
| Activity | `/activity` | first-view/full-page |
| Tools index | `/tools` | first-view/full-page |
| Tools detail（代表） | `/tools/color-palette` | first-view/full-page |
| Keyboard | `/keyboard` | first-view/full-page |
| Dotfiles | `/projects/dotfiles` | first-view/full-page |
| Contact | `/contact` | first-view/full-page/video |
| Links | `/links` | first-view/full-page |
| Commission | `/commission` | first-view/full-page |
| Design System | `/design-system` | first-view/full-page |

動的ルートは index から抽出した全 slug で網羅確認（2026-12-02, playwright, desktop 1440 light, production-readonly dev server）: `/portfolio` 配下 74 slug + `/tools` 配下 15 slug = 89 dynamic route × 3案 = 267 page load。全件 HTTP 200・`data-proposal` が各案の値・`nav a`/`iframe`/`button`/`h1` 計測値が3案で完全一致・overflowX=0（生データ: `.tmp/dynamic-equiv-ghi.json`）。admin / api / oauth / webhook 等の非公開 editorial 面は対象外。

## 検証済みの同等性

- 15 公開 editorial surface × 3 案: HTTP 200・横 overflow 0（desktop 1440、production-readonly dev server）
- `typecheck` / `css:check` / `a11y:contrast:check` / `a11y:reduced-motion:check` / `biome check`: 3 worktree pass
- DOM hook: `data-proposal` / `data-hero-part` / `data-grid` が SSR/CSR DOM に出力されることを playwright で確認
- reduced-motion: `prefers-reduced-motion: reduce` で `--proposal-scroll` が除去され、CSS animation/transition が停止することを実測（`evidence.md`）

## 機能 parity 実測（2026-12-02, playwright, desktop 1440 light）

以下の DOM 計測値は 3 案で完全一致（`nav a` 数 / `iframe` 数 / `button` 数 / overflowX）。

| route | navLinks | iframes | buttons | overflowX |
| --- | --- | --- | --- | --- |
| / | 7 | 0 | 20 | 0 |
| /about | 32 | 0 | 13 | 0 |
| /now | 14 | 0 | 2 | 0 |
| /portfolio | 14 | 0 | 22 | 0 |
| /portfolio/my-web-2026 | 17 | 0 | 2 | 0 |
| /stack | 22 | 0 | 2 | 0 |
| /activity | 14 | 0 | 2 | 0 |
| /tools | 14 | 0 | 13 | 0 |
| /tools/color-palette | 0 | 1 | 1 | 0 |
| /keyboard | 14 | 0 | 88 | 0 |
| /projects/dotfiles | 14 | 0 | 13 | 0 |
| /contact | 14 | 0 | 13 | 0 |
| /links | 18 | 0 | 2 | 0 |
| /commission | 14 | 0 | 2 | 0 |
| /design-system | 24 | 0 | 17 | 0 |

## 性能実測（2026-12-02, production-readonly dev server, Chromium, desktop 1440 light）

| route | G LCP/CLS | H LCP/CLS | I LCP/CLS |
| --- | --- | --- | --- |
| / | 436ms / 0.0053 | 816ms / 0.0006 | 1084ms / 0.0053 |
| /portfolio | 224ms / 0.0000 | 404ms / 0.0000 | 256ms / 0.0015 |
| /about | 844ms / 0.0000 | 740ms / 0.0000 | 672ms / 0.0003 |

注意: dev server + production-readonly 条件の参考値。home の LCP 差は hero 構造・画像 decode・dev server の影響を含む可能性があり、未切り分け。

### 本番ビルド（`vite build` + `vite preview`）での再計測（2026-12-02, Chromium, desktop 1440 light）

`pnpm build` 成功後、`vite preview`（workerd）に対し warm-cache 2回目遷移で LCP/CLS を3回計測した中央値。D1 は `db:migrate:apply:local` + `seed-portfolio` の skeleton seed（本番データ量ではない）のため絶対値は参考値。3案間の相対比較としては同一 DOM を描画するため有効。

| route | G LCP/CLS | H LCP/CLS | I LCP/CLS |
| --- | --- | --- | --- |
| / | 116ms / 0.0000 | 144ms / 0.0000 | 72ms / 0.0000 |
| /portfolio | 220ms / 0.0000 | 212ms / 0.0000 | 172ms / 0.0000 |
| /about | 40ms / 0.0000 | 152ms / 0.0000 | 52ms / 0.0000 |

全 route・全案で CLS=0.0000、LCP は全て 230ms 未満。proposal CSS による性能差は検出されなかった。

## 未検証（残リスク）

- 機能操作の実動作比較（reactions 投稿、consent 同意後状態、ツール iframe 操作、外部リンク）
- 本番 D1 データ量での性能（現値は local skeleton seed の preview）
- a11y: axe-core WCAG 2.2 A/AA を preview build 前提の正式 e2e harness で再確認、実機キーボード/スクリーンリーダー監査
- baseline `1266v3` との厳密同条件並置（baseline captures は DSF2/reduced-motion/consent denied、proposal captures は DSF1/no-preference/rm別撮り。比較シートは条件差を明記して使用）
