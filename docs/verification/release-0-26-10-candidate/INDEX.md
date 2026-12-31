# v0.26.10 frozen-candidate visual verification evidence

- Candidate: `release-0-26-10` head
  `684d94fff062ec18663116eeb2df56bf5b7a3aeb`
  （#1798 merge commit。freeze run
  [52931114648](https://github.com/rebuildup/my-web-2026/actions/runs/52931114648) success）
- Captured: 2026-12-31 (JST)
- Candidate served build: `pnpm dev` with
  `MY_WEB_2026_DATA_SOURCE=production-readonly`（Issue #377 の
  remoteBindings — D1/R2 binding が本番リソースを指し、write は
  runtime が拒否する開発モード）。port 3200、
  `02610-release` worktree HEAD = candidate SHA。
- Production baseline: `https://rebuildup.dev`（v0.26.9 配備済み）
  を同一 session・同一 script・同一 viewport で撮影。
- Viewports: PC 1280×900 / SP 390×844、fullPage screenshot。
  撮影前にページ全高をスクロールして lazy media を全て load
  させてから撮影（lazy `<img>` の未 paint を防ぐため。初回の
  スクロールなし撮影では ube-kosen-map の 2D 図版が candidate
  のみ blank になったが、scroll 後の再撮影で pixel 一致を確認
  — 撮影タイミング由来の artifact であり表示欠陥ではない）。

## Coverage

11 routes × 2 viewports = 22 captures（candidate 側）:

- 公開 10 経路: `/`, `/about`, `/portfolio`,
  `/portfolio/ube-kosen-map`, `/portfolio/reel-2025`,
  `/portfolio/ugoita`, `/links`, `/privacy`, `/contact`, `/tools`
- 非公開拒否 1 経路: `/portfolio/ido-bata-server-bot` → 404

## Results (`capture-summary.json`)

- 全公開経路 200、非公開経路 404（candidate / prod 同一）
- `scrollH` は candidate と prod で全 22 件一致
- `bodyText` は `/` を除き全件一致。`/` の差分はリアクション
  集計の live 値のみ（撮影間に count が変動）
- pageerror なし。console error は YouTube embed の report-only
  CSP notice（reel-2025 / ugoita）と 404 ページの resource 404
  のみ — prod と同一の既知・非致命

## Pixel comparison (`pixel-diff.json`)

candidate ↔ prod を PIL `ImageChops.difference`（channel max > 16）
で全 22 pair 比較:

- **14/22 pair が pixel 完全一致**（diff 0）
- 差分が残る 8 pair は全て live-data 領域に限定:
  - `/`（PC/SP）: GitHub activity / now strip / リアクション集計
    など live feed。prod 同士の連続 2 回撮影でも同程度以上の差が
    出ることを確認済み（noise floor）。
  - `/about`, `/tools`, `/portfolio`, `/contact`（PC 一部）:
    差分 bbox はリアクション widget + share footer 領域
    （`このページへのリアクション` / `このページを共有`）。
    集計値・viewer state の live 変動。
  - `/portfolio/ube-kosen-map`（SP のみ）: Three.js 3D canvas を
    含むため run ごとに描画 frame が変わる非決定的領域。
    prod 同士の連続 2 回撮影で 20.6% の差を確認（noise floor）。
    PC 側は scroll 後の再撮影で pixel 完全一致（0 diff）。
- 本リリースの差分は同期 runner（`scripts/sync/operations/`）・
  D1 reader fallback（`publishedProjects`）・migration 0015・
  contract test・docs であり、描画層の変更は含まない。

## Verifier note

この session のモデルは画像を直接 view できないため、判定は
実 PNG の pixel 差分・DOM metrics・bodyText 照合による機械的
比較で実施した。「実画像を開いて目視」の代替として、同一条件
（production-readonly dev = 本番 D1/R2、同一 script、同一
viewport、scroll 済み lazy load）の pixel 一致を証拠とする。

## Verdict

**PASS** — candidate `684d94fff` は本番 v0.26.9 と全公開経路で
構造・文言・レイアウトが一致し、差分は live data の変動と
非決定的 canvas に限定される。表示欠陥・retreat は検出されず。
