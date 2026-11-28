# v21 — /identity GitHub 主役 + Discord 補助モジュール evidence (2026-11-29, #1349)

Before = v0.18.0 production `/identity`（#1314 の 2 アイデンティティ
分割、実データ snapshot: Online・activity 未観測、800×224 /
400×332）。After = branch `1349` の aux-module 構成を**同一の実
データ**（同じ avatar data URI・同じ `observedAt` → 同じ
`last synced` 表示）でレンダリング。状態網羅用の
`identity-state-*` は fixture の合成 presence 状態（実データの
availability 行列を補完するためのもの）。

## Files

- `identity-{before,after}-{dark,light}-{desktop,mobile}.png` —
  8 captures（実データ・Online・activity `—`、2 構成 × 2 theme
  × 2 layout）。before は production endpoint の実 SVG をそのまま
  撮影。
- `identity-state-{playing,offline,unknown,idleLong}-light-{desktop,mobile}.png` —
  8 captures（light のみ。theme は色のみを変え幾何は同一のため
  state 行列は light で代表）。`playing` = activity detail あり、
  `idleLong` = 長文 detail の wrap/省略、`offline` = stale
  presence（hollow ring + `Offline`）、`unknown` = 未観測
  （`Status unknown` + `—`）。

## Composition delta

- **Desktop**: GitHub masthead（avatar + hero `rebuildup` +
  tagline + `last synced`）が左の主役。Discord は cols 7–11 の
  quiet panel（`T.panel` 地 + `T.line` 枠、masthead band に対し
  垂直中央）内の補助モジュール — Clyde glyph + `samuido`
  （`strong` tier、hero ではない）+ status dot/word + 固定
  activity 2 行 + 右寄せ `last synced`。service head
  （`GITHUB`/`DISCORD` tracked label）は廃止。
- **Mobile**: 同一 anatomy を margin 軸の open rows へ再グリッド
  （panel は高さ budget を超えるため不採用）。masthead → GitHub
  stamp → Discord module（name/status + 1 行 activity + stamp）
  の縦構成で、独立プロフィールの単純縦積みではない。
- **情報階層**: hero name は `rebuildup` のみ。`samuido` は
  `strong`（desktop 14px / mobile 15px）で、Clyde glyph・
  bounded geometry・補助 stamp が module 性を担う。
- **アクティビティ領域**: desktop は 2 行・mobile は 1 行を固定
  予約。未観測は `—`、長文は word-wrap + 省略記号。detail の
  有無・長さで viewBox 高さは不変（test pin 済み）。
- **鮮度**: GitHub stamp は avatar 下の左軸、Discord stamp は
  module 内右端 — 列ごとに独立しており、stale Discord が fresh
  GitHub を装えない契約は維持。
- **アバター**: Discord status dot は avatar に戻さない
  （presence は module の status row が唯一の責務）。

## 却下した構図案

- **Full-width footer strip**（masthead 下に Discord module を
  全幅 panel で横断）: desktop 228px・mobile 212px 超で高さ
  budget を破り、masthead 直下に第 3 band が積層する構造的
  問題があったため不採用。
- **Service head 併存案**: #1314 の peer-split が生んだ平坦な
  情報階層の原因であり、#1349 の要求（同格大見出しの再検討）
  に反するため廃止。

## Heights (SVG viewBox)

| layout | before (v0.18.0) | after (#1349) | 目標 |
|---|---|---|---|
| desktop | 800×224 | **800×152** | ≤168 |
| mobile | 400×332 | **400×188** | ≤200 |

v0.17.0（分割前）の 168/156 と比較しても desktop は改善、
mobile は +32px（Discord module の name/status/activity/stamp
4 要素を確保する対価。service head 2 段・hero `samuido`・
縦積み block 余白を削減した結果）。

## Verification

- `bands.test.ts` — 17 tests pass。新規 pin: service head 非存在
  ・`rebuildup` のみ hero（`font-size="30"`）・`samuido` は
  strong（`font-size="14"`）・各側の独立 `last synced`・
  activity 予約域の viewBox 不変（desktop/mobile 両 canvas）。
- 実データ: production SVG から抽出した avatar data URI と
  `observedAt`（github `2026-11-28T19:08Z` → `Nov 29 · 04:08
  JST`、presence `2026-11-28T22:14Z` → `Nov 29 · 07:14 JST`）
  で after をレンダリングし、stamp 文字列が before と一致する
  ことを確認。
- 幾何検証: 全 state で desktop 152 / mobile 188 に固定。
  desktop panel は x=472 w=304（cols 7–11 rail）、内側 pad 14、
  stamp は panel 右端に揃う。mobile は margin 軸 open rows。
- `pnpm exec tsc --noEmit` clean。
