# v30 — proposal L "GAUGE" 実装の before/after 証跡（Issue #1393）

J "INDEX" が cumulative requirements C1–C12（`3bda4a7c`）で不合格と
なった後の再構成ラウンドで、承認済み構図 **proposal L "GAUGE"**
（`v29-proposals/`、選定記録 `f7e73a19`）を
`src/http/github-profile/data/bands.ts` の 4 surface renderer へ実装した
差分の Proof。before は **J 最終形**（R4 修正込み `24b3db75` 相当）、
after は L 実装（`fcc57a22` + dark-audit 修正 `bff112db`、branch
`1393i` head）に、ユーザー視覚レビューで検出された 6 件の不整合
（§29.13 の R1–R6、記録 `cbe42d5c`）を解消した修正 `6327e2d1`
（branch `1393k` head）を適用した再レンダー。**after 側の証跡は
R1–R6 修正後に再撮影したもの**（後述「R1–R6 修正後の証跡
リフレッシュ」）。before 側は変更なし。

## before レンダラの確定（証跡上の注意）

依頼時に指定された `.tmp/realdata-after/svg/` は **proposal H の
レンダリングと byte 同一**（`.tmp/realdata/svg-h-baseline/` と全 16
ファイル一致、`Discord` / `rank` / `share of repository language
bytes` 等の J 固有要素を含まない）であり、J ではなかった。実際の
before には J 最終形の実データ SVG レンダー `.tmp/stacktmp-{light,
dark}-{desktop,mobile}/`（2026-12-01 18:11 生成、R4 修正 commit
`24b3db75` の作業木由来）を `<surface>-<theme>-<layout>`
命名で symlink した `.tmp/readme-v30/jsvg-all/` を使用した
（寸法は commit `24b3db75` で再撮影された v28 `stacks-after/` と一致:
desktop 1,144px / mobile 1,584px）。after は
`.tmp/v29-impl/svg/`（R1–R6 修正 `6327e2d1` 後の post-fix
レンダー。R4 までは `bff112db` の commit message が "APPROVE on
all four renders" を記録していたが、R1–R6 修正後の再監査は後述の
とおり機械検証のみ）。

## 変更内容（J → L GAUGE）

- **identity**: avatar seal + hero + tagline + Discord row の骨格は
  維持しつつ、L は gauge 表現へ再構成（詳細は `v29-proposals/` と
  `docs/visual/github-profile-readme.md` を参照）
- **vitals**: hero figure + rank ring（`B+ · 39.8 percentile · of
  all-time model inputs`）+ streak / contribution-share meter
  （`210 / 365 = 57.5%`、`18,970 / 40,187 ≈ 47.2%`）
- **top-langs**: ALL / OWNED / PARTICIPATED の 3 scope band + legend
- **activity-map**: `GITHUB ACTIVITY` — `LAST 72 HOURS` pulse
  （`24 × 3h buckets`）、`RECENT EVENTS` ledger（`30 events · peak 9`）、
  repo bar ledger（`bar = commits · max …`）。mobile は単一カラム
  reflow、Discord は open row
- データ契約・honesty 規則（未計測は `—`、fake zero 禁止）・§27
  once-only entrance 契約は不変

## 撮影方法

v26–v28 と同一 harness（`.tmp/readme-ba/capture.mjs`）:

- 実ページ `https://github.com/rebuildup` を headless Chromium で
  読み込み、profile surface 4 種の **Camo リクエストのみ**を local
  real-data SVG render へ差し替え
- before/after は同一 production D1 snapshot dump
  （`.tmp/realdata/*.json`、observedAt = 2026-11-30）から render
  するため、差は renderer のみ
- still は scroll-stitch（実 scroll + settle → 縦 composite）、
  motion は surface 表示中 18 フレームを contact sheet 化
- stack PNG は `.tmp/stack-shot-wait.mjs`（entrance 3.5s 待機後に
  4 surface を縦積み、desktop 幅 800px / mobile 幅 400px）

## C1 高さテーブル（stack PNG 実測）

| canvas | before (J final) | after (L GAUGE) | budget | 判定 |
|---|---|---|---|---|
| desktop | 1,144px | **952px** | 952px | 予算内・J 比 −192px |
| mobile | 1,584px | **1,172px** | 1,172px | 予算内・J 比 −412px |

L は J が拡大させた whitespace を解消し、proposal H 時代の compactness
budget（952 / 1,172）へ正確に復帰する。**非回帰達成**。

## 成果物

| path | 内容 |
|---|---|
| `before/readme-*.png` / `after/readme-*.png` | README 全体 still 4 variant（desktop/mobile × light/dark） |
| `before/motion-*-sheet.png` / `after/motion-*-sheet.png` | desktop-light / mobile-light の登場時系列 18 フレーム sheet |
| `before/capture-report.json` / `after/capture-report.json` | status・画像数・broken・surface ink 率・override hit の機械記録 |
| `stacks-before/*.png` / `stacks-after/*.png` | 4 surface 縦積み比較（desktop 800px / mobile 400px × light/dark） |

## 結果

- 全 8 variant（2 phase × 4）で `status=200`、**broken 0**、profile
  surface **4/4 検出**
- after の surface ink 率（R1–R6 修正後の再撮影）:
  desktop-light 0.076–0.207、desktop-dark 0.067–0.209、
  mobile-light 0.112–0.981、mobile-dark 0.117–0.987
  （before も同系: 0.042–0.135）。gate は `inkRatio < 0.01` の blank
  検出のみで全 surface PASS
- **ink 計測の既知アーティファクト**: mobile variant で 1 surface が
  ~0.98 を記録する（after は identity、before は vitals）。原因は
  scroll-stitch 端の corner 4 点サンプリングが直下セクションの暗い
  要素を拾い背景推定を汚染する harness 側の事象で、still 本体の
  crop 検証では描画欠落なし。before/after で発生 surface が異なる
  ことからも renderer 差ではない。実装上の対応は不要と裁定
- **motion**: 両 phase とも 18 フレームの登場 sequence を撮影。
  once-only entrance 契約どおり最終状態で全要素が完了し、途中状態
  の破綻なし（`motion-*-sheet.png` 参照）

## 独立レビュー

- **R3（light、stack 800×952 / 400×1172）**: desktop / mobile とも
  **APPROVE**、P1–P3 指摘なし（`.tmp/review-v29-impl-r3.txt`、
  commit 対象外の review ログ）
- **R4（最終 visual audit、light/dark × desktop/mobile 4 render +
  approved mock 2 点）**: dark theme で meter / bar track の
  判別性・mobile caption 欠落（`24 × 3h buckets`、`30 events ·
  peak 9`、`bar = commits · max` 凡例・hairline 分離）・rank の `B+`
  重複・Discord 文言不一致の指摘を `bff112db` で全て修正し、
  **全 4 render APPROVE・指摘ゼロ**（`.tmp/review-v29-impl-r4.txt`）
- **R5（R1–R6 修正後の再監査）**: `6327e2d1` の 6 修正について、
  レンダリング済み SVG に対する機械的検証に加え、quota 代替経路
  （opencode `nemotron-3.5-super-vl-free`）で after/ 実画像の
  独立 vision audit を実施した。初回 broad audit の NEEDS-FIXES
  5 指摘は全て SVG 本文・PNG 字幅計測との照合で誤検出と裁定
  （mono 数字・Discord module・owned stars・メーター分母・
  brand 色 text の各指摘を反証）。focused 再質問では
  desktop/mobile とも defect 検出ゼロ。dark broad audit は
  実在しない文字列を報告したため破棄し、dark は SVG 本文の
  同一構造で検証。裁定の詳細は正本 §29.14 を参照。
  R4 までの APPROVE は修正前レンダーに対するものであり、
  本 R5 audit が R1–R6 後レンダーに対する独立確認に相当する
  （ただし free tier 軽量モデルであり、強モデルでの再 audit は
  quota 回復まで保留 — §29.14 の留保参照）

## R1–R6 修正後の証跡リフレッシュ（2026-12-02）

ユーザー視覚レビューで検出された 6 件の不整合（§29.13 の R1–R6、
記録 commit `cbe42d5c`）を `6327e2d1` で修正した後、**after 側の
証跡のみ**を再生成した。before 側（`before/`、`stacks-before/`）は
J 最終形のまま不変。

- **入力 SVG**: `.tmp/v29-impl/svg/` の 16 ファイル
  （`<surface>-<light|dark>-<desktop|mobile>.svg`）は
  `6327e2d1` 適用後の現行レンダーであることを確認済み
  （例: `vitals-light-desktop.svg` に `stars owned` と
  `of longest streak` を含有 — R5 / R3 の修正痕跡）
- **再撮影**: `.tmp/readme-ba/capture.mjs` を `PHASE=after` /
  `SVG_DIR=.tmp/v29-impl/svg` で再実行し、`.tmp/readme-v30/after/`
  の still 4 variant・motion frame・sheet・`capture-report.json` を
  上書き。`docs/verification/.../after/` へ `readme-*.png` 4 点・
  `motion-*-sheet.png` 2 点・`capture-report.json` を再配置
- **stack PNG**: `.tmp/readme-v30/stacksrc/after/` の symlink が
  指す現行 SVG から `.tmp/stack-shot-wait.mjs` で
  `stacks-after/` 4 点を再生成。実測高さは **desktop 952px /
  mobile 1,172px で予算不変**（C1 テーブルの after 列はそのまま
  有効）
- **機械的検証**: `capture-report.json` は 4 variant 全て
  `status=200`・broken 0・surface ink 4/4 検出。R1–R6 各修正の
  存在確認はレンダー済み SVG に対する grep レベルの機械検証で
  実施（上記 R5 項参照）
- **視覚監査の実施状況（正直な記録）**: R1–R6 修正後の独立
  vision 監査は opencode `nemotron-3.5-super-vl-free` で実施し、
  提起された全指摘を客観的証拠で裁定済み（上記 R5 項・§29.14）。
  ただしレビュアーは free tier 軽量モデルであり、MiniMax-M3 /
  codex 等の強モデルでの再 audit は quota 回復まで保留される。
  本リフレッシュは機械的検証・実測値・代替 vision audit の記録
  であり、最終的な視覚受入はユーザーレビューに委ねられる

## 配信サイズ（同一実データ render の SVG byte 数）

| canvas（4 surface 合計、light/dark 同一 byte 数） | J (before) | L (after、R1–R6 修正前) | L (after、`6327e2d1` 後) | 差分（修正後 vs J） |
|---|---|---|---|---|
| desktop | 46,788 B | 54,218 B | 59,596 B | +27.4% |
| mobile | 46,273 B | 50,296 B | 55,717 B | +20.4% |

増分は rank ring・share meter・pulse 等の造形要素に加え、R1–R6
修正（mono tspan・rank inputs 列挙・ラベル付き未計測値等）の
テキスト量分。render 経路・camo・事前生成は不変のため TTFB への
影響なし。surface 別（修正後、desktop）では activity-map が最大
（19.7KB、pulse + events ledger の造形分）、vitals は 8.9KB
（ring + meters + rank inputs）。

## 既知の許容差分

- `28 contributed repos · 53,555 stars` の muted strip は R3 で
  stated acceptable deviation と裁定済み
- real-data 依存の表示差（repo 集約・`Other public` rollup 等）は
  renderer の視覚 defect ではない
- before/after の still 全体高さは同一（GitHub chrome + 同一
  snapshot のため）。差分は 4 surface の SVG 内容のみ

## 残ゲート

- **#1393 のデザイン受入はユーザーの視覚レビュー待ち**。
  本証跡は機械的検証と独立レビューの記録であり、受入の代替では
  ない（§29.3）
- 正式公開は別途明示承認を要する
