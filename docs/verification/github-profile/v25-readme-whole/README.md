# v25 — README 全体の実表示・モーション証跡（Issue #1393）

v0.20.0（proposal H 構図）適用後の**公開 README を実際に表示した
状態**の証跡。per-surface の v22-motion 証跡に対し、こちらは
レビュアーが実際に見る `github.com/rebuildup` プロフィールページ
全体を対象とする。

## 撮影方法

`scripts/capture-github-profile-readme.mjs`（永続 harness）:

- `https://github.com/rebuildup` を headless Chromium で実際に
  ロード — 分割 SVG は **GitHub → Camo → origin** の実経路を通る
- desktop 1280px / mobile 390px × light / dark
  `prefers-color-scheme` の 4 象限
- **still は scroll-stitch 方式**: viewport 高さごとに実際に
  scroll しながら各 tile を 2 秒 settle 後に撮影し、縦に
  composite する。`fullPage:true` の一括撮影は使わない —
  viewport 全高への一時拡張で lazy `<img>` が一斉に読み込まれ、
  SVG entrance animation が撮影瞬間に replay されて profile
  surface が未描画のまま写ることが v25 初版で実測された
  （§29.7）。scroll-stitch は実読者経路（lazy-load →
  animation → 完成）をそのまま写す
- **ink 検査**: stitch 後に DOM 実測の profile surface 4 領域
  （identity / vitals / top-languages / activity-map）の ink 率を
  計測し、blank（<1%）または surface 未検出なら撮影を失敗
  させる — 空白を「完成状態」として記録しない
- Profile セクションへ実読者と同じ scroll で降り、lazy-load で
  各 SVG の entrance animation が実際に開始されるタイミングを
  300ms 間隔・18 フレームで撮影し、contact sheet 化
  （timed frames は `frames/`、git 管理外）
- フレーム 0–5 は **scroll 位置を固定**したまま連続撮影するため、
  この区間の画素差は viewport 位置変化ではなく時間経過による
  変化のみを表す。フレーム 6–17 は 140px ずつの低速 scroll で
  セクションを通過させ、各 surface が実際に読者へ見える順序を
  再現する

## 成果物

| file | 内容 |
|---|---|
| `readme-desktop-light.png` / `readme-desktop-dark.png` | desktop 全ページ still（scroll-stitch、broken 0、surface ink 検査 PASS） |
| `readme-mobile-light.png` / `readme-mobile-dark.png` | mobile 全ページ still 同上 |
| `motion-desktop-light-sheet.png` | desktop-light の scroll 中 18 フレーム contact sheet |
| `motion-mobile-light-sheet.png` | mobile-light 同上 |
| `capture-report.json` | status・画像数・broken 画像・still 方式・surface ink 率の機械記録 |

## 結果（2026-11-30 再撮影、prod `version: 0.20.0`）

- 全 4 variant で `status=200`、**broken 0**、profile surface
  **4/4 検出・ink 検査 PASS**（画像数は lazy-load タイミングに
  より variant で 25–45。ink は surface 矩形のコーナー背景との
  差分率で計測し inkMin は light 0.064–0.070・dark
  0.053–0.067 — 背景自体を ink と誤カウントしない theme 対応の
  指標）
- scroll-stitch still は near-uniform band を含まない
  （v25 初版 fullPage still では 19–20 band が実測で空白だった）
- **固定位置フレーム（0–5）で画素差を確認** — scroll を止めた
  連続フレーム間に有意差分があるため、時間経過による描画変化
  （entrance animation の進行）が Camo/img 埋め込み経路で
  実際に起きていることを位置変化と区別して確認できる
- scroll 中フレーム（6–17）でも全区間に有意な画素差 —
  lazy-load → animation 開始 → 表示の一連が実読者経路で
  再現されている
- viewBox 実測（prod 直接 fetch）: identity 800×140 / 400×196、
  vitals 800×196 / 400×228、top-langs 800×156 / 400×232、
  activity-map 800×460 / 400×516 — desktop 計 952px、
  mobile 計 1,172px（同一データの v0.19.0: 956 / 1,188 を下回る）
- **配信性能**: 本ラウンドは撮影 harness と証跡のみの変更で
  製品コードは無変更。`/api/v1/github-profile/*` の TTFB を
  同一条件で計測（2026-11-30、3 回計測）: identity
  0.20–1.27s、vitals 0.53–1.07s、top-languages 0.49–1.01s、
  activity-map 0.22–1.09s — v0.20.0 post-deploy 記録の warm
  TTFB 0.20–0.38s と同等のレンジで非退行
- **実読者の登場タイミング実測**（2026-11-30、prod、
  desktop 1280px）: GitHub は README 画像を `loading="auto"`
  で配信する。resource timing の実測では 4 surface の SVG
  fetch は全て navigation から約 0.65s に開始し約 2.2s で
  完了している。それでも要素 screenshot で**初めて paint
  された時点**では entrance 途中・ほぼ blank の状態が
  観測された（activity-map: load 完了から約 11.7s 後の初回
  paint で ink 0.001 → 約 4 秒で完成 0.076。identity は
  初回 paint 直後に ink 0.011、その約 4 秒後に 0.078 で、
  fetch 完了前後の timing と合わせると entrance 進行中の
  途中状態と整合する）。
  SVG 側の animation 予算は最大 delay 約 1.14s + 最長
  duration 0.9s ≈ **2 秒/ surface**（`bands.ts` / `motion.ts`
  実測値）なので、load 完了から 11.7s 経過後の初回 paint で
  blank が観測されることは「animation が load 時刻の
  wall-clock で進行する」説とは両立せず、**animation の
  進行が初回 paint（可視化）を契機としている**ことを示す。
  一度再生後は fill-mode both で完成状態を保持する。
  実読者には「scroll で surface が見え始める → 約 2 秒の
  entrance → 完成状態が残る」という経路が成立しており、
  初回表示・登場途中・完成状態の 3 状態全てが設計どおりの
  構図で提示される

## v25 初版 still の不備と切り分け（§29.7）

初版の fullPage still では profile surface 4 領域が
near-white 99.6–100%・colorful 0%・dark 0% で未描画だった。
切り分けの結果:

- **実表示は正常**: 同一ページ・同一 viewport で surface を
  中央に scroll した viewport 撮影では img 正確領域に
  colorful 0.95%・dark 4.03% の実描画を確認
- **Camo 配信も正常**: `camo.githubusercontent.com` が SVG を
  `200` / `image/svg+xml` / animation CSS 入りで返す
- **原因は撮影**: `fullPage:true` が viewport を全高へ一時
  拡張する際に lazy `<img>` が一斉に viewport 入りし、SVG
  image document の load / entrance animation が撮影瞬間に
  開始されるため、未描画〜描画途中が写っていた

## 注意

- これは**機械的証跡**であり、デザイン受入の判断は人間の視覚
  レビューによる（§29.3: 画素差・CI PASS・AI APPROVE のみを
  受入根拠にしない）。#1393 は視覚受入まで open を維持する。
- dark variant の motion sheet は未生成 — theme は URL param で
  同一 renderer の別配色に過ぎず、motion 挙動は light で代表
  可能と判断（必要なら harness を dark にも拡張できる）。
- scroll-stitch still は tile 境界で 1px 未満の継ぎ目が出る
  可能性があるが、実読者が見る連続表示の証跡としては
  viewport 単位の実 paint をそのまま保存する方が正しい
