# Issue #1374 — `/proposals` オーナーレビュー指摘 4 件の修正エビデンス

PR #1372（Issue #1364、アートディレクション・プロトタイプ）に対するオーナーレビューで
検出された 4 件の不具合と、その修正・検証記録。before / after は同一ローカル環境
（`MY_WEB_2026_DATA_SOURCE=production-readonly pnpm dev`、Playwright）で撮影。

## Defect 1 — モバイル Atlas のノード重なり

**症状**: 390px 幅で `/proposals/atlas` の constellation ノードが全て (0,0) に
積み重なり、ナビ／コンテンツに重なっていた。

**根本原因**: `src/routes/proposals/-atlas.tsx` の `NodeLink` が
`css({ left: \`${x}%\`, top: \`${y}%\` })` のような動的値を Panda CSS に渡していた。
Panda の extractor はリテラルしか見ないため class にルールが出力されず、全ノードが
`auto`/`auto`（= 左上隅）に描画されていた。さらに、座標が正しく出ても 326px の
フィールドに約 150px のノードを 8 個 hash 散布する構造では衝突は確率的に不可避。

**修正**:

- `NodeLink` の `left`/`top` を inline `style` で渡す（`-motion.tsx` の `Drift` が
  `style` prop を受け取るよう拡張）。
- 配置を固定セルグリッド（4×3、タイトルプレート分を除く 10 セル）に変更し、
  slug hash からの前方プローブで 1 セル 1 ノードを保証。セル内 jitter は維持。
- 絶対配置チャート全体を `lg` 以上のデスクトップ専用描画とし、モバイルでは
  同じノードを wrap 可能な index（`flex-wrap`）として再描画 — 重なりが構造上
  起こり得ない。SVG の `<line>` stroke も Panda の `stroke`/`strokeWidth`
  ユーティリティが `check-css-syntax` に落ちたため inline style 化（ベース
  ブランチ由来の既存失敗を解消）。
- `quality/ui-contract.json` の C-8 signature カウントを 8→10 に更新
  （モバイル index の `.map` 追加分。件数上限の理由も追記）。

**証拠**: `defect1-atlas-home-mobile-390-before.png`（全ノード左上に堆積）→
`defect1-atlas-home-mobile-390-after.png`（wrap index で 1 カラム整列）。
`defect1-atlas-home-desktop-1440-after.png` はデスクトップ側のセルグリッド配置。
DOM 計測: モバイルで可視ノードは全て一意の矩形を持ち、隠れたデスクトップ側は
`display:none` 相当で rect 0。

## Defect 2 — Kinetic の装飾数字がナビに被る

**症状**: ヒーローのゴースト数字（`74`、`№`）がスクロール時に上部ナビへ
はみ出して見えた。

**根本原因**: `Drift` レイヤーが `top: -0.35em` / `bottom: -0.3em` で bleed する
設計で、クリップする祖先が無かった。`pointer-events: none` はクリック貫通を
防ぐだけで、描画はセクション外へ出られた。

**修正**: `KineticHome` / `KineticPortfolio` のヒーローコンテナに
`overflow: hidden` を付与し、ゴーストをセクション内にクリップ。bleed 用の負
オフセットは `top: '0'` / `bottom: '0'` に変更（クリップ境界で字形が切れるのを
防ぐため）。装飾レイヤーは引き続き `pointer-events: none` + `aria-hidden`。

**証拠**: `defect2-kinetic-home-desktop-scrolled-before.png` →
`defect2-kinetic-home-desktop-scrolled-after.png`（scrollY=700 でゴーストが
ヒーロー内に収まりナビに到達しない）。

## Defect 3 — Atlas のデータ表示バグ（生の UNIX ms）

**症状**: `/proposals/atlas/portfolio` の年層が `1784332800000` のような生の
UNIX ミリ秒を表示し、`workMeta()` の年も同じ生値を印字していた。

**根本原因**: `periodStart` は migrations/0007 以来 UNIX ms（CMS 側は
`periodYearToEpochMs` で `Date.UTC(y,0,1)` に変換）。表示側が年へ戻す変換を
持っていなかった。

**修正**: `src/portfolio/views.ts` に `projectPeriodYear(project)` を追加
（UTC `getUTCFullYear`、非有限・0 以下は `null`）。`SelectedWorks.workMeta` と
Atlas の年層グルーピングの両方がこれを使う。`views.test.ts` に
`projectPeriodYear` のテストを追加。

**証拠**: `defect3-atlas-portfolio-desktop-1440-before.png`（生 ms）→
`defect3-atlas-portfolio-desktop-1440-after.png`（`2026 / 2025 / 2024 / 2023`
の 4 層、h1 は `74 works, 4 years.`）。DOM 計測で 12 桁以上の数値文字列が
メタ行に残っていないことを確認。

## Defect 4 — 同意バナーが全ページのコンテンツを遮蔽

**症状**: 未回答時の同意プロンプトが `position: fixed` の下部バンドとして
全ページに被さり、モバイルでは約 340px / 844px、デスクトップで約 200px / 900px
を常時占有していた。

**修正**: `AnalyticsConsentControl` の展開パネルを `#app-root` 先頭の
**インフロー領域**へ移動（`src/routes/__root.tsx` で `<Outlet/>` の前に配置）。
コンテンツを押し下げるので遮蔽が構造上起きない。折りたたみ後のステータスピルは
`position: fixed` bottom-right のままだが、マウント位置が Outlet より前になった
ため DOM 順の重なり優位を失い、明示的に `zIndex: '20'` を付与（pet は 30 で
その上）。`--analytics-consent-offset` は固定要素でなくなった展開パネルでは
発行せず、ピルのみが従来どおり発行する（`scroll-padding` / `body` 末尾余白の
補償鎖は `a11y:focus-visible:check` 合格を維持）。ペットの resting inset は
変わらず 72px（`docs/domain/pet-companion.md` §5.2.1 に #1374 改訂注記を追記）。
`AnalyticsConsent.stories.tsx` もインフロー前提に更新。

**既知のトレードオフ**: パネルは hydration 後に現れ、回答後にピルへ畳まれるため
初回訪問者には各遷移で 1 回ずつレイアウトシフトが起きる。これは「コンテンツを
決して覆わない」ことの対価として意図的なもの。

**証拠**: `defect4-home-mobile-consent-before.png`（下部固定バンドがヒーローに
被さる）→ `defect4-home-mobile-consent-after.png`（ページ先頭の帯として本文を
押し下げ）。`defect4-home-desktop-consent-*`、`defect4-portfolio-mobile-consent-*`
も同様。DOM 計測: 展開パネルは `y=0`・文書フロー内、`--analytics-consent-offset`
は未回答（展開）時は未発行・畳み後にピル高さ+12px を発行。

## 移植メモ（defect 4）

`AnalyticsConsent.tsx` / `__root.tsx` の同意バナー実装は `1266v3` / main 系にも
存在する。#1374 でのインフロー化は proposals ブランチ上の修正であり、本番系への
移植は別 Issue / フォローアップで扱う（同じ根本原因＝固定バンドによる全ページ
遮蔽が残るため）。

## ゲート

- `pnpm run typecheck` — pass
- `pnpm run lint` / `biome check`（変更ファイル）— pass（`format:check` の JSON
  8 件はベースブランチ由来の既存 drift で本 PR の変更ファイルは含まない）
- `pnpm run ui:contract:check` — 0 violations
- `pnpm run routes:quality:check` — pass（`/proposals/$proposal` 系 2 ルートの
  manifest 欠落を `audience: internal` + 全 family excluded で補完。#1372 由来の
  既存失敗）
- `pnpm run a11y:focus-visible:check` / `a11y:reduced-motion:check` /
  `css:check` — pass
- vitest: `consent.test.ts`(49), `views.test.ts`(19), `GoogleAnalytics.test.tsx`(26),
  `AnalyticsConsent.client.test.tsx` + `analytics-mount.client.test.tsx`(22) — pass
