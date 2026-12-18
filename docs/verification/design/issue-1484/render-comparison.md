# #1484 — Home 実描画比較（基準 SHA vs 候補ビルド）

- Date: 2026-12-18
- 基準（before）: `5cb8d6a24` — `origin/release-0-25-0` head（本 ticket の変更を含まない状態。DS-1 #1528 / DS-3 #1527 着地後）。`vite build` → `vite preview` で配信。
- 候補（after）: 本 PR head（`5cb8d6a24` + #1484 のコミット）。同一手順でビルド・配信。
- 手順: Playwright Chromium、`networkidle` 後にページ全体を step scroll して reveal / 遅延読み込みを全部起火させ、全 image の `complete && naturalWidth > 0` を待ってから top へ戻り、full-page screenshot。モードは desktop 1440×900 / mobile 390×844 × light/dark × 通常/reduced（`reducedMotion` emulation）。
- 同一サーバーでの再取得（determinism control）: reduced motion の full-page は counter tile の値（`recordHomeHit` が page view を加算するため request ごとに値が進む）を除き pixel 一致。

## 1. 通常（motion）キャプチャ

通常モードは entrance / hover one-shot アニメーションの位相が capture 時刻に依存するため、pixel diff はアニメーション位相差が支配する。このため通常モードの証跡は **代表操作の interaction キャプチャ + computed style 実測**（§3）を本体とし、full-page は参考として `renders/` に収録しない。

## 2. reduced motion の full-page 比較（収録: `renders/`）

| 組み合わせ | artefact（before / after） | 結果 |
| --- | --- | --- |
| desktop × light × reduced | `renders/base-desktop-light-reduced.webp` / `after-desktop-light-reduced.webp` | 差分は hero cover 滝の drift 位相の一部（y 405–591、2 397 bytes）のみ。works・構図・余白・文字・リンク・全 section 配置は一致（この run では counter が一致 — counter 差分は run ごとに現れる/現れない。dark の実測は下の行） |
| desktop × dark × reduced | `renders/base-desktop-dark-reduced.webp` / `after-desktop-dark-reduced.webp` | 差分は access counter tile（y 2082–2181）のみ |
| mobile × light × reduced | `renders/base-mobile-light-reduced.webp` / `after-mobile-light-reduced.webp` | 差分は works filmstrip の drift 位相（y 1493–1837）のみ |
| mobile × dark × reduced | `renders/base-mobile-dark-reduced.webp` / `after-mobile-dark-reduced.webp` | 同上 |

**予期した差分（コード意図外の data/time 起因）**:

- access counter tile — `recordHomeHit` が request ごとに page view を加算するため、取得時刻で値が異なる（同一サーバーの再取得でも必ず動く）
- hero cover 滝 / works filmstrip の drift 位相 — 無限アニメーションの経過時刻依存の見え位置。run ごとに差分バンドとして現れたり消えたりする（上の表は最終 run の実測。別 run では hero band y 405–1479 に位相差が出たことがあり、いずれも cover の見え位置のみで構図・寸法に差分はない）

**構図・大きさの強弱・可読性・リンク・データ表示に差分なし**（上記 2 種類以外の pixel 差分は 0）。

## 3. interaction / computed style 実測（通常 + reduced）

`a[data-motion="button-pop"]`（hero identity lockup = ControlLink）を対象に計測:

| 項目 | before（基準） | after（候補） |
| --- | --- | --- |
| `transition-property` | `background-color, color, border-color, transform, box-shadow` | 同一 |
| `transition-duration` | `0.15s × 5`（reduced では `1e-05s` に floor） | 同一 |
| `transition-timing-function` | `ease` | 同一 |
| focus-visible outline | `2px solid {colors.border.focus}` 相当 | 同一 |
| hover one-shot | `buttonPop` 200ms ease-out（motionSafe のみ） | 同一（`animation-duration: var(--durations-pop)` に解決） |
| active press | `transform: translateY(1px)`（`:active` 実装ルール存在） | 同一 |
| reduced floor | `@media (prefers-reduced-motion: reduce)` の universal floor + `data-motion=button-pop` 個別 floor | 同一 |

操作キャプチャ（desktop × light）: `renders/{base,after}-desktop-light-motion-hero-hover.webp`（hover で buttonPop 発火）、`renders/{base,after}-desktop-light-motion-footer-press.webp`（footer identity link を mouse down — 1px press）。

**生成 CSS の rule 比較**: `docs/verification/design/issue-1484/css-rule-diff-normalized.md` — 配信 CSS を rule 単位で切り出し、各ファイル自身の token 定義で `var(--*)` を値展開した上で比較。差分は「literal 値ルール → 同値の token var 参照ルール」の置換対のみ（gutter 16/24/32px、measure 800px、150ms、320/260/520ms + bezier 各 2 種）で、展開後の宣言値は全て一致。機能的に同一のルールセットに対する差分（class 名内の token 参照を split が切断する見かけ差分、@media 接頭辞の付着位置差分）は同文書に記載の通り見かけ上のもの。

## 4. 結論

- token 参照化（`{spacing.*}` / `{sizes.measure}` / `{durations.*}` / `{easings.*}`）と `ControlLink` への置換により、**computed style・描画・操作ともに基準 SHA と同一**（上記 data/time 起因の 2 種類の差分を除く）。
- v0.23.0 時点で silent-drop により適用されていなかった 150ms / 1px press は、基準 SHA（#1512 修正後の trunk）では既に適用済みであり、before/after 間に差分は発生しない（= 本 ticket は shipped 挙動を変えない）。
