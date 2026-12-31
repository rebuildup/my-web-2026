# v0.26.10 post-deploy capture evidence

- Tag: `v0.26.10` → merge commit `87e3300b04c762e57d8eef9a4745edb59e7bd483`
- Frozen candidate: `release-0-26-10` head `ef96c5605`
  （freeze run
  [52951456494](https://github.com/rebuildup/my-web-2026/actions/runs/52951456494)
  success。head `8655bf870` との差分は Phase A 記録 docs のみ）
- Captured: 2026-12-31 (JST) against `https://rebuildup.dev`
  （`/api/v1/health` = `version: "0.26.10"` を同時刻に確認）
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
  404 のみ — いずれも v0.26.9 と同じ既知・非致命
- `scrollH` は candidate 証跡（`.tmp/shots-02610-candidate*`）と
  全 route で一致。本番との差分は `/` の reaction 件数のみ
  （live data 由来で想定内）
- `portfolio-generation` meta は全作品詳細で
  `sha256:dc1effa5e313912f06a2095210c33c091827bb75bfaf6a0ded5209e2d2267dc4`
  — `ops/current` = `releases/v0.26.10` の portfolio job が
  `--status` で確認した公開世代と一致

## 実操作 (`interaction-verify.json`)

- home のリアクション picker が emoji カテゴリ 9 件と候補を描画
- `/portfolio` 一覧 → 詳細 → `goBack()` で `/portfolio` へ復帰
- 5 つの reaction surface（`/`, `/about`, `/contact`, `/portfolio`,
  `/tools`）すべてで `data-reactions-target` が 1 件、
  X / Facebook / LINE の共有リンクが現在 URL を含む href で存在
- project 詳細ページは reaction / share control を持たない
  （prod-smoke contract の `target=null` と一致）

## Files

- `1280-*.webp` / `390-*.webp` — 22 captures
- `capture-summary.json` — route / status / scrollH / bodyText / errors
- `interaction-verify.json` — 実操作の結果
