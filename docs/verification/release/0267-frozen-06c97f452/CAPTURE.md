# v0.26.7 frozen-candidate captures — 06c97f452

最小公開ベースライン（#1781 / PR #1783）の凍結候補に対する
PC1280 / SP390 実キャプチャ。release→main 公開承認の判断材料。

## 対象

- Candidate SHA: `06c97f45260b8a017e580adb138cb340c83fd857`
  （`release-0-26-7` head at freeze。Phase A attestation PASS:
  `docs/verification/supply-chain/attestation-byte-comparison-2026-12-30-06c97f452.md`
  — release-0-26-7 branch 上の記録）
- Candidate build: 同 SHA の freeze run
  [52659045557](https://github.com/rebuildup/my-web-2026/actions/runs/52659045557)
  の `cf-build-output` と byte 同一の tree（local preview、
  `vite preview` + workerd、persisted local D1/R2 に production
  snapshot を sync 済み）
- Baseline: `https://rebuildup.dev`（v0.26.6、公開中の現行本番）

## 条件

- viewport: 1280x800 / 390x844、deviceScaleFactor=1、locale=ja-JP
- analytics consent = denied（`localStorage` 初期化）、cookie/banner
  差分なし
- full-page PNG → 可逆 WebP（元 PNG と復号画素一致）
- route 一覧: `/` `/about` `/portfolio` `/portfolio/{ube-kosen-map,
  ido-bata-server-bot,reel-2025,ugoita}` `/links` `/contact`
  `/privacy` `/tools` `/tools/text-counter`（publication.json の
  公開面と一致）

## ファイル

- `1280/` `390/` — candidate の WebP（`<route>-<viewport>.webp`）
- `baseline-1280/` `baseline-390/` — 同条件の現行本番 WebP
- `candidate-smoke` 相当の機械計測: 全 24 route で HTTP 200、
  `overflowX=0`、pageerror 0。console の
  youtube-nocookie CSP report-only warning は baseline と同一の
  既存事象（reel-2025 / ugoita）。

## 実測サマリ（機械計測、画像判定ではない）

- candidate scrollHeight: home 3031/2954、about 1070/1346、
  portfolio 800/844、各 project 1256–2929、links 972/1498、
  contact 800/844、privacy 2223/2882、tools 800/844、
  text-counter 800/844（1280/390）
- baseline は全ページ公開のため scrollHeight が全般に大きい
  （例: home 1280 で prod とは面構成が異なる）— 情報量削減は
  #1781 の目的どおりの差分
- 非公開直接URLの拒否（candidate で実測）: `/commission`
  `/activity` `/projects/dotfiles` `/keyboard` `/now` `/current`
  `/card` `/github-profile` `/design-system` `/stack` および
  未公開 project slug（`/portfolio/ido-bata-website` 等）・
  未公開 tool（`/tools/pomodoro` `/tools/design-md`）は全て 404。
  `/admin` は `/admin/login` へ 307（auth gate 維持）。
  `/share/procon2026/` は publication-surface 契約で宣言済みの
  静的公開ページのため 200（baseline と同じ）。
- `/media/<key>` 実測: snapshot 196 keys を sweep。公開対象
  project の media は全て 200（`ido-bata-server-bot` cover
  `portfolio/notion/ef227abf…` を含む）。未公開 project 由来の
  key は fail-closed 404 — publication 縮退の意図どおり。
- 実操作: home の内部リンクは公開面のみ（11 件）、portfolio
  index は公開 4 project のみ、`/tools/text-counter` の app
  iframe が読み込まれ入力を受理、`/contact` は X 導線を描画、
  pageerror 0。

## 判定

画像の目視判定（PASS/HOLD）は supervisor が実施する。
本ディレクトリは証跡であり、判定を代替しない。
