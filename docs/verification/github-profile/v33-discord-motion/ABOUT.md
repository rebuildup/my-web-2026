# v33 Proof — Discord 状態重複解消・30fps 連続動画モーション検証・意味論整合（Issue #1435 / 親 #1393）

- **設計正本**: `docs/visual/github-profile-readme.md` §27・§29.17–§29.19
- **データ正本**: `docs/domain/github-profile-data.md` §3.1・§7.1
- **対象ブランチ**: `1435` → `release-0-21-0`（Release PR #1432）
- **同一実データ基準**: 本番 D1 スナップショット（2026-12-02 取得 `github_stats` / `github_activity` / `discord_presence`）を v32（`9a325efd`）と v33 の双方へ同一入力として供給。
- **承認状態**: **視覚受入（#1393）・正式公開（PR #1432 `release-0-21-0` → `main`）ともに人間の明示承認待ち**。

---

## 1. Discord 配置変更（v32 → v33）と全 9 状態の実描画比較

### 変更点（§29.19）

- **廃止**: `rebuildup` 名前横のインライン Discord プレゼンスバッジ（ピル枠）を廃止。
- **維持**: アバター右下の状態インジケーター（`Online` 緑丸 / `Idle` 琥珀三日月 / `DND` 赤バー / `Offline` 灰中抜き丸 / `Unobserved` 灰破線丸）を維持。
- **右側統合（案 B 採用）**: 右側アクティビティ領域ヘッダを `[Clyde] DISCORD · <Status>`＋右寄せ独立鮮度 `Synced <JST>`（未同期は `Never synced`）へ統合。囲みパネル・重複 handle（`samuido`）は一切再導入しない。非アクティブ時は `No active activity`（Online/Idle/DND 無活動）・`No live activity`（Offline 確認済）・`Activity not observed`（stale / unavailable）の 3 種を冗長なく区別。

### 静止画証跡（同一実データ）

- **v32（before）vs v33（after）4 バリアント完成スタック比較**:
  - Before (`stacks-before/`): [desktop-dark.png](./stacks-before/desktop-dark.png), [desktop-light.png](./stacks-before/desktop-light.png), [mobile-dark.png](./stacks-before/mobile-dark.png), [mobile-light.png](./stacks-before/mobile-light.png)
  - After (`stacks-after/`): [desktop-dark.png](./stacks-after/desktop-dark.png), [desktop-light.png](./stacks-after/desktop-light.png), [mobile-dark.png](./stacks-after/mobile-dark.png), [mobile-light.png](./stacks-after/mobile-light.png)
- **Discord 全 9 状態×4 バリアント（固定高・配置不変）**:
  - [discord-states-desktop-dark.png](./states/discord-states-desktop-dark.png) / [discord-states-desktop-light.png](./states/discord-states-desktop-light.png) — 全 9 状態で **`140px` 厳密固定**
  - [discord-states-mobile-dark.png](./states/discord-states-mobile-dark.png) / [discord-states-mobile-light.png](./states/discord-states-mobile-light.png) — 全 9 状態で **`168px` 厳密固定**

---

## 2. 出現アニメーション連続動画（30fps・等速 1×・無編集 MP4）

全 15 本の動画は Chromium CDP `Page.startScreencast` の実コンポジタフレームと壁時計タイムスタンプから `ffmpeg`（H.264 / `yuv420p` / `30fps` CFR / `+faststart`）で等速・無編集エンコードした成果物です（全メタデータ: [videos/video-report.json](./videos/video-report.json)）。

### Layer 1: 各 surface 単体（`<img>` 埋め込み、出現開始〜完了）

| Surface | Desktop (Dark) | Mobile (Dark) | Desktop (Light) |
| --- | --- | --- | --- |
| `identity` | [surface-identity-desktop-dark.mp4](./videos/surface-identity-desktop-dark.mp4) (`800×140`, 30fps, 3.47s) | [surface-identity-mobile-dark.mp4](./videos/surface-identity-mobile-dark.mp4) (`400×168`, 30fps, 3.53s) | [surface-identity-desktop-light.mp4](./videos/surface-identity-desktop-light.mp4) (`800×140`, 30fps, 3.47s) |
| `vitals` | [surface-vitals-desktop-dark.mp4](./videos/surface-vitals-desktop-dark.mp4) (`800×192`, 30fps, 3.20s) | [surface-vitals-mobile-dark.mp4](./videos/surface-vitals-mobile-dark.mp4) (`400×328`, 30fps, 3.07s) | [surface-vitals-desktop-light.mp4](./videos/surface-vitals-desktop-light.mp4) (`800×192`, 30fps, 3.20s) |
| `top-langs` | [surface-top-langs-desktop-dark.mp4](./videos/surface-top-langs-desktop-dark.mp4) (`800×156`, 30fps, 3.23s) | [surface-top-langs-mobile-dark.mp4](./videos/surface-top-langs-mobile-dark.mp4) (`400×232`, 30fps, 3.23s) | — |
| `activity-map` | [surface-activity-map-desktop-dark.mp4](./videos/surface-activity-map-desktop-dark.mp4) (`800×456`, 30fps, 3.00s) | [surface-activity-map-mobile-dark.mp4](./videos/surface-activity-map-mobile-dark.mp4) (`400×440`, 30fps, 3.00s) | — |

### Layer 2: 実 `https://github.com/rebuildup` 連続スクロール閲覧（Camo 差し替え実描画）

| シナリオ | 動画（30fps・等速・無編集 MP4） | 実測観察 |
| --- | --- | --- |
| Desktop Dark — Cold cache 通常スクロール | [readme-desktop-dark-cold-scroll.mp4](./videos/readme-desktop-dark-cold-scroll.mp4) (`1280×900`, 30fps, 12.67s) | 初期位置で `Selected work` を約 2.2s 閲覧後スクロール。eager load によりオフスクリーンで出現演出が完了済みのため、到達時は完成状態（settled）が破綻なく表示される。 |
| Desktop Dark — Warm cache 通常スクロール | [readme-desktop-dark-warm-scroll.mp4](./videos/readme-desktop-dark-warm-scroll.mp4) (`1280×900`, 30fps, 14.73s) | キャッシュ済みのため 0.1s 台でオフスクリーン読込完了。通常スクロール到達時は完成状態で静止表示。 |
| Desktop Dark — Cold cache 即スクロール | [readme-desktop-dark-immediate-scroll-cold.mp4](./videos/readme-desktop-dark-immediate-scroll-cold.mp4) (`1280×900`, 30fps, 7.23s) | `domcontentloaded` 直後にスクロールすると、読込完了と同期して各 surface の出現アニメーションが視界内で再生されることを確認。 |
| Desktop Light — Cold cache 通常スクロール | [readme-desktop-light-cold-scroll.mp4](./videos/readme-desktop-light-cold-scroll.mp4) (`1280×900`, 30fps, 17.20s) | ライトテーマの GitHub UI と 4 surface が自然に調和し、スクロール中・到達時とも破綻なし。 |
| Mobile Dark — Cold cache 通常スクロール | [readme-mobile-dark-cold-scroll.mp4](./videos/readme-mobile-dark-cold-scroll.mp4) (`390×844`, 30fps, 12.03s) | 390px 幅のモバイル実ページで Profile 帯が `1,168px` 内に整然と収まることを確認。 |

### 実再生・視認可能性の検証結論（§27.2・§29.19）

1. **GitHub 側の HTML 制約（実測済み）**: `gh api markdown` で検証した結果、GitHub GFM sanitizer は `<img loading="lazy">` を除去するため、全 README 画像は eager load される。
2. **初期ビューポート位置（実測済み）**: `Selected work` の直下にある Profile 4 surface は、Desktop `1280×900` で `top = 992–1499px`、Mobile `390×844` で `top = 1573–2093px` といずれも初期ビューポート外にある。
3. **オフスクリーン再生タイミング（実測済み）**: Chromium/Blink は eager load されたオフスクリーン SVG 画像のデコード完了時（warm `~0.1s` / cold `~0.8–2.0s`）に一度きりの CSS `@keyframes`（≤1.8s）を開始する。そのため、上部に 1–3 秒留まってから通常スクロールすると到達時には `diffVsFinalPx = 0`（完了済み）となる一方、cold load 中の即スクロール（`diffVsFinalPx: 8486 → 5160 → 325 → 0`）・縦長ビューポート・単独 `<img>` 埋め込みでは視認される。
4. **契約判断**: `<img>` 内 SVG から親スクロールを観測する標準手段はなく、`loading="lazy"` も GitHub が除去するため、**無条件ループ化（`infinite`）や過剰遅延（初期空白化）による回避は行わない**。完成状態（settled）を一次の閲覧体験、一度きりの出現演出を progressive enhancement として維持し、Layer 1（単独再生）と Layer 2（実 README スクロール）の 2 層動画で誠実に証跡化する。

---

## 3. 残存不整合 4 点の是正と非退行確認

| 項目 | 是正内容 | 検証結果 |
| --- | --- | --- |
| **Rank `all-time` vs `reviews` 1 年窓** | `vitals` の Rank 補助表記を `all-time GitHub` → **`weighted standing`**（欠損時 `inputs unmeasured`）へ統一し、データ正本 §3.1 に混合窓を明記。 | `bands.test.ts` PASS |
| **Mobile 補助統計の期間・集計範囲欠落** | `identity` モバイル下段を `repos` / `reviews` → **`owned repos`** / **`followers`** / **`reviews (1y)`** へ統一（desktop と 100% 一致）。 | `bands.test.ts` + 静的 `getBBox` 衝突 `0` |
| **Rank 算出と表示丸めの責務分離** | `calculateRank.ts`・`calculateRankLegacy` は上流と同じく未丸め厳密値（同封実データ `10.02415…` / 回帰テスト固定入力 `10.03197…`）を返し、表示層（`bands.ts`）のみが `toFixed(1)`（`Top 10.0%`）を担当。 | `calculateRank.test.ts`（7 tests）・`scripts/sync-github/stats.test.mjs`（11 tests）PASS |
| **データ正本に残存する旧 Discord 構成** | `docs/domain/github-profile-data.md` §7.1 を単一プロフィール＋右側 Discord ヘッダ＋アバター右下ドット＋補助統計 3 項目の現行契約へ更新。 | `docs:contamination:check` PASS |
| **寸法・幾何・モーション非退行** | Desktop **944px** ≤ 952px（+0px）、Mobile **1,168px** ≤ 1,172px（+0px）、静的 `getBBox` 全 52 SVG 衝突 `0`、途中フレーム 16×7 時点衝突 `0`、`scripts/capture-github/profile-motion.mjs --check` **16/16 PASS**。 | 全 PASS（[metrics-summary.json](./metrics-summary.json)） |

---

## 4. 独立視覚・映像レビュー記録（2 パス盲検＋契約照合）

独立レビューア（`research` subagent, Pass A 盲検評価 → Pass B §29.19 & `github-profile-data.md` 契約照合）による静止画＋30fps MP4 動画レビュー結果:

- **総合判定**: **`APPROVE`**（P0: 0 件 / P1: 0 件 / P2: 5 件・非ブロッキング、うち証跡数値由来表記 P2 #5 は本ファイル §3 へ即時反映済み）
- **Pass A（初見盲検）**:
  - `rebuildup` 横ピル廃止＋アバター右下ドット維持＋右側 `[Clyde] DISCORD · <Status>` 統合により、左列の静謐さと右側 1 対 1 対応が向上。全 9 状態×4 バリアントで高さ・本人位置が不動、非アクティブ 3 種も冗長なし。
  - Mobile 補助統計（`134 owned repos` / `20 followers` / `148 reviews (1y)`）は 1 行で衝突なく期間・範囲が明快。`GITHUB RANK`（`A+` / `Top 10.0%` / `weighted standing`）も誠実で明瞭。
  - 30fps MP4 動画で、単体 surface 出現の滑らかな階層進行、実 `github.com/rebuildup` 通常スクロールでの自然な settled 閲覧体験、および即スクロール時の live 伸長を確認。
- **Pass B（§29.19 契約照合）**: Discord 右側統合・全 9 状態固定高（`140px`/`168px`）・残存不整合 4 点の是正・30fps 等速無編集 MP4 15 本（Layer 1 + Layer 2）の全項目 **PASS**。
- **残存 P2 非ブロッキング所見（将来洗練余地として記録）**: モバイル `DISCORD ·` 間オフセット微調整、desktop `Unobserved`＋2 桁日付の境界テスト追加、モバイル 2 行アクティビティ下端余白 1–2px 調整、`top-langs` 出現途中の個別セグメント伸長表現。

※ 本レビューの `APPROVE` は自律検証の完了条件であり、#1393 の人間視覚受入および #1432 の正式公開の代替ではない。
