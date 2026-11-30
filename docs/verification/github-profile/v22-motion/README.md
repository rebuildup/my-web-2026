# v22 — GitHub profile SVG entrance motion evidence (2026-11-29, #1359)

Issue #1359 / visual doc `docs/visual/github-profile-readme.md` §27
の entrance-motion 契約に対する実測 evidence。対象は 4 つの
standalone surface（`identity` / `vitals` / `top-langs` /
`activity-map`）× 2 theme（dark / light）× 2 layout（desktop
800px / mobile 400px）= 16 variant。

本 evidence は **最終候補（`animation-fill-mode: both` longhand +
v23 視覚改善を含む `release-0-19-0` head）から再生成** したもの。
旧版は top-level document 撮影で `<img>` 埋め込みの実態を反映
していなかったため、README / Camo と同じ `<img>` 埋め込み状態で
撮り直した（2026-11-29 改訂）。

**2026-11-30 改訂（#1393 / §29 proposal H）**: 全 surface の構図が
proposal H（identity = avatar seal + Discord accent-bar module、
vitals = `heroNum` ヒーロー数値 + `drawarc` ランク弧、top-langs =
3 scope small-multiples、activity-map = mobile 単行 repo rows）へ
再構成されたため、本 directory の SVG / contact sheet /
capture-report を **`release-0-20-0` head の実 renderer から再生成**
した。モーション契約（§27）と観測結果の構造は不変 — 全 16
variant で progressed=3..5・settleVsReplay=0・docReduce=0 を再確認。

## Files

- `svg/<surface>-<theme>-<layout>.svg` — motion 適用後の実
  render（`composeBand1Model` / `composeBand2Model` + 各 renderer、
  `bands.test.ts` と同一 fixture データ）。
- `capture-report.json` — 全 variant の画素 diff 計測値
  （machine verdict）。
- `<surface>-<theme>-<layout>-sheet.png` — 7 枚タイルの contact
  sheet。左から `60ms / 260ms / 560ms / 960ms / 1460ms` の
  entrance 途中フレーム + `settled`（2.2s）+ `img+reduce` +
  `doc+reduce` の reduced-motion probe。

## 撮影方法

再現 harness は repo に永続化済み:

- `scripts/github-profile-motion-entry.ts` — fixture + render driver
  （`bands.test.ts` の `FULL_STATS` / `BASE_MODEL` /
  `ACTIVITY_SNAPSHOT` / `NOW` を複製）。
- `scripts/capture-github-profile-motion.mjs` — `vite build --ssr`
  で entry を bundle → 16 SVG を render → Playwright Chromium で
  撮影 → sharp で contact sheet 合成 → markup 契約 assert
  （`animation-fill-mode:both` longhand 存在、`backwards forwards`
  shorthand 非存在、reduce `@media` 存在、
  `selfContainedStylesheetOptOut` 合格）。

実行: `node scripts/capture-github-profile-motion.mjs`
（`--check` で書き込みなし検証のみ）。

### Embed 状態（README / Camo と同一）

各 SVG を `<img src="data:image/svg+xml…">` として HTML page に
埋め込み、`img.decode()` 完了を t0 として 60 / 260 / 560 / 960 /
1460 / 2200(settle) / 3600(replay check) ms に screenshot。
frame 間の画素 diff（RGB byte 単位、閾値 64）で「演出が進行した
か」「一度で収束したか」を機械判定する。

旧版が top-level document を採用した理由（Blink SVG-as-image
parser が `animation:` shorthand の 2 fill-mode keyword 宣言を
drop する）は `animation-fill-mode` longhand 分離で解消済みで、
`<img>` 埋め込みでも keyframes が実際に再生されることを本
harness の画素 diff で確認した。

## 観測結果（2026-11-29 再生成、全 16 variant PASS）

- **entrance が実際に再生される**: 全 variant で early frame 間に
  3〜5 回の有意な画素差（`progressed=3..5`、閾値超過）。
  `<img>` 埋め込み状態で mid-entrance frame が確実に変化する。
- **一度だけ再生**: `settle`(2200ms) vs `replay`(3600ms) の画素差は
  全 variant で **0** — 完了後に再発火・継続変化なし。
- **完成状態**: settle frame は entrance keyframes の `to` 状態に
  収束し、base presentation attribute を隠さない設計（§27.4）と
  整合。`animation-fill-mode:both` longhand が全 role に存在し、
  `backwards forwards` shorthand は 0 件。
- **markup 契約**: 16/16 SVG が `@media (prefers-reduced-motion:
  reduce)` opt-out を含み、`selfContainedStylesheetOptOut` が
  全件受理（enclosing 条件の AND セマンティクス込み、#1378/#1383）。

## reduced-motion: 宣言と実効性の区別

ブラウザ engine の制約を 2 つの probe で分離して記録する:

| probe | 結果 | 解釈 |
|---|---|---|
| `<img>` 埋め込み + `reducedMotion:'reduce'`（`img+reduce` tile） | 全 variant で animation が進行（settle との差 119〜10256 px） | **Chromium は embedder の reduced-motion preference を SVG image document に伝播しない**。GitHub README の `<img>` + Camo 経路では OS/browser の reduce 設定が SVG 内 `@media` に届かず、entrance は再生される。engine 依存の既知制約であり、markup 契約（§27.4）は仕様どおり埋め込み済み |
| SVG を top-level document（`file://`）+ `reducedMotion` を reduce / no-preference で切替 | reduce context で computed `animation-name` を持つ要素 **0 件**、no-preference context では **>0 件**（全 variant） | 同じ SVG でも document 文脈では `@media` が正しく評価され、kill rule が全 animation を解除する。computed style ベースの判定なので animation の長短・撮影タイミングに依存しない。**宣言自体は有効**であり、効かないのは `<img>` 埋め込み時の preference 伝播のみ |

結論: 宣言の存在（markup 契約 PASS）と `<img>` 埋め込みでの実効性
（Chromium 非伝播）は別物として記録する。SVG-as-image で
`prefers-reduced-motion` が評価されないのは SVG 仕様上の既知
挙動であり、宣言を削除したり inline style へ逃がしたりはしない。

## 途中状態の幾何監査（#1393 §29.5 受入条件）

静止状態の getBBox 監査は最終形状しか見えず、CSS transform /
opacity で移動する途中フレームの canvas 脱出・テキスト衝突を
検出できない。`scripts/audit-github-profile-motion-frames.mjs`
（`pnpm run audit:github-profile-motion-frames`）は各 variant の
committed SVG を top-level document として開き、全 CSS animation
を最長 duration の 0 / 15 / 30 / 50 / 70 / 85 / 100% に一時停止
させ、`getBoundingClientRect()`（transform 込み）で text の
canvas overflow と可視要素間 overlap（opacity > 0.4 のみ計測）
を検査する。

2026-11-30 実施: **16/16 variant × 7 時点で issues=0**
（overflow・overlap ともになし）。

## 再現

```bash
node scripts/capture-github-profile-motion.mjs          # フル撮影 + evidence 更新
node scripts/capture-github-profile-motion.mjs --check  # assert のみ（書き込みなし）
pnpm run audit:github-profile-motion-frames             # 途中状態の幾何監査
```

依存: repo の `vite` / `@playwright/test` / `sharp`（いずれも
devDependency）。ネットワーク・secrets・deploy 不要。
