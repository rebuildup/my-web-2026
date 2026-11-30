# Issue #1391 — poster-plate 実装とデザインスタディの差分修正エビデンス

PR #1388（Issue #1386）で再構成した `/` と `/portfolio` が、
#1379 の spatial デザインスタディ（`docs/verification/design/1379-spatial/poster-plate/`）
に対して「キー・ビジュアルの縮小」「テキスト偏重への回帰」
「Portfolio の大きなカラー・フィールド消失」「サムネイルの均質化」
「長いテキスト・アーカイブ」を起こしていた件の、原因特定と修正の記録。

## 根本原因

Panda CSS の `css()` に**単位なしの数値文字列**（例: `width: '125'`、
`width: '56'`）を書くと、値は **`sizes` トークンランプ**を通り、
`var(--sizes-N)` = **rem ベース**（`sizes.56` = 14rem ≠ 56px）に
解決される。ランプに存在しない値はクラスだけ生成されて CSS ルールが
出力されず、**スタイルが無言で欠落**する。デザインスタディの
px 指定（sun 500px / ring 560px / vtitle 88–92px 等）がこの経路で
約 1/4 サイズまたは消失となり、ヒーローのプレート構成が崩壊して
いた。余白系（`gap` / `margin` / `padding`）は px ベースの
`spacing` ランプを通るため無事で、サイズ系プロパティ
（`width` / `height` / `top` / `right` / `bottom` / `left` / `inset` /
`fontSize` の一部）だけが罠だった。

再発防止として `scripts/check-panda-css-coverage.mjs`（css() 呼び出しの
機械走査）と `scripts/diff-design-impl-styles.mjs`（デザイン HTML と
実装ルートの computed-style 差分）を追加した。

## 修正内容

| 箇所 | 修正 |
| --- | --- |
| `src/editorial/spatial/poster.tsx` | `PosterSun` / `PosterRing` に `variant: 'home' \| 'portfolio'` を追加し、デザイン値を明示 px で指定（home: sun 500px @ right 170/top 120、ring 560px @ 140/90。portfolio: 460px @ 180/130、520px @ 150/100）。`PosterWell` に `data-poster-well` / `data-stat-num` プローブを追加。`PosterTitle` を 52px（`.h`）、`cellNum` を 84px（`.cell .n`）、`tagTick` を 34×2px に明示値化。 |
| `src/home/composer.tsx` | ヒーローの `SiteMark` を幅駆動に修正（`height: '16'/'30'` が 64px→30px と縮んでいた）。ヒーロー・ステートメントを `.vtitle` 相当の 92px（`5.75rem`）に。sitemark 位置を right 16rem / top 20rem（デザイン 260/320px 相当）に。 |
| `src/portfolio/components/PortfolioList.tsx` | ヒーロー装飾を `variant="portfolio"` に。ヒーロータイトルを `.vtitle` 88px（`5.5rem`）に。 |
| `src/portfolio/components/PortfolioArchive.tsx` | ファセットごとのグループを `.cat-sec .ribbon` 相当の**分類カラー・フィールド帯**（`FIELD_SURFACE_VAR` + `toneRebinds`、clip-path 斜めカット、大見出し 58px、作品数、crop プレート）に再構成。行を `.lrow` グリッド（№ / 110×64 サムネイル / タイトル+概要 / メタ / 年）に変更し、カバー画像を表示。概要は 1 行クランプで「長いテキスト・アーカイブ」を圧縮。モバイルではサムネイル・メタ・年を畳む。 |
| `src/editorial/spatial/station.tsx` | `FIELD_SURFACE_VAR` を export（アーカイブのフィールド帯が同一のトーン→CSS 変数マップを共有）。 |

## ファイル一覧

| ファイル | 内容 |
| --- | --- |
| `home--impl--desktop.png` | 実装 `/` 全頁（1440×900、production-readonly データ） |
| `home--impl--mobile.png` | 実装 `/` 全頁（390×844） |
| `portfolio--impl--desktop.png` | 実装 `/portfolio` 全頁（1440×900） |
| `portfolio--impl--mobile.png` | 実装 `/portfolio` 全頁（390×844） |
| `tools/capture-impl.mjs` | 撮影スクリプト（全スクロール後に fullPage 撮影） |

デザイン側の原案は `docs/verification/design/1379-spatial/poster-plate/home-composition.png` /
`portfolio-composition.png` を参照。差分の定量記録は
`scripts/diff-design-impl-styles.mjs` の出力（sun/ring/sitemark の
サイズ一致を確認済み）を参照。

## 撮影条件

- 実装側は `pnpm run dev:production-data`
  （`MY_WEB_2026_DATA_SOURCE=production-readonly`、port 3120）で起動。
- Playwright で全頁スクロール（SpatialReveal の最終状態）後に
  `fullPage` スクリーンショット。ビューポートは desktop 1440×900 /
  mobile 390×844。

## 残課題（既知の差分）

- 実装ページは実データ量（公開作品 ~74 件）によりスタディより縦に長い。
  アーカイブ行はサムネイル + 1 行クランプで圧縮済みだが、件数自体の
  差はデータ由来。
- ホームの `.s-close`（大きな空色フィールド + 84px 見出し + CTA）と
  Portfolio の `.s-close` ダークギャラリーは、既存の `contact-cta` /
  `tone="inverse"` セクションが担っており、構造は残るがスタディの
  絶対配置プレート構成までは再現していない。
- computed-style 差分ハーネスのプローブはデザイン側セレクタ基準の
  ため、実装側のクラス名差異による `MISSING-IN-IMPL` /
  `design-selector-miss` が残る（プローブ側の課題）。
