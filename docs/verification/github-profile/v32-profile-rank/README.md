# v32 Proof — 単一プロフィール・右側変動情報・拡大 Rank リング・Rank 算出整合性（Issue #1433 / 親 #1393）

- **設計正本**: `docs/visual/github-profile-readme.md` §29.17
- **データ正本**: `docs/domain/github-profile-data.md` §3.1
- **対象ブランチ / PR**: `1433` → `release-0-21-0`（PR #1434）
- **同一実データ基準**: 本番 D1 スナップショット（2026-12-02T00:30:08Z `github_stats` / 2026-12-01T12:00:00Z `github_activity` / 2026-12-02T00:00:00Z `discord_presence`）を v31（`497fb413`）と v32 の双方へ同一入力として供給。
- **承認状態**: **視覚受入（#1393）・正式公開（PR #1432 `release-0-21-0` → `main`）ともに人間の明示承認待ち**。

---

## 1. Rank 算出の整合性（A → B 回帰の原因解明・同一入力比較・回帰テスト）

### 原因（上流ソースとの照合による完全特定）

1. 本リポジトリが vendor 元として明記している上流 `Pranesh-2005/github-readme-stats-fast@8e2c76e59a9e2407f2c80f4e23704a04e8db21ad` の `src/calculateRank.js`（および現在の `main`）は、`anuraghazra/github-readme-stats` の `src/calculateRank.js` と **byte-for-byte 同一** である（`exponential_cdf(x) = 1 - 2^-x`, `log_normal_cdf(x) = x / (1 + x)`, medians `1000|250, 50, 25, 2, 50, 10`, weights `2, 3, 1, 1, 4, 1` = 合計 12, `repos` 不使用）。
2. Issue #933（`c5a7bef5`, 2026-11-16）で `src/vendor/github-readme-stats-fast/calculateRank.ts` を移植した際、上流には存在しない独自係数（`mu = 5.5, sigma = 1.5, lambda = 0.05` → `stars/followers/repos` の中央値がすべて $e^{5.5} \approx 245$、重み `10|5, 5, 1, 2, 2, 12, 8` = 合計 40、未使用ローカル変数 `let score`）が誤記されていた。
3. Issue #1245 / #1262 はその誤記版を「上流現行（`rank.current`）」、正規の上流実装を「旧式（`rank.legacy`）」と取り違えて併記した結果、本番プロフィールが `B+`（39.8%）と表示される計算回帰が定着していた。

### 同一入力による新旧比較

| 入力セット（実スナップショット） | 旧（誤記版 `c5a7bef5`） | 修正後（上流 `8e2c76e5` 厳密一致） | 備考 |
| --- | --- | --- | --- |
| **2026-12-02 本番実データ**<br>`all_commits: true, commits: 27918, prs: 7567, issues: 6295, reviews: 148, repos: 134, stars: 180, followers: 20` | **B+**（`39.8%`） | **A+**（`10.0%`） | 同一入力で 29.8 pt の計算回帰を解消 |
| **2026-11-27 契約サンプル**<br>`all_commits: true, commits: 24912, prs: 6910, issues: 5800, reviews: 120, repos: 130, stars: 174, followers: 20` | **B+**（`40.1%`） | **A+**（`10.2%`） | 実データ変化ではなく算出式の不整合 |
| **過去履歴相当**<br>`all_commits: true, commits: 12000, prs: 2000, issues: 1500, reviews: 40, repos: 80, stars: 110, followers: 15` | **B+**（`44.9%`） | **A**（`13.8%`） | 過去の `A` 表示と完全整合 |

### 修正内容と回帰テスト

- `src/vendor/github-readme-stats-fast/calculateRank.ts`: 上流 `Pranesh-2005/github-readme-stats-fast@8e2c76e5` の `src/calculateRank.js` と完全一致する数式・定数・閾値へ復元（A/A+ のハードコードや恣意的調整は一切なし）。
- `src/http/github-profile/works/manifest/catalog/stats-source.ts` / `src/http/github-readme-stats/stats-card-source.ts`: `snapshot.rank.inputs` がある場合は保存済み入力から正規 `calculateRank` を直接評価し、次回 `sync-github-stats` 実行前の既存 D1 スナップショットでも即座に整合値を表示。
- `docs/domain/github-profile-data.md` §3.1: 誤記原因と `rank.current` / `rank.legacy` の完全一致を誠実に更新。
- 回帰テスト:
  - `src/vendor/github-readme-stats-fast/__tests__/calculateRank.test.ts`（6 tests PASS — 上流基準入力・境界値・2026-12-02 実データ `A+ 10.0%`・`all_commits: false`・`repos` 不依存を固定）
  - `scripts/sync-github/stats.test.mjs`（11 tests PASS — `rank.current` と `rank.legacy` の完全一致および 2026-12-02 実データ回帰を固定）

---

## 2. v31 vs v32 完成画像比較・Rank リング実寸改善・寸法非退行

### 同一実データ（2026-12-02）での寸法・リング実寸比較

| 項目 | v31（before, `497fb413`） | v32（after, #1433） | 上限 / 判定 |
| --- | --- | --- | --- |
| **Desktop 合計高さ** | 944px（136+196+156+456） | **944px**（140+192+156+456） | ≤ 952px **PASS（+0px）** |
| **Mobile 合計高さ** | 1,168px（156+324+232+456） | **1,168px**（168+328+232+440） | ≤ 1,172px **PASS（+0px）** |
| **Rank リング実寸（Desktop）** | `r=23px, sw=4.5px`（外径 50.5px） | **`r=37px, sw=7px`（外径 81px, +61%）** | 明確拡大 **PASS** |
| **Rank リング実寸（Mobile）** | `r=18px, sw=4px`（外径 40px） | **`r=28px, sw=6px`（外径 62px, +56%）** | 明確拡大 **PASS** |
| **Rank 評価文字サイズ** | 15px / 13px | **`rankGrade` 26px / 22px（weight 800）** | 主計器階層 **PASS** |
| **単一プロフィール（C3）** | 右側に Discord 独立パネル + `samuido` 重複 | 左に単一本人（avatar + 状態ドット + `rebuildup` + inline badge + tagline + GitHub stamp）、右に `ACTIVITY` + 補助統計 3 項目（`134 owned repos / 20 followers / 148 reviews (1y)`）、囲みパネル廃止 | §29.17 C3 **PASS** |
| **SVG 配信サイズ（Desktop 4 枚計）** | ~61.2 KB | **63.6 KB**（23.6 + 11.2 + 9.4 + 19.5 KB） | 軽量維持 **PASS** |
| **幾何衝突監査（全 52 SVG）** | — | **0 issues**（16 stack + 36 Discord state） | **PASS** |
| **途中フレーム幾何監査（16×7 時点）** | — | **0 issues** | **PASS** |

### 証跡ファイル一覧

- **v31 vs v32 4 バリアント完成スタック比較（同一 2026-12-02 実データ）**:
  - Before (`stacks-before/`): `desktop-dark.png`, `desktop-light.png`, `mobile-dark.png`, `mobile-light.png`
  - After (`stacks-after/`): `desktop-dark.png`, `desktop-light.png`, `mobile-dark.png`, `mobile-light.png`
- **実 `github.com/rebuildup` README 全体静止画・モーション（Camo 差し替え実描画）**:
  - `after/readme-desktop-dark.png`, `after/readme-desktop-light.png`, `after/readme-mobile-dark.png`, `after/readme-mobile-light.png`
  - `after/motion-desktop-light-sheet.png`, `after/motion-mobile-light-sheet.png`
  - `after/capture-report.json`（全 4 バリアント `intercepted=4`, `brokenImages=0`, `inkMin ≥ 0.09`）
- **Discord 全 9 状態実描画・構図安定性比較**:
  - `states/discord-states-desktop-dark.png`, `states/discord-states-desktop-light.png`（全 9 状態で高さ `140px` 厳密固定・左本人情報不動）
  - `states/discord-states-mobile-dark.png`, `states/discord-states-mobile-light.png`（全 9 状態で高さ `168px` 厳密固定・左本人情報不動）
  - 検証した 9 状態: `online` 単一 / 長文（長い未分割ファイル名含む） / 複数 activity（`+1 more` 欠損なし） / activity なし、`idle`、`dnd` active、`offline`（本番実データ）、`stale`（古い観測時刻 + `Unobserved` / `Activity not observed`）、`unavailable`（`Discord never synced` + `Unobserved` / `Activity not observed`）
- **実データ `<img>` 埋め込みモーション証跡**:
  - `motion/{identity,vitals,top-langs,activity-map}-{desktop,mobile}-light-sheet.png`
  - `motion/motion-report.json`
  - `node scripts/capture-github/profile-motion.mjs --check`: **16/16 PASS**
  - `node scripts/audit/profile-frames.mjs`: **TOTAL issues=0**

---

## 3. 独立視覚レビュー記録（2 パス盲検＋契約照合）

独立レビューア（`research` subagent, Pass A 盲検評価 → Pass B §29.17 契約照合 & v31/v32 比較）による実画像レビュー結果：

- **総合判定**: **`APPROVE`**（P0: 0 件 / P1: 0 件 / P2: 3 件・非ブロッキング）
- **Pass A（初見盲検）**:
  - 左（モバイル上）の単一本人情報＋アバター右下存在ドット＋インライン Discord バッジと、右（モバイル中下）の `ACTIVITY`＋補助統計 3 項目が「一人のプロフィール」として明確に読め、サービス分割・囲みカード感が完全に払拭されている。
  - Desktop `r=37px` / Mobile `r=28px` の拡大 Rank リング（`A+` / `Top 10.0%` / `all-time GitHub`）が一瞥で主計器として成立し、下段 `142,859 stars` の縦ヘアライン（`x=528`）と軸が揃っている。
  - 全 9 状態の高さ・本人座標・補助統計座標が 1px も動かず、`Online`/`Idle`/`DND`/`Offline`/`Unobserved` および `No active activity` / `Offline · no live activity` / `Activity not observed` の区別・長文トークン省略・複数 activity の `+1 more` 保持がすべて破綻なし。
  - `<img>` 埋め込みモーションシートの途中フレームで重なり・はみ出しなし。
- **Pass B（§29.17 契約照合）**: C3 単一プロフィール・非重複補助統計・9 状態固定高さ・鮮度独立性、C8/C9 Rank リング実寸拡大、Rank 算出整合性（`B+ 39.8%` → `A+ 10.0%`）、共通プリミティブ、寸法非退行（944px / 1,168px）の全項目 **PASS**。
- **P2 非ブロッキング所見（将来洗練余地として記録）**:
  1. Desktop 複数 activity 2 行目の単語境界省略（`Playing: Visual Studio Code… · +1 more`）は安全だが右端に余白が残る。
  2. Light テーマのインラインバッジ内ミニアイコン（`Idle` / `Unobserved`）のコントラストは判別可能だがやや控えめ。
  3. Mobile `identity` 最下行と `vitals` 先頭の境界余白は C1 上限（1,168 ≤ 1,172px）維持のためややタイト。

※ 本レビューの `APPROVE` は自律検証の完了条件であり、#1393 の人間視覚受入および #1432 の正式公開の代替ではない。
