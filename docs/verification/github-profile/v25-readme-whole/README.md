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
  `prefers-color-scheme` の 4 象限で full-page still を撮影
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
| `readme-desktop-light.png` / `readme-desktop-dark.png` | desktop 全ページ still（45 images、broken 0） |
| `readme-mobile-light.png` / `readme-mobile-dark.png` | mobile 全ページ still |
| `motion-desktop-light-sheet.png` | desktop-light の scroll 中 18 フレーム contact sheet |
| `motion-mobile-light-sheet.png` | mobile-light 同上 |
| `capture-report.json` | status・画像数・broken 画像の機械記録 |

## 結果（2026-11-30、prod `version: 0.20.0`）

- 全 4 variant で `status=200`、**45 images・broken 0**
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

## 注意

- これは**機械的証跡**であり、デザイン受入の判断は人間の視覚
  レビューによる（§29.3: 画素差・CI PASS・AI APPROVE のみを
  受入根拠にしない）。#1393 は視覚受入まで open を維持する。
- dark variant の motion sheet は未生成 — theme は URL param で
  同一 renderer の別配色に過ぎず、motion 挙動は light で代表
  可能と判断（必要なら harness を dark にも拡張できる）。
