# v28 — proposal J "INDEX" 実装の before/after 証跡（Issue #1393）

§29.9 で P1–P8 設計原則として固定した v0.20.1 不合格指摘に対し、
承認済み構図 **proposal J "INDEX"**（`v27-proposals/j/`、desktop
APPROVE・mobile v3 APPROVE）を `src/http/github-profile/data/bands.ts`
の 4 surface renderer へ実装した差分の Proof。before は現行
proposal H 系 renderer（v0.20.1 相当）、after は J 実装。

## 変更内容

- **identity**: circular avatar seal + `rebuildup` hero + tagline +
  `GitHub data synced …` + Discord row（brand chip `#5865f2` +
  `Discord · samuido` + status dot + 正直な status 句）。
  パネル・第 2 hero・装飾色なし
- **vitals**: `CURRENT STREAK` / `CONTRIBUTIONS` の hero figure
  （数値+単位を同 baseline で結合）、rank は muted context
  （`rank B+ · top 40% of all-time model inputs`、desktop/mobile
  共通 — R4 で mobile の scope tail 欠落を修正）、
  detail totals 1 行 + participated scope footnote
  （`53,555 stars across 28 contributed repos`）。mobile は
  hero 2 段積み + 2×2 stat grid に再グリッド
- **top-langs**: ALL / OWNED / PARTICIPATED の 3 scope band
  （label + segmented bar + wrap legend）+ `share of repository
  language bytes` footer
- **activity-map**: `REPO OUTPUT` ledger（`{n} commits` / `{n} PRs`
  を数値に結合、比例 meter、`bar = commits · max X`、
  `Total — … active repos`）、desktop は `LAST 72 HOURS`
  sparkline と `RECENT EVENTS` ledger を grid 両側に、mobile は
  積み上げ
- データ契約・model composition・honesty 規則（未計測は `—`、
  fake zero 禁止）・§27 once-only entrance 契約は不変

## 撮影方法

v26 と同一 harness（`.tmp/readme-ba/capture.mjs`）:

- 実ページ `https://github.com/rebuildup` を headless Chromium で
  読み込み、profile surface 4 種の **Camo リクエストのみ**を
  local real-data SVG render へ差し替え
- before/after は同一 production D1 snapshot dump
  （`.tmp/realdata/*.json`、observedAt = 2026-11-30 09:00 JST、
  `received_at` 同一）から render するため、差は renderer のみ
- still は scroll-stitch（実 scroll + settle → 縦 composite）、
  motion は surface 表示中 18 フレームを contact sheet 化
- per-surface 最終状態 PNG は各 SVG を `<img>` で 2.6s 待機後に
  ネイティブ解像度で撮影（`.tmp/shots-j2/`、review 用。commit 対象外）

## 成果物

| path | 内容 |
|---|---|
| `before/readme-*.png` / `after/readme-*.png` | README 全体 still 4 variant（desktop/mobile × light/dark） |
| `before/motion-*-sheet.png` / `after/motion-*-sheet.png` | desktop-light / mobile-light の登場時系列 18 フレーム sheet |
| `before/capture-report.json` / `after/capture-report.json` | status・画像数・broken・surface ink 率・override hit の機械記録 |
| `stacks-before/*.png` / `stacks-after/*.png` | 4 surface を縦積みした単体比較（desktop 800px / mobile 400px × light/dark） |
| `motion/*-sheet.png` | surface 別の登場フレーム sheet（desktop/mobile dark、7 時点） |

## 結果

- 全 variant で `status=200`、**broken 0**、profile surface
  **4/4 検出**。after の surface ink 率: desktop-light
  0.042–0.101、desktop-dark 同水準、mobile-light 0.093、
  mobile-dark 0.089（before と同じ計測系・同じく PASS 域）
- **配信サイズ**: SVG byte 数は vitals 8.0→4.0KB、top-langs
  12.5→9.0KB、activity-map 19.3→13.2KB（desktop dark）と縮小、
  identity のみ +1.6KB（avatar data URI が支配的）。render 経路・
  camo・事前生成は不変のため TTFB への影響なし
- **寸法**: desktop 合計 952px → **1,168px**、mobile 合計
  1,172px → **1,584px**。J は whitespace 主導の再設計で、
  §29.5 の compactness baseline（1,004px）は proposal H 確定前の
  値であり、§29.9 は高さ予算を再固定していない。空白は
  「未描画の残り」ではなく確定構図の余白（ink 検査・最終状態
  review で確認）
- **独立レビュー（MiniMax-M3 pi CLI vision、2 ラウンド）**:
  - R1（縮小・登場途中 frame を誤読した疑いのある指摘含む）→
    最終状態ネイティブ解像度で再検証し、activity band 欠落・
    vitals grid 欠落・lang bar 不整合・Private repos 不可視・
    chip 不明瞭は**全て animation 途中 frame 由来の誤読**と裁定
  - R2（最終状態 10 surface）→ 8 APPROVE、identity 2 件
    REVISE（D1 status dot の接触・D2 `github`→`GitHub`）
  - 修正後 R3 → **全 surface APPROVE**。D3（footnote の scope
    曖昧性）は `53,555 stars across 28 contributed repos` へ
    copy 修正で解消。D4（mobile/desktop で `Other public (N)`・
    `max` が異なる）は topN=3/5 の設計どおりの集約差であり、
    同一 scope の別解釈ではないため対応不要と裁定
- **P1–P8 対応**: R2 レポート §4 の原則別監査で P1–P7 PASS、
  P8 は once-only 契約どおり最終状態で全要素が完了（途中状態も
  `motion/` sheet で破綻なし）
- **R4（最終受入級 audit、commit 済み after/ 画像 6 点対象）**:
  NEEDS-FIXES → 実装との照合で 2 件を実 defect と裁定し修正、
  残りは approved mock どおりの構図または撮影標本の誤読と裁定:
  - **修正1（P1）**: desktop top-langs の scope label 列が固定
    146px で、`PARTICIPATED REPOS`（tracking 込み ~159px）が
    bar の第 1 segment 下へ潜り込み末尾 glyph が消失 →
    最長 label + tracking から列幅を算出するよう変更
    （bar 左端 170→200px）
  - **修正2（P1 相当）**: vitals rank が desktop のみ
    `all-time model inputs` を持ち mobile は `rank B+ · top 40%`
    で scope を欠落 → percentile を母集団に結合した
    `top X% of all-time model inputs` へ両 canvas で統一
  - **裁定（対応不要）**: REPO OUTPUT の `bar = commits · max X`
    は desktop（Total 行右）・mobile（head 直下）ともに存在し
    approved mock と同位置（P1-2 は caption 見落とし）；
    stack marquee 端の icon は edge-dissolve mask の途中状態で
    「不可視」に見えたもの（48 icon 全てが marquee で render
    され、caption `48 technologies · 2 categories` は正しい）；
    vitals hero 右側の余白・event ledger の右寄せ timestamp・
    Total 行の `commits · PRs` 語順はいずれも approved J mock
    どおりの構図；light/dark still の `Selected work` frame 差は
    GitHub chrome 側の標本差で SVG surface の差ではない
  - 修正後に after/ 全成果物（4 still・2 motion sheet・
    4 stack PNG・4 per-surface motion sheet・capture-report）を
    同一 real-data snapshot で再撮影

## 残ゲート

- **#1393 のデザイン受入はユーザーの視覚レビュー待ち**。
  本証跡は機械的検証と独立レビューの記録であり、受入の代替では
  ない（§29.3）
- 正式公開は別途明示承認を要する
