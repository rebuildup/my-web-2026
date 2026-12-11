# v35-final Proof — v34 モーション + v35 タイポグラフィ統合後の実 README 証跡（Issue #1442 / 親 #1393）

- **対象候補**: `release-0-21-0` head `2ed45847d322670e02469b4c7837a2f3a1a87826`
  （PR #1440 merge commit。#1441 v35 タイポグラフィ + #1440 v34 局所アンビエントモーション統合後）
- **データ正本**: 本番 D1 スナップショット（2026-12-02 取得 `github_stats` / `github_activity` / `discord_presence`、v34 Proof と同一 baseline）
- **レンダリング**: 候補コードの `src/http/github-profile/{bands,model,stats-source}.ts` を `rendered.ts` と同一の compose+render 経路で実データに適用（fixture 不使用）
- **ページ**: 実 `https://github.com/rebuildup`。Playwright `page.route` で camo / `rebuildup.dev` 経由の profile 4 surface 応答のみを候補 SVG へ差し替え（各 variant で 4 responses served を確認）。Stack SVG・その他の画像は本番バイトのまま
- **承認状態**: **視覚受入（#1393）・正式公開（PR #1432 `release-0-21-0` → `main`）ともに人間の明示承認待ち**

---

## 1. 実 README 通常スクロール閲覧動画（ブラウザキャプチャ → ffmpeg H.264 / yuv420p / +faststart）

| シナリオ | 動画 | 収録 |
| --- | --- | --- |
| Desktop Dark — Cold 通常スクロール | [readme-desktop-dark-scroll.mp4](./readme/readme-desktop-dark-scroll.mp4) | 1280×900、508 frames / 11.77s（~43fps） |
| Desktop Light — Cold 通常スクロール | [readme-desktop-light-scroll.mp4](./readme/readme-desktop-light-scroll.mp4) | 1280×900、573 frames / 14.68s（~39fps） |
| Mobile Dark — Cold 通常スクロール | [readme-mobile-dark-scroll.mp4](./readme/readme-mobile-dark-scroll.mp4) | 390×844、394 frames / 13.79s（~28fps） |
| Mobile Light — Cold 通常スクロール | [readme-mobile-light-scroll.mp4](./readme/readme-mobile-light-scroll.mp4) | 390×844、395 frames / 13.86s（~28fps） |

シナリオは v34 と同一: 初期位置 `Selected work` を約 1.8s 閲覧後、通常速度で Profile 帯へスクロールし約 6.5s 静止閲覧。Chromium CDP `Page.startScreencast` の実フレームを等速エンコード（各 `video-*-meta.json` に source frames / fps / ffprobe を記録）。

- Desktop Dark のスクロール停止後区間（t=9s vs t=11s）で変化画素 **1,468 px**（~0.13%）— v34 の局所アンビエント計器（`gp-halo` / `gp-breath` / `gp-sheen` / `gp-arcgleam`）が v35 タイポグラフィ上でも契約どおり稼働し、テキスト・数値・バーは静止を維持。
- presence snapshot は `offline`（v34 cold-scroll と同じ正直な状態）。`identity` の Online ハローは本証跡の対象外。

## 2. 最終静止画（実 README 全ページ scroll-stitch、deviceScaleFactor=2）

| バリアント | 静止画 |
| --- | --- |
| Desktop Dark | [readme-desktop-dark.png](./stacks/readme-desktop-dark.png) |
| Desktop Light | [readme-desktop-light.png](./stacks/readme-desktop-light.png) |
| Mobile Dark | [readme-mobile-dark.png](./stacks/readme-mobile-dark.png) |
| Mobile Light | [readme-mobile-light.png](./stacks/readme-mobile-light.png) |

各 variant で profile 4 surface の `<img>` が候補 SVG の intrinsic size（desktop 800px / mobile 400px 幅）を報告することを機械確認済み（`stills-report.json`）。タイル撮影は実スクロールに追従するため lazy 画像の entrance が実読者と同じ経路で完了する。

## 3. v35 タイポグラフィの視認ポイント

- `heroNum`（旧 50/30px 直書き）廃止 → T0〜T6 共通ラダー。本人名 T6（32/29px・800）が主役、計測数値 T5（28/26px・700・tabular）が計器として従属。
- Desktop / Mobile で同一段を別ラダーへ再解決（`msize` パッチ廃止）。全 `ls:` 追跡上書きと `heroNumWidth` 専用幅テーブルを撤去。
- v34 の寸法契約は不変: Desktop `140+192+156+456=944px`、Mobile `168+328+232+440=1,168px`（本証跡の SVG intrinsic size と一致）。

## 4. 再現方法（概略）

1. `scripts/github-profile-motion-entry.ts` を vite `--ssr` bundle → 実データ版 entry（`.tmp`、`rendered.ts` と同一 compose 経路）で 16 SVG を生成。
2. Playwright で `https://github.com/rebuildup` を開き、`page.route` が camo hex 内 URL を decode して `github-profile/{surface}?theme=&layout=` に一致する要求へ候補 SVG を fulfill。
3. stills: 実スクロールで viewport tile を撮影し sharp で縦連結。video: CDP `Page.startScreencast` → ffmpeg H.264。
