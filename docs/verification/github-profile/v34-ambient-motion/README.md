# v34 Proof — GitHub README 通常閲覧で視認可能な局所アンビエント計器モーション（Issue #1439 / 親 #1393）

- **設計正本**: `docs/visual/github-profile-readme.md` §27・§29.19–§29.20
- **データ正本**: `docs/domain/github-profile-data.md`
- **対象ブランチ**: `1439` → `release-0-21-0`（Release PR #1432）
- **同一実データ基準**: 本番 D1 スナップショット（2026-12-02 取得 `github_stats` / `github_activity` / `discord_presence`）を 3 方式（案 A / 案 B / 案 C）および全バリアントへ同一供給。
- **承認状態**: **視覚受入（#1393）・正式公開（PR #1432 `release-0-21-0` → `main`）ともに人間の明示承認待ち**。

---

## 1. 3 方式比較（実 `https://github.com/rebuildup` 通常スクロール・30fps 等速無編集 MP4）

同一の本番 D1 スナップショットを用い、実際の `https://github.com/rebuildup` を通常閲覧（ページ上部 `Selected work` を約 1.8s 閲覧したのち通常速度で Profile 帯へスクロールし、約 6.5s 静止閲覧）した際の挙動を 30fps・等速 1×・無編集 MP4 で比較した（定量計測: [comparison/comparison-report.json](./comparison/comparison-report.json)）。

| 方式 | 30fps 等速無編集比較動画 | スクロール到達後の変化画素（6.5s 累積 / 瞬間最大） | 可読性・データ誠実性・演出品質の評価 | 採否 |
| --- | --- | --- | --- | --- |
| **案 A: 現行（1 回限り出現のみ）** | [option-a-oneshot-readme-scroll.mp4](./comparison/option-a-oneshot-readme-scroll.mp4) (`1280×900`, 30fps, 6.13s ※) | **`0 px` (`0.000%`)** / 瞬間最大 `0 px` | 静止品質は良好だが、GitHub の `loading="lazy"` 除去によりオフスクリーンで出現が完了するため、通常スクロール到達時は完全に静止し動きが一切視認できない。 | **不採用** |
| **案 B: 完成状態維持＋局所アンビエント計器モーション（v34 採用）** | [option-b-ambient-readme-scroll.mp4](./comparison/option-b-ambient-readme-scroll.mp4) (`1280×900`, 30fps, 12.93s) | **`10,066 px` (`1.493%`)** / 瞬間最大 `vitals 757px (0.49%)`・`top-langs 870px (0.70%)`・`activity-map 612px (0.22%)`（`identity` は実データ `Offline` のため **`0 px`** で誠実に静止） | **最良**: 全テキスト・数値・ラベル・バー長・Rank 紫弧は常時 100% 静止・実測値固定。到達弧上の光沢滑走（`gp-arcgleam`）、塗潰し領域内厳密クリップの光沢スイープ（`gp-sheen`）、活動中炎の穏やかな呼吸（`gp-breath`）、72h ピーク点のレーダー波紋（`gp-halo`）が通常スクロール閲覧でも自然に視認できる。 | **採用** |
| **案 C: ゲージのみ周期再描画** | [option-c-gauge-resweep-readme-scroll.mp4](./comparison/option-c-gauge-resweep-readme-scroll.mp4) (`1280×900`, 30fps, 9.73s) | **`36,054 px` (`5.346%`)** / 瞬間最大 `top-langs 15,592px (12.5%)`・`activity-map 13,211px`・`vitals 3,133px` | **不可**: 周期的に全言語バー・repo バー・Streak/Contributions メーター・Rank 弧が 0% へ空になり（00:08–00:09 で明確に発生）、実測値を一時的に偽るうえ読書中の視線を大きく奪う。 | **不採用** |

※ 案 A の収録尺が `6.13s` で終了しているのは、Chromium CDP `Page.startScreencast` が画素変化ゼロの静止区間では新規フレームを発行しない仕様による直接的な帰結であり、スクロール停止後 6.5s 間の画素変化が完全に `0 px`（完全静止）であったこと自体の証跡である。また、Mobile 動画（`readme-mobile-dark-cold-scroll.mp4`）は中盤停止（`00:06–00:10`: `vitals`/`top-langs`）と終盤停止（`00:12–00:16`: `activity-map`/Stack）の 2 段階スクロールで全帯を収録しており、`proof-summary.json` の `motionMetrics` は終盤停止窓の参考集計値である。

---

## 2. 採用方式（案 B）の実 `https://github.com/rebuildup` 通常スクロール閲覧証跡（30fps 等速無編集 MP4）

全動画は実際の `https://github.com/rebuildup` HTML/CSS/テーマ・ブレイクポイント上で Camo 経由 SVG 応答を現行 v34 レンダラーへ差し替え、Chromium CDP `Page.startScreencast` から `ffmpeg`（H.264 / `yuv420p` / `30fps` CFR / `+faststart`）で等速・無編集エンコードした（全メタデータ: [proof-summary.json](./proof-summary.json)）。

| シナリオ | 動画（30fps・等速・無編集 MP4） | スクロール到達後の実測変化画素（4 surface 合計） | 実測観察 |
| --- | --- | --- | --- |
| Desktop Dark — Cold cache 通常スクロール（実 D1 Offline） | [readme-desktop-dark-cold-scroll.mp4](./readme/readme-desktop-dark-cold-scroll.mp4) (`1280×900`, 30fps, 12.93s) | `10,265 px` (`1.522%`) | 初期位置 `Selected work` を 1.8s 閲覧後に通常スクロール。到達後も Rank 弧光沢・Streak/Contrib/`ALL REPOS`/`FlashBeat` 内部光沢・72h ピーク波紋が明確に視認でき、Offline の `identity` は `0 px` で誠実に静止。 |
| Desktop Dark — Warm cache 通常スクロール（実 D1 Offline） | [readme-desktop-dark-warm-scroll.mp4](./readme/readme-desktop-dark-warm-scroll.mp4) (`1280×900`, 30fps, 12.93s) | `11,211 px` (`1.662%`) | キャッシュ再読込でも cold と同等の安定した局所アンビエント動作を維持。テキスト・数値の欠損・ブレなし。 |
| Desktop Dark — Discord Online ライブ状態通常スクロール | [readme-desktop-dark-online-live-scroll.mp4](./readme/readme-desktop-dark-online-live-scroll.mp4) (`1280×900`, 30fps, 12.93s) | `10,584 px` (`1.569%`, うち `identity 517 px / 0.462%`) | ライブ状態（`Online`＋アクティブ作業中）ではアバター右下緑ドット周囲の同心ハロー（`gp-halo`）と波形アイコン呼吸（`gp-breath`）が静かに稼働し、`Offline` 状態との意味的差異が一目で伝わる。 |
| Desktop Light — Cold cache 通常スクロール | [readme-desktop-light-cold-scroll.mp4](./readme/readme-desktop-light-cold-scroll.mp4) (`1280×900`, 30fps, 12.97s) | `10,713 px` (`1.589%`) | ライトテーマ GitHub UI 上でも白光沢・弧光沢のコントラストと可読性が破綻せず調和。 |
| Mobile Dark — Cold cache 通常スクロール | [readme-mobile-dark-cold-scroll.mp4](./readme/readme-mobile-dark-cold-scroll.mp4) (`390×844`, 30fps, 16.80s) | `1,674 px` (`1.049%`) | 390px 幅のモバイル実ページで Profile 帯が `1,168px` 内に収まり、各 surface 閲覧中に局所アンビエント表現が自然に機能。 |

---

## 3. 各 surface 単体連続動画（出現 → 完成後アンビエント連続性・30fps 等速無編集 MP4）

| Surface | 動画（30fps・等速・無編集 MP4） | 確認ポイント |
| --- | --- | --- |
| `identity`（Online ライブ状態） | [surface-identity-online-desktop-dark.mp4](./surfaces/surface-identity-online-desktop-dark.mp4) (`800×140`, 30fps, 7.00s) | 1 回限り出現完了（≤1.0s）の後、`delay=1.6s` からアバター右下緑ドット同心ハローと波形呼吸へ切れ目なく移行。待機中の先行漏れゼロ。 |
| `vitals` | [surface-vitals-desktop-dark.mp4](./surfaces/surface-vitals-desktop-dark.mp4) (`800×192`, 30fps, 7.03s) | バー伸長・Rank 弧描画の 1 回限り出現後、炎呼吸・塗潰しバー内部厳密クリップ光沢・Rank 到達弧上光沢が静かに循環。 |
| `top-langs` | [surface-top-langs-desktop-dark.mp4](./surfaces/surface-top-langs-desktop-dark.mp4) (`800×156`, 30fps, 8.73s) | 3 scope 出現完了後、主表示 `ALL REPOS` のみ穏やかな光沢が通過（2 周期収録）。従属 `OWNED` / `PARTICIPATED` は完全静止。 |
| `activity-map` | [surface-activity-map-desktop-dark.mp4](./surfaces/surface-activity-map-desktop-dark.mp4) (`800×456`, 30fps, 7.03s) | `00:00` での先行漏れゼロ。出現完了後、最上位実名 repo（`FlashBeat`）バー内部光沢と 72h ピーク点（`peak 28`）オレンジハローのみ稼働。 |

---

## 4. 静止状態・寸法・品質・アクセシビリティ非退行

- **完成スタック静止画（同一本番実データ、全 4 バリアント）**:
  - [desktop-dark.png](./stacks/desktop-dark.png) / [desktop-light.png](./stacks/desktop-light.png)
  - [mobile-dark.png](./stacks/mobile-dark.png) / [mobile-light.png](./stacks/mobile-light.png)
- **寸法非退行（v33 比 +0px）**:
  - Desktop: `identity 140` + `vitals 192` + `top-langs 156` + `activity-map 456`（実データ 7 行、契約ベンチマーク合計 **944px ≤ 952px**）
  - Mobile: `identity 168` + `vitals 328` + `top-langs 232` + `activity-map 440`（合計 **1,168px ≤ 1,172px**）
- **幾何・XML・クリップ厳密性**:
  - 全 16 実データ SVG の静的 `getBBox` 衝突 **`0`**（`proof-summary.json#bboxIssues: []`）。
  - `node scripts/audit-github-profile-motion-frames.mjs` 16 バリアント × 7 時点 途中フレーム幾何衝突 **`TOTAL issues=0`**。
  - 全 `gp-sheen` を未変換の外側 `<g clip-path="url(#...)">` で包む構造と `0%{opacity:0}` 待機契約、および XML 属性非重複を `bands.test.ts` の回帰テストで固定。
- **Reduced Motion & テストゲート**:
  - `node scripts/capture-github-profile-motion.mjs --check`: **16/16 PASS**（全 16 バリアントで `docReduce = 0` — `prefers-reduced-motion: reduce` で全出現・全アンビエント class が完全停止、`docNormal = 22..49`）。
  - `node scripts/check-reduced-motion.mjs`: **OK**。
  - `pnpm vitest run src/vendor/github-readme-stats-fast/ src/http/github-profile/ src/http/github-readme-stats/`: **14 files / 180 tests PASS**。
  - `node --test scripts/sync-github-stats.test.mjs`: **11/11 PASS**。
  - `typecheck` / `architecture:check` / `version:check` / `docs:contamination:check` / `format:check` / `lint:check`: **全 PASS**。

---

## 5. 独立視覚・映像レビュー記録（2 パス盲検＋契約照合）

独立レビューア（`research` subagent, Pass A 盲検評価 → Pass B §27・§29.20 契約照合）による全 12 本 30fps MP4 動画＋4 枚静止画スタックのレビュー結果:

- **総合判定**: **`APPROVE`**（P0: 0 件 / P1: 0 件 / P2: 4 件・非ブロッキング、うち §29.20 数値表記同期・`motion.ts` 冒頭 JSDoc 同期・案 A 収録尺および Mobile 集計窓の補足注記を即時反映済み）
- **Pass A（ブラインド初見評価）**:
  - **実 README 通常スクロール体験**: 案 A は到達時に完全静止で動きを知覚不可、案 C は `00:04`/`00:08–00:09` に全ゲージ・Rank 弧が 0% 付近へリセットされデータ誠実性と読解を阻害。対して案 B は全 5 シナリオ（cold/warm/online-live/light/mobile）で Rank 弧光沢・塗潰しバー内部光沢・炎呼吸・72h ピークハロー・Discord Online ライブハローが控えめかつ確実に視認でき、全テキスト・数値・バー長は常時 100% 不動・鮮明。
  - **視覚欠陥**: クリップ漏れ・バー外はみ出しゼロ、単体動画 `00:00` 先行漏れゼロ、SVG 破損・ズーム飛び・白飛び・モバイル崩れゼロ。
- **Pass B（§27・§29.20 契約照合）**: 同一本番 D1 比較、状態連動誠実性（Offline `identity = 0px` vs Online live `517px`、`ALL REPOS` のみ光沢、最上位実名 repo + 72h ピークのみ稼働）、XML 妥当性・外側 `<g clip-path>` 厳密クリップ、v33 寸法・Discord 統合・Rank 整合性非退行、`prefers-reduced-motion: reduce` 全 11 class 停止のすべて **PASS**。

※ 本レビューの `APPROVE` は自律検証の完了条件であり、#1393 の人間視覚受入および #1432 の正式公開の代替ではない。

---

## 6. 着手時 Skill 確認とセッション継続の再検証（2026-12-02）

### 6.1 最新正式公開版の確認と適用判断

- `gh release list --repo rebuildup/aude-skills`: 最新は **v0.15.0**（2026-12-01）。`skills-lock.json` は `debug-execution` を v0.15.0、`resource-efficiency` / `skill-selection` を v0.14.2 で固定済み。v0.15.0 差分の `github-delivery` / `quality-gate` / `sandbox-runtime` は AGENTS.md §10 の意図的 fork であり、blanket sync は禁止のため適用しない。モーション契約に関わる未適用の正式更新は存在しない。
- `gh release list --repo rebuildup/design-skills`: 最新は **v0.7.1**（2026-11-27）。`motion-audit` / `motion-implement` / `motion-review` / `visual-review` / `reduced-motion-design` / `design-review-routing` / `design-discipline` は v0.7.1 固定。`motion-system` の lock 上の v0.3.0 は、上流 v0.3.0 と v0.7.1 の `SKILL.md` がバイト同一で、ローカル版が `interaction-state` 相互参照のみを削除した AGENTS.md §10 の fork であることを確認し、据置とする。

### 6.2 独立再実行（コマンドと実測結果）

| 検証 | 実行結果 |
|---|---|
| `pnpm vitest run src/vendor/github-readme-stats-fast/ src/http/github-profile/ src/http/github-readme-stats/` | **14 files / 180 tests PASS** |
| `node scripts/capture-github-profile-motion.mjs --check` | **16 variants, 0 failures**（全バリアント `docReduce=0`） |
| `node scripts/check-reduced-motion.mjs` | **OK**（`ENTRANCE_STYLE` の render-time / self-contained opt-out 両方を確認） |
| `ffprobe`（比較 3 本＋実 README スクロール 5 本） | 全て H.264 / `r_frame_rate = avg_frame_rate = 30/1`、1280×900（mobile 390×844）の CFR を確認 |

### 6.3 動画フレームの直接目視確認

`ffmpeg` で settled 窓のフレームを抽出し、Profile 帯（800×674px）を画素比較した:

- **案 B**: t=6.4s と t=7.4s の差は **1,765px / 539,200px = 0.327%**。全数値・ラベル・バー長・Rank 到達弧は同一で、`ALL REPOS` バー内部の光沢と Rank 弧上の光沢のみが移動している。
- **案 C**: t=6.4s と t=8.4s の差は **21,070px = 3.908%**。言語バー・repo バー・Rank 弧が実測値より大幅に短くリセットされており、データ誠実性を損なうことを直接確認した。
- **案 A**: t=4.5s と t=5.0s の差 25.458% はスクロール継続によるページ位置の移動であり、到達後は画素変化なし（比較レポートの `combinedChangedPx = 0` と整合）。

### 6.4 承認境界

本再検証は自律的な適合確認であり、#1393 の人間による最終視覚受入および PR #1432 の `main` マージ・タグ・正式公開の承認を意味しない。いずれも未承認のまま維持する。
