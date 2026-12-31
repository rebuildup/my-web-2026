# v0.26.10 frozen-candidate visual verification evidence (re-freeze)

- Candidate: `release-0-26-10` head
  `aa01fe213`（レビュー指摘対応後の再凍結候補。freeze run
  [52939994221](https://github.com/rebuildup/my-web-2026/actions/runs/52939994221)）
- 前回候補 `684d94fff` からの差分: `071c5add7`（publication
  contract / sync runner の検証強化・reader fallback・docs）と
  `aa01fe213`（render-contract fingerprint の excluded 追加）の
  2 commit。描画層・route・style の変更なし。
- Captured: 2026-12-31 (JST)
- Candidate served build: `pnpm dev` with
  `MY_WEB_2026_DATA_SOURCE=production-readonly`（Issue #377 の
  remoteBindings — D1/R2 binding が本番リソースを指し、write は
  runtime が拒否する開発モード）。port 3200、
  `02610-release` worktree HEAD = `aa01fe213`。
- Production baseline: `https://rebuildup.dev`（v0.26.9 配備済み）
  を同一 session・同一 script・同一 viewport で撮影。
- 比較対象の補助 baseline: 前回候補 `684d94fff` の 22 capture
  （`shots-02610-candidate-proddata`）— コード差分が表示へ影響
  しないことの直接証拠として使用。
- Viewports: PC 1280×900 / SP 390×844、fullPage screenshot。
  撮影前にページ全高をスクロールして lazy media を全て load
  させてから撮影。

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

candidate ↔ prod および candidate ↔ 前回候補 `684d94fff` を
PIL `ImageChops.difference`（channel max > 16）で全 22 pair 比較:

- **vs prod**: 16/22 pair が pixel 完全一致（diff 0）。差分が
  残る 6 pair は全て live-data / 既知 artifact 領域に限定:
  - `/`（PC 0.914% / SP 19.321%）: GitHub activity / now strip /
    リアクション集計など live feed。prod 同士の連続撮影でも
    同程度の noise が出る（noise floor 確認済み）。
  - `390-contact` 0.115% / `390-portfolio` 0.209% /
    `390-tools` 0.433%: reaction counter 等の live 値。
  - `390-proj-ube-kosen-map` 5.898%: Three.js canvas の image
    loading 非決定性。前回候補でも prod 比 6.179%・prod 同士
    control でも同程度の差を確認済みの既知 artifact。
- **vs 前回候補 `684d94fff`**: 19/22 pair が pixel 完全一致。
  差分は `/`（live feed）、`/about`（0.2% の live 要素）、
  `1280-proj-ube-kosen-map`（6.179%、同一の image-loading
  artifact）のみ — 今回のコード差分は表示へ影響しない。

## Verdict

candidate `aa01fe213` は前回 PASS 済み候補 `684d94fff` と表示が
一致し、本番 v0.26.9 に対しても既知の live-data 差分のみ。
表示欠陥・retreat なし — **PASS**。
