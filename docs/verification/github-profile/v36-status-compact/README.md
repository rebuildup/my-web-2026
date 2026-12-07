# v36 Status 右側ブロックのコンパクト化 — 修正前後証跡（#1446）

v0.21.0 最終視覚受入に向け、identity バンド右側（Discord activity +
補助統計 3 項目）の占有面積を縮小し、左側の本人情報との視覚的バランスを
改善した微調整の証跡。設計判断の正本は
[`docs/visual/github-profile-readme.md` §29.22](../../../visual/github-profile-readme.md)。

## 条件

- 同一実データ: 本番 D1 snapshot（`.tmp/realdata/{stats,activity,presence}.json`）、
  presence = **Offline**（`No live activity` 単一行スロット）。
- 同一描画経路: `composeBand1Model` → `renderBand1Svg`（`bands.ts`）。
- Before = `release-0-21-0` 候補 `2ed45847` の製品コード、
  After = 本ブランチの `identityBody` desktop 右カラム微調整。
- 実 README 証跡: `https://github.com/rebuildup` を headless Chromium で開き、
  4 profile surface の `<img>` 応答を候補 SVG で差し替えて撮影
  （`.tmp/v36-compact-proof/crop-status.mjs`、deviceScaleFactor=2）。

## 結果サマリ

| 指標 | Before | After | 差分 |
| --- | --- | --- | --- |
| identity SVG 高さ（desktop） | 140px | **132px** | −8px |
| identity SVG 高さ（mobile） | 168px | 168px | 0（契約どおり不変） |
| 右カラム・インク下端（近似） | ~119 | **~111** | −8px（左 ~105 に接近） |
| 補助統計 num/unit baseline | 101 / 116 | **94 / 108** | −7 / −8px |
| activity 2 行 baseline | 51 / 68 | **49 / 66** | −2px |
| 文字サイズ・タイポラダー | T0–T6 | 同一 | 変更なし |
| 他 3 surface の SVG | — | **byte-identical** | 変更なし |

モバイルの status / stack 画像は before/after でバイト一致
（非退行の直接証拠）。

## ファイル

### `status/` — Status（identity）部分クローズアップ

実 `github.com/rebuildup` 上の `/identity` `<img>` を上下 24px の
文脈付きでクリップした同条件比較（4 バリアント × before/after）。

- `status-desktop-dark-{before,after}.png`
- `status-desktop-light-{before,after}.png`
- `status-mobile-dark-{before,after}.png`（before/after 同一）
- `status-mobile-light-{before,after}.png`（before/after 同一）

### `stacks/` — プロフィール全体（4 surface union クリップ）

identity + vitals + top-languages + activity-map の union bounding box
を実 README 上で撮影した全体比較。

- `profile-stack-desktop-{dark,light}-{before,after}.png`
- `profile-stack-mobile-{dark,light}-{before,after}.png`

### `metrics.json`

viewBox 寸法・baseline 座標・描画後 `<img>` ボックスの機械可読メトリクス。

## 契約検証

- `pnpm vitest run src/http/github-profile/ src/http/github-readme-stats/`:
  **15 files / 184 tests PASS**（全 9 Discord 状態の固定高不変テストを含む）
- `node scripts/capture-github/profile-motion.mjs --check`: **16/16 PASS**
  （§29.20 局所アンビエントモーション非退行）
- 変更は `src/http/github-profile/data/bands.ts` `identityBody` の desktop
  分岐の y 座標のみ。共有プリミティブ（`metricCell` / `discordHeader` /
  `hairline`）・モバイル分岐・他バンドは無変更。
- lint / format / typecheck / architecture / contamination: PR の
  `validate` ゲートで確認。

## 注意

- ページ全体の scroll-stitched 静止画（`.tmp/v36-compact-proof/out-*`）は
  GitHub 側の served HTML 高さがセッション間で変動するため、証跡としては
  要素クリップ（本ディレクトリ）を正とする。全ページ版は比較参考として
  `.tmp` に残すのみでコミットしない。
- 本証跡は ticket PR の統合と最終候補の再 freeze・リリースゲート再確立の
  ためのものであり、#1393 の人間による最終視覚受入そのものではない。
