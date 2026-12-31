# v0.26.9 post-deploy capture evidence

- Tag: `v0.26.9` → merge commit `0dc0deff7242202ce0c906320cb395f5819d3bf4`
- Frozen candidate: `release-0-26-9` head `ba2e87ea5`
  （freeze run [52922873448](https://github.com/rebuildup/my-web-2026/actions/runs/52922873448) success。
  head `a44d66fa4` との差分は Phase A 記録 docs のみ）
- Captured: 2026-12-31 (JST) against `https://rebuildup.dev`
  （`/api/v1/health` = `version: "0.26.9"` を同時刻に確認）
- Viewports: PC 1280×900 / SP 390×844、fullPage screenshot

## Coverage

11 routes × 2 viewports = 22 captures:

- 公開 10 経路: `/`, `/about`, `/portfolio`,
  `/portfolio/ube-kosen-map`, `/portfolio/reel-2025`,
  `/portfolio/ugoita`, `/links`, `/privacy`, `/contact`, `/tools`
- 非公開拒否 1 経路: `/portfolio/ido-bata-server-bot` → 404

## Results (`capture-summary.json`)

- 全公開経路 200、非公開経路 404
- `overflowX = 0` 全件（横スクロールなし）
- pageerror なし。console error は YouTube embed の report-only CSP
  notice（`frame-src`、reel-2025 / ugoita）と 404 ページの resource
  404 のみ — いずれも既知・非致命
- `scrollH` は route ごとに PC/SP で記録（lazy media / YouTube の
  読み込み差で PC/SP 間に差があるのは v0.26.7 と同じ構造）

## 実操作 (`interaction-verify.json`)

- home のリアクション picker が開き emoji カテゴリを描画
- `/portfolio` 一覧 → 詳詳細 → `goBack()` で `/portfolio` へ復帰
- 5 つの reaction surface（`/`, `/about`, `/contact`, `/portfolio`,
  `/tools`）すべてで `data-reactions-target` が 1 件、
  X / Facebook / LINE の共有リンクが現在 URL を含む href で存在
- project 詳細ページは reaction / share control を持たない
  （prod-smoke contract の `target=null` と一致）

## Files

- `<vp>-<name>.webp` — 実画像（PC1280 / SP390）
- `capture-summary.json` — per-route status / scrollHeight /
  overflowX / console errors
- `interaction-verify.json` — 実操作プローブ結果
