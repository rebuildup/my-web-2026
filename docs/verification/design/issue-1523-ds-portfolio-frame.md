# Issue #1523 — `/portfolio` 外枠・コントロールの新デザインシステム統一 検証記録

- **Issue**: rebuildup/my-web-2026#1523（親: #1293）
- **PR**: rebuildup/my-web-2026#1544（branch `1523` → `release-0-25-0`）
- **before**: `origin/release-0-25-0` = `23261ca10`（DS-1 #1517 / DS-2 #1518 / DS-3 #1519 / DS-4 #1520 / #1484 着地済み trunk）
- **after**: `1523` branch = `6fb6fd4f8`（実装コミット。観測 JSON / after スクリーンショットの `sourceSha` は `7ef1ec6e2` = 実装コミット直上の記録コミット（同一内容の rebase `ea5487056` → `6fb6fd4f8` 後に再取得））
- **実測方法**: `scripts/capture-portfolio/ds-frame.mjs`（status-only 自動 assert）。実装済みの `PortfolioList` / `PortfolioDetail` をコミット済み seed データ（`src/portfolio/data/seed.ts`、公開済み copy のみ）でマウントしたハーネスを Playwright Chromium で実描画し、DOM から計測する。`.tmp` のみで証明せず、本記録と artefact を commit する。

## 1. 実測マトリクスと結果

対象: `/portfolio` 一覧（list）+ 代表作品詳細（detail、`my-web-2026` seed。隣接 nav 付き）
条件: desktop 1280×800 / mobile 375×812 / mobile 390×844 × light / dark = 12 組み合わせ × before / after。

### `scrollWidth <= clientWidth` 実測（after = `6fb6fd4f8`）

全 12 組み合わせで、`html` / `main#main` / hero バンド / 本文ブロック（list: カード `<ol>`、detail: `<article id="portfolio-detail">`）の全リージョンで `scrollWidth == clientWidth`（横オーバーフローなし）。生値は `ds-portfolio-observations-after.json` の `runs[].overflow`。

| surface | viewport | scheme | document | main | header | body |
| --- | --- | --- | --- | --- | --- | --- |
| list | desktop | light/dark | 1280/1280 | 1280/1280 | 1280/1280 | 960/960 |
| list | mobile-375 | light/dark | 375/375 | 375/375 | 375/375 | 343/343 |
| list | mobile-390 | light/dark | 390/390 | 390/390 | 390/390 | 358/358 |
| detail | desktop | light/dark | 1280/1280 | 1280/1280 | 1280/1280 | 1280/1280 |
| detail | mobile-375 | light/dark | 375/375 | 375/375 | 375/375 | 375/375 |
| detail | mobile-390 | light/dark | 390/390 | 390/390 | 390/390 | 390/390 |

before（`23261ca10`）も横オーバーフローは無し（Issue #871 / #1136 の契約が既に効いている）。before / after の差分は下記のコントロール語彙に現れる。

### DS-2 コントロール語彙の実測差分

| 観測 | before (`23261ca10`) | after (`6fb6fd4f8`) |
| --- | --- | --- |
| 詳細の back link の `text-decoration-line` | `none`（手書き mono アンカー、下線なし） | `underline`（`TextLink`、offset 1.8px = 0.15em） |
| 一覧の Load more（`Button` プリミティブ判定: `[data-btn-fill]` + radius） | `true` / `9999px`（ただし className で height/padding/radius を再スタイル） | `true` / `9999px`（`shape="pill"`、再スタイルなし） |

before の詳細 surface では 6 組み合わせすべてで `back link carries no TextLink underline` が fail し、after では 12 組み合わせすべてで pass。これが本 Issue の統一が実描画に現れた実測上の証拠。

## 2. スクリーンショット（Before / After）

`docs/verification/design/issue-1523/` 配下、full-page 実描画（`.tmp` で PNG capture → `sharp` で幅 1600px / quality 80 の webp にエンコードして commit。PNG は commit しない）。

- `list-{desktop,mobile-375,mobile-390}-{light,dark}-{before,after}.webp`（12 枚）
- `detail-{desktop,mobile-375,mobile-390}-{light,dark}-{before,after}.webp`（12 枚）
- `ds-portfolio-observations-{before,after}.json`（観測生値 + verdict）

## 3. 受入基準との対応

| #1523 の要件 / Proof | 実装・検証 | 結果 |
| --- | --- | --- |
| 外枠・幅バリアントの統一（DS-1） | ルートの Reactions バンド `Container` を `variant="wide"` に変更し、全 `PageSection` と同一の 1024px キャンバス + 共通 gutter ramp に統一。ページ固有の max-width 新設は無し | ✅ |
| ナビゲーション | `PublicNav` / `Breadcrumbs` は DS-4 (#1520) 済みの共通 chrome をそのまま使用。変更不要と確認 | ✅ |
| 独自リンク / ボタンを `Button` / `ControlLink` / `TextLink` へ置換 | back link / Links セクション / 隣接 nav / DevelopView リンク / `case study` リンク → `TextLink`。Load more → `Button shape="pill"`（再スタイル廃止）。`ControlLink` は本ページにメディア主導リンクの新設場所が無く（DesignView のタイルは #1473 のアートディレクションとして維持）、不使用 | ✅ |
| 旧 allowlist 例外の削減 | `quality/ui/contract.json` から 6 エントリ削除: DevelopView C-4 / C-5、PortfolioDetail C-4 / C-6、Tile C-4、`duplicateAllowlist`（Tile+KeyboardPage+Home のチップ行リテラル）。gate 上の portfolio 関連 suppressed は 432 → 421（+C-7 重複グループ 1 → 0） | ✅ |
| 作品データ / URL / Markdown 安全性契約の維持 | `src/portfolio/data/*`、loader / server-fn、URL 生成、`PortfolioMarkdown` は不変。`publication:check`（106 URL、外部 host 差分 0）が PASS — URL 表面に変化なし | ✅ |
| a11y 維持 | role/period `<dl>` は `<div>` ラップを廃止し dt/dd 直下＋fragment に戻し意味論を維持。technology は `<ul>/<li>` を保持し Badge を内包。focus ring は `TextLink` プリミティブのものに統一（手書き outline から移行）。`a11y:reduced-motion:check` clean（ADR-0029 に逆行する preference read / opt-out の新設なし） | ✅ |
| #1473（記事構成・アートディレクションの尊重） | Markdown 本文セクション、DesignView の可変スパンモザイク、VideoView の円形オーバーレイコントロール、Media ウェルは**不変**。対応する C-3 / C-4 / C-5 / C-6 の justified エントリは維持（削っていない） | ✅ |

## 4. 機械検証（Proof 2）

実行環境: worktree、submodule 初期化済み。`validate:fast` は `tools:provenance:check` が global git config の `url.*.insteadOf` により環境差 fail するため `GIT_CONFIG_GLOBAL=` で実行（共通環境ルールの許容手順）。

| Gate | 結果 |
| --- | --- |
| `tsc --noEmit` | PASS |
| `biome check`（対象ファイル） | PASS |
| `ui:contract:check` | PASS: 0 violation / 0 stale / 0 duplicate（421 suppressed） |
| `css:check` | PASS (exit 0) |
| `a11y:reduced-motion:check` | PASS（clean） |
| `src/portfolio` テスト | 24 files / 450 tests PASS |
| `docs:contamination:check` | PASS（clean） |
| `validate:fast`（73 steps, rebase 後の head で再実行） | **OK — 73 declared step(s)**（負荷下で `test/contract/d1/archive-restore.test.ts` が 1 度タイムアウトした回があったが、単独実行および最終回は PASS。本 PR の触碰外の既存テスト） |

## 5. 再現手順

```sh
# after 側（branch 1523 の checkout で）
node scripts/capture-portfolio/ds-frame.mjs --label=after
# → .tmp/ds-portfolio/after/ に PNG、.tmp/ds-portfolio-observations-after.json に観測値
#   12 組み合わせ全ての assert が exit 1 なしで通ること（status-only）

# before 側（23261ca10 を detach checkout し、本スクリプトをコピーして実行）
node scripts/capture-portfolio/ds-frame.mjs --label=before
# → back link の underline assert が 6 組み合わせで fail するのが before の正（証拠として保持）
```
