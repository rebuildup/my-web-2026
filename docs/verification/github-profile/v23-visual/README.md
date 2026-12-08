# v23-visual — #1314 残 surface の視覚改善（before / after 記録）

GitHub profile SVG の残 surface（`/vitals`・`/top-langs`・
`/activity-map`、および互換合成 `/profile`）に対する視覚改善
（Issue #1314）の before/after 証跡。設計判断の記録は
`docs/visual/github-profile-readme.md` §28、データ契約は
`docs/domain/github-profile-data.md` を参照。

## 撮影方法

- fixture: `src/http/github-profile/data/bands.test.ts` の
  `BASE_MODEL` / `FULL_STATS` / `ACTIVITY_SNAPSHOT` と同一データ
  （private repo 1 件・feed 7 event を含む）。render harness は
  worktree ローカルの `.tmp/v23/`（gitignore 済み、repo には
  含めない）。
- 各 surface を `renderVitalsSvg` / `renderTopLangsSvg` /
  `renderActivityMapSvg` / `composeBand1Model` +
  `composeBand2Model` + `renderProfileSvg` で 2 theme
  （dark / light）× 2 layout（desktop 800 / mobile 400）に render。
- `svg/before/` は変更前コードで生成、`svg/after/` は変更後コードで
  生成。`png/` は同名 SVG を Playwright（Chromium）で file://
  開き、entrance motion 完了後（1.6s 待機）の静止状態を
  `svg` element 単位で screenshot したもの。
- `?grid=1` 版・motion 有効版は `?motion=1` render path を通るが、
  本証跡の SVG は motion 有効（entrance）版を含む。motion の
  before/after シーケンスは §27 の v22-motion 証跡が既に担うため
  ここでは静止状態のみ記録する（viewBox 幾何は motion 有無で不変、
  §28.4）。

## surface 別の変化

### `/vitals`（8 枚: 2 theme × 2 layout × before/after）

- output 群 4 指標（commits / PRs / issues / stars）の icon に
  semantic swatch を追加: commits=accent（push 系青）、PRs=purple
  （PullRequestEvent と同色）、issues=green（IssuesEvent と同色）、
  stars=pink（star = WatchEvent と同色）。headline 群の
  streak/contributions と同じ色語彙で統一。
- label を icon 列の下から numeral の真下へ移動し、数値と名詞の
  結合を強化。
- viewBox 不変: desktop 800×196 / mobile 400×240。

### `/top-langs`（8 枚）

- 各分節 bar の背後に `panel2` の meter tube track（上下左右
  +2px の pill）を追加し、share を「浮いた ribbon」ではなく
  「目盛りへの fill level」として読めるようにした。
- scope caption に motif glyph を前置（combined=`layers` /
  owned=`folder` / participated=`git-fork`）し、末尾に
  `· BYTES` を付記（languages.* は byte 合計の contract、
  `docs/domain/github-profile-data.md`）。
- viewBox: desktop 800×144 → 800×148、mobile 400×212 →
  400×216（track halo 分の legend air +4px、§28.5）。

### `/activity-map`（8 枚）

- module head に motif glyph を前置: `REPO OUTPUT`=commit、
  `LAST 72 HOURS`=activity（新規 Lucide path）、`RECENT EVENTS`=
  bell（新規）。
- named repo 行の間に hairline separator を追加（aggregate
  rollup 行は罫線なしの footnote のまま）。
- 72h pulse の JST-midnight 位置に plot 内 whisper vertical
  （`faint` @0.18）を追加し、日境界を暦グリッドとして可視化。
- RECENT EVENTS の verb を muted から event type の
  `typeColor`（`· PR`=purple、`· pushed`=accent 等）へ変更し、
  pulse bar / glyph と同一の色語彙で ledger を histogram に
  結び付けた。
- viewBox 不変: desktop 800×416 / mobile 400×544。

### `/profile`（互換合成、8 枚）

`/profile` は band1/band2 の合成 surface のため、内側の
`langBar` に meter tube track が波及。viewBox:
desktop 800×920 → 800×924、mobile 400×1176 → 400×1180。

## viewBox 寸法表（before → after）

| surface | layout | before | after | 差分 |
|---|---|---|---|---|
| vitals | desktop | 800×196 | 800×196 | ±0 |
| vitals | mobile | 400×240 | 400×240 | ±0 |
| top-langs | desktop | 800×144 | 800×148 | +4 |
| top-langs | mobile | 400×212 | 400×216 | +4 |
| activity-map | desktop | 800×416 | 800×416 | ±0 |
| activity-map | mobile | 400×544 | 400×544 | ±0 |
| profile | desktop | 800×920 | 800×924 | +4 |
| profile | mobile | 400×1176 | 400×1180 | +4 |
| identity | desktop / mobile | 800×152 / 400×188 | 同左 | ±0 |
| presence | — | 460×34 | 460×34 | ±0 |

identity（#1349 pin）と presence は今回の変更対象外で、
before/after とも寸法不変のため SVG は同梱しない
（`bands.test.ts` の height pin が回帰を担保）。

## 検証

- `src/http/github-profile/data/bands.test.ts` — `describe('visual
  anatomy (§28)')` で色・位置・marker の pin を追加。
  全 48 テスト pass（worktree の vitest 実行結果）。
- `pnpm exec biome check` — bands.ts / bands.test.ts とも clean。
- TypeScript: `pnpm tsc --noEmit` の結果は親作業の報告を参照。

## ファイル一覧

- `svg/before/{vitals,top-langs,activity-map,profile}-{dark,light}-{desktop,mobile}.svg`（16 枚）
- `svg/after/` 同名 16 枚
- `png/before/` 同名 16 枚（静止状態 screenshot）
- `png/after/` 同名 16 枚
