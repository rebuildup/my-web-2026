# v31 — §29.15 書体統一是正・指標視覚識別・Rank 構図再設計 Proof（Issue #1393）

`4195ea55`（`release-0-21-0` / v30-l-gauge R1–R6 修正候補）に対するユーザー評価（§29.15）の 4 是正項目および実描画監査・独立視覚レビューで検出した全構図欠陥を解消した実装（branch `1393m`）の Proof パッケージ。

before は `4195ea55` 時点の `v30-l-gauge/stacks-after/`、after は `1393m` 最終コードによる同一 production D1 snapshot（2026-11-30 取得、`stats.json` / `activity.json` / `presence.json`）からの実データレンダー。

## 1. 累積要件（C1–C12）および §29.15 是正項目への適合

| 項目 | 適合内容 | 証跡 |
|---|---|---|
| **§29.15 #1 / C5 / P1（R1 解釈是正・書体統一）** | `heroNum`/`stat`/`detail`/`data` の `mono: true` および散文中 `dataRuns()` による `<tspan font-family="ui-monospace...">` 差し替えを全面廃止。全 4 面を単一 sans-serif（`-apple-system,'Segoe UI',Helvetica,Arial,sans-serif`）へ統一し、比較・KPI 数値は `font-variant-numeric: tabular-nums` で桁揃え（`skills/numeric-typography` 準拠）。`ui-monospace` 出力ゼロを unit test で固定 | `stacks-after/*.png`, `bands.test.ts` |
| **§29.15 #2 / C8 / C9 / P5（Rank 構図再設計）** | `commits·PRs·issues / reviews·repos·stars·followers` の 2 行列挙詰め込みを廃止。desktop は縦罫線（`x=582`）で区切った専用 `GITHUB RANK` カラムとし、リング横に `Top 39.8% / all-time model / 7 activity metrics` を配置。arc 掃引を vendored `calculateRank` と一致する到達度 `1 - percentile/100` に是正。mobile もリング横 2 行構成で下段と十分な余白を確保 | `stacks-after/*.png`, `after/readme-*.png` |
| **§29.15 #3 / C2 / C4（指標の視覚的識別・構図欠陥是正）** | 単一 16×16 / 1.55px stroke 幾何アイコン語彙（flame / commit / PR / issue / star / repo / lock / comment / branch / delete / fork、`skills/iconography-system`）を導入。desktop `vitals` は 4 主指標（commits / PRs / issues / stars owned）＋縦軸 `x=582` 揃いの participated scope（`53,555 stars / across 28 contributed repos`）。`top-langs` desktop フッター衝突、`activity-map` desktop の `per 3h bucket · peak 9` と `30 events in 72h` 帰属分離、mobile 罫線と `RECENT EVENTS` 干渉、mobile 行間・PR 右揃え、Discord 内部バランスと mobile 左マージン配置をすべて是正。集約行バーは誠実な比例尺度のままニュートラル色化し、実名リポジトリの視認性を回復 | `stacks-before/*.png` vs `stacks-after/*.png` |
| **§29.15 #4（データ存在確認と視認性評価の分離）** | SVG 文字列 grep のみで判定せず、1:1 実描画画像の原寸目視＋拡張幾何監査（`text×text`, `text×hline`, `text×vline`, `text×dot`, `text×icon`, `overflow`、実データ 16 SVG＋エッジケース 8 SVG＋途中モーション 16×7 フレームで衝突 0）＋独立 2 パス視覚レビュー（Round 1 `REVISE` → 6 defect + 2 suggestion 修正 → Round 2 `APPROVE`）で検証。特定外部モデルの quota 回復に依存せず完結 | 本 README §4–§5 |
| **C1 コンパクトさ（寸法非退行）** | desktop **944px** ≤ 952px（−8px）、mobile **1,168px** ≤ 1,172px（−4px） | 本 README §2 |
| **C3 / C6 / C7 / C10 / C11 / C12** | Discord desktop 右側補助パネル / mobile マージン open-row、テキスト色中立（P2）、意味ある区切りのみ（P3）、数値・単位・分母の誠実な結合（`streak / longestStreak`, `last year / all-time`, `commits —` 等のラベル付き未計測）、§27 once/forwards/reduced-motion 契約、データ・配信・LKG・同期・Stack/Selected Work 維持 | `after/*`, `motion/*`, `bands.test.ts` |

## 2. 寸法非退行（同一実データ 2026-11-30 snapshot）

| surface | before (`4195ea55`) desktop | after (`1393m`) desktop | before (`4195ea55`) mobile | after (`1393m`) mobile |
|---|---:|---:|---:|---:|
| `identity` | 140px | **136px** | 172px | **156px** |
| `vitals` | 196px | **196px** | 328px | **324px** |
| `top-langs` | 160px | **156px** | 252px | **232px** |
| `activity-map` | 456px | **456px** | 420px | **456px** |
| **合計** | 952px | **944px (−8px)** | 1,172px | **1,168px (−4px)** |
| **C1 上限** | ≤ 952px | **PASS** | ≤ 1,172px | **PASS** |

## 3. 配信サイズ・機能・性能の非退行

| canvas（4 surface 計、light/dark 同一） | before (`4195ea55`) | after (`1393m`) | 差分 |
|---|---:|---:|---:|
| desktop | 59,596 B | **61,159 B** | +1,563 B (+2.6%) |
| mobile | 55,717 B | **57,546 B** | +1,829 B (+3.3%) |

内訳（after desktop）: `identity` 20,827 B / `vitals` 11,395 B / `top-langs` 9,445 B / `activity-map` 19,492 B（`activity-map` は mono `<tspan>` 撤去により 19.7KB → 19.5KB へ微減）。事前生成（`rendered.ts`）・R2 静的配信・LKG・同期・監視・Camo 経路・Stack マーキー・Selected Work は一切無変更。現行本番 TTFB 実測（2026-12-02、`https://rebuildup.dev/api/v1/github-profile/*?theme=light`）: `identity` 0.75s / `vitals` 0.45s / `top-languages` 0.55s / `activity-map` 0.18s（全 200）。

## 4. モーション・幾何監査の検証結果

- **拡張幾何監査（Settled）**: 実データ 16 SVG（4 surface × 2 theme × 2 layout）**0 issues**、エッジ状態 8 SVG（live Discord 長文アクティビティ、空/未計測 stats・langs・activity）**0 issues**。
- **途中フレーム幾何監査**: 16 SVG × 7 時点（`0 / 0.15 / 0.3 / 0.5 / 0.7 / 0.85 / 1.0`）**0 issues**。全 surface 再生時間 890–1,510ms（§27 上限 1,800ms 以内）。
- **途中フレーム目視検査での実バグ修正**: `vitals` のネスト `<svg x y>` アイコン（flame / commit / PR / issue / star / repo）に `gp-pop`（`scale(0.6)`）を当てると Blink が `transform-box: fill-box` の原点を外側原点へ解決し途中フレームで左上へ跳ねる現象を `motion/vitals-*-light-sheet.png` の目視で検出し、`gp-rise` へ修正・再撮影して解消を確認。
- **`<img>` 埋め込み実モーション（実データ）**: `motion/motion-report.json` — 全 8 シートで `progressed = 3..4`, `settleVsReplay = 0`。
- **`scripts/capture-github-profile-motion.mjs --check`**: 16/16 variant PASS（`0 failure(s)`, `settleVsReplay = 0`, top-level `docReduce = 0`）。
- **実 GitHub README 全体撮影（`after/capture-report.json`）**: 実ページ `https://github.com/rebuildup` に対する Camo 差し替え（scroll-stitch + surface-ink gate）で全 4 variant（desktop/mobile × light/dark）`status=200`, `broken=0`, `surfaces=4/4`, `inkMin = 0.0665–0.1143` PASS。18 フレーム scroll/entrance motion sheet 2 点（desktop/mobile light）収録。

## 5. 独立視覚レビュー記録（2 パス・2 ラウンド）

実装担当から分離した独立視覚レビュー（`skills/visual-review` Pass A 盲検 first-encounter + Pass B 仕様照合 + `skills/composition-review`、1:1 実画像ピクセル検証）を実施:

- **Round 1（`stacks-v2`）→ `REVISE`**: desktop の方向性・書体統一・アイコン識別・Rank 構図は高評価。mobile に 3 件の major defect（`GITHUB ACTIVITY` 行間 1–2px 接触と `PRs` 左揃え浮き、`bar = commits · max 4.5k` と `LAST 72 HOURS` の癒着、Streak→Contributions の 6px 逆転余白）と 3 件の minor defect（mobile `53,555` のウェイト差、desktop Streak/Contributions のバー・キャプション上下不統一、desktop `LAST 72 HOURS` ピーク点クリアランス 3px）＋ 2 件の提案（集約行バーのニュートラル色化、desktop バー左軸 `x=200` 統一）を検出。
- **Round 2（`stacks-v3`）→ `APPROVE`**: 全 6 defect と 2 提案の修正をピクセル計測で確認（mobile 行間 7–8px > 行内 2–5px、`PRs` 右端 `x=383` 整列、`bar = commits` 左寄せ＋罫線分離、Streak→Contributions 13px > 行内 10px、desktop バー左軸 `x=200` 統一、ピーク点クリアランス 11px）。残る非ブロッキング注記（desktop `of 210d longest` 下余白 +2px）も最終コードで反映済み。

## 6. 成果物一覧

| path | 内容 |
|---|---|
| `stacks-before/*.png` | 変更前（`4195ea55`）4 surface 縦積み（desktop/mobile × light/dark） |
| `stacks-after/*.png` | 変更後（`1393m` 最終版）4 surface 縦積み（desktop 800×944 / mobile 400×1168） |
| `after/readme-*.png` | 実 `github.com/rebuildup` + Camo 差し替え README 全体 still 4 variant |
| `after/motion-*-sheet.png` | 実 README での登場時系列 18 フレーム sheet（desktop/mobile light） |
| `after/capture-report.json` | 4 variant の status・broken・surface ink 率・override 記録 |
| `motion/*-sheet.png` | 実データ各 surface の `<img>` 埋め込み 7 時点コンタクトシート 8 点 |
| `motion/motion-report.json` | 実データ各 surface の進行・静止・非リプレイ画素差記録 |

## 7. 残ゲート（人間の明示承認）

- **#1393 の視覚受入**: 本パッケージ（`stacks-after/`, `after/`, `motion/`）のユーザー目視承認待ち。
- **v0.21.0 の正式公開**: PR マージ・リリース公開は人間の明示承認を必要とする。
