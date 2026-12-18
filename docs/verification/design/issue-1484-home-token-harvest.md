# #1484 Home デザイン決定 → デザインシステム還元 記録

- Date: 2026-12-16（2026-12-18 更新 — #1486 系修正後の基準へ全面更新）
- 基準 SHA（採取対象）: `5cb8d6a24` — `origin/release-0-25-0` head。内容は本番反映済み v0.24.0 の Home（#1486 系の統合退行復元 — hero full-bleed / footer 2 列 / `controlMotionClass` の生成 CSS 接続 — を含む）に、0.25.0 の release assets staging、**DS-1（#1517、PR #1528: `sizes.measure`/`sizes.page` と Container variant、`spacing.8`）と DS-3（#1519、PR #1527: layout-system.md §4.4 の Panel frame/float、`cardFloatClass`、contract.json C-5）の着地**を重ねたもの。本 ticket はこれらを既に着地済みの正本として、その上に載せる形で統合した（sizes の token 定義は DS-1 のものをそのまま使い、Home 側の参照統合のみを行う。DS-3 が触る C-5 とは C-6 を別条文として協調）。
- 経過: 初回実装は v0.23.0（`d8f3fc525`）を基準にしていたが、#1486 復元後の公開状態（`25ba1e8fd`）→ DS-1/DS-3 着地後（`5cb8d6a24`）へ 2 回追従した。
- 旧基準 `d8f3fc525`（v0.23.0）は #1486 が責任を持って復元した修正前の状態であり、本 ticket の基準は修正後の公開状態へ更新した。v0.23.0 では silent-drop により適用されていなかった 150ms transition / 1px press は、trunk では Issue #1512 の `controlMotionClass` によって生成 CSS に接続・本番適用済み。本 ticket はその修正後の挙動を「採用済み仕様」として一般化する（v0.23.0 時点の PR が抱えていた import const 由来の silent-drop は持ち込まない）。
- 対象状態: desktop 1440×900 / mobile 390×844、light/dark、通常/reduced motion。
- 実装差分の実測: `vite build` → `vite preview` で配信される `/assets/index-*.css` を基準 SHA ビルドと候補ビルドで対照（正規化 rule diff、下記 §5.2）。採用した token 参照は全て `var(--*)` 解決を確認。

## 1. 採取した決定 → 採用先 → 利用箇所

### 1.1 layout（余白・メジャー・グリッド）

| Home の実値 | 役割 | 採用先 | 利用箇所 |
| --- | --- | --- | --- |
| `--gutter` {base 16px, md 24px, lg 32px} | ページ左右マージン | `spacing.4 / 6 / 8` 参照（単一正本。`spacing.8` の token 定義は DS-1 が所有） | `src/routes/index.tsx` main grid。値は Container の `paddingInline {base:'4',md:'6',lg:'8'}` と同一ランプ — 二重定義を解消。生成 CSS は `--gutter: var(--spacing-4)` に解決（computed 16px 不変） |
| `min(800px, 100% - gutter*2)` | 本文カラムのメジャー | `sizes.measure`（DS-1 が正本定義 — Home からの昇格を DS-1 が引き取り、本 ticket は Home 側の参照に徹する） | main grid、hero content `width`、`WorkCaption` `maxWidth` — Home 内の 800px literal は 3 箇所とも token 参照に統一 |
| `1fr minmax(0, measure) 1fr` + `& > #works, & > header` 全幅 | コンテンツ列 + 作品/hero セクションのブリード | ページ固有として維持 | gallery と hero のブリードは作品素材・没入構図のアートディレクションと一体の機構 |
| hero `minHeight: calc(100svh - …)` | ページ入口の縦リズム | ページ固有（hero の役割） | `PageSection` の `hero` rhythm とは別物：Home の hero は 100svh の没入構図 |
| footer `minmax(0,auto) minmax(40px,160px) minmax(0,auto) minmax(0,auto)`（base 2 列） | 4列リンク組版 | ページ固有（Home のフッター構成。#1516 task 7 修正後の形） | #1293 で他ページが必要になれば `Grid` preset 化を検討 |

### 1.2 type（文字）

| Home の実値 | 役割 | 採用先 | 利用箇所 |
| --- | --- | --- | --- |
| `sizeTitle` {base xl, lg 2xl} + weight 700 + lh 1.4 | hero h1「時間を溶かしています」 | 既存 shared style（新設不要、記録のみ。#1516 修正で `css(sizeTitle, …)` spread 形に統一済み） | `src/routes/index.tsx` h1 |
| h1 の先頭 2 glyph に `WebkitTextStroke 0.16em canvas` + `paintOrder: stroke fill` | 白抜き縁取りの署名表現 | ページ固有（hero のアートディレクション） | 同上 — 他ページへ機械的に適用しない |
| `noteSansSm` / `bodySansMd` / `lg`+700 | 注記・本文・フッター identity | 既存 shared styles | name/year/caption/description/footer |
| caption title `md/600 lh1.6` | 作品タイトル | ページ固有（gallery caption の密度） | `WorkCaption` |

### 1.3 color / surface

全て既存 semantic token（`bg.canvas/surface/subtle`、`text.default/muted`、`border.subtle`）を参照済み — 新規 semantic color は追加しない（direction B の単一経路を維持）。

例外（既存 allowlist 済み、変更なし）:

- Discord Online バッジ `#32b77b` — ブランド資産色（C-2 allowlist 継続）
- 作品カバーの `grayscale(1)` ベース + hover で color reveal — 「無彩色グラウンドに色を重ねる」direction B の拡張として Home のアートディレクションに留める。#1293 で media 面へ展開する場合は `MediaFrame` variant の検討事項

### 1.4 motion（duration / easing / stagger）

新設 raw token（`tokens.ts#durations` / `#easings` → `panda.config.ts` `theme.tokens`）。役割名で命名し、値の別名乱立を避けた。**全 token が実参照を持つ（未使用 token は残さない）。**

| token | 値 | 役割（変更理由） | 利用箇所（実参照・生成 CSS 接続済み） |
| --- | --- | --- | --- |
| `durations.control` | 150ms | 共有 control transition の刻み | `controlMotionClass`（`src/editorial/primitives/type/shared-styles.ts`）の正本値。生成 CSS は `var(--durations-control)` に解決。reactions widget / AnalyticsConsent / compact-surfaces の同値 literal も本 token 参照へ統一し、150ms の正本は 1 つ |
| `durations.pop` | 200ms | `buttonPop` ホバーのワンショット | `ControlLink` `animationDuration` → `var(--durations-pop)` |
| `durations.spring` | 260ms | 作品フレーム hover の持ち上げ | `workFrame` `transition: translate` → `var(--durations-spring)` |
| `durations.mask` | 320ms | 外側 clip の先行開示 | `workFrame` `[data-work-color]` transition → `var(--durations-mask)` |
| `durations.sweep` | 520ms | 色レイヤーの reveal | `workFrame` hover transition + `workColorSweep` animation → `var(--durations-sweep)` |
| `easings.spring` | `cubic-bezier(0.22,1.45,0.36,1)` | フレーム持ち上げの着地 | `workFrame` translate transition → `var(--easings-spring)` |
| `easings.sweep` | `cubic-bezier(0.55,0,0.45,1)` | clip-path reveal の対称 | `workFrame` transitions + sweep animations → `var(--easings-sweep)` |

**token 化しなかったもの（ページ固有として分類、未使用 token は残さない）**:

- `easings.hero`（初回 PR で新設した `cubic-bezier(0.22, 0.7, 0.32, 1)`）は**撤去**した。heroLetter glyph のオーバーシュート曲線は hero 導入の one-shot `animation` shorthand の中にしか現れず、Panda は shorthand 文字列内の token 参照を解決しないため、token は生成 CSS に接続できない。hero 導入シーケンスはページ固有のアートディレクション（§2）なので、曲線は `src/routes/index.tsx` の hero 内にリテラルで残し、raw token からは削除した
- hero 導入の各所 duration（220/310/365/380/410/420/480ms）は one-shot stagger の演出値で、役割を共有する値ではないため token 化しない（エイリアス乱立の禁止に該当）

### 1.5 interaction / component

| Home の実装 | 採用先 | 利用箇所 |
| --- | --- | --- |
| `MediaLink`（anchor + control contract + focusRing + buttonPop + `useControlHoverMotion` iconPopScale 0.35 + pointer passthrough） | **`src/editorial/primitives/controls/ControlLink.tsx` に昇格**（C-6 の第 3 のリンク形：text link でも boxed control でもないメディアリンク）。`quality/ui/contract.json#primitives.components` に登録 | hero identity、SNS アイコン、footer identity/social、gallery links、caption links — index.tsx 内 13 箇所を `ControlLink` に置換。#1293 の他ページが同じ形を必要とした時の正本（#1518 DS-2 が本 PR を先行 PR として参照） |
| `WorkThumbnail`（scroll-snap frame selector、opacity 0.65→1、aria-current outline） | ページ固有 + 既存 C-6 allowlist 継続 | gallery 機構の一部 |
| `useControlHoverMotion`（fill sweep / glyph wave / icon pop） | 既存 primitive hook（変更なし、ControlLink が消費） | Button / ControlLink / Home hero name / WorkThumbnail |

**ControlLink の操作契約（実動作と一致）**:

- 150ms transition と 1px press は `controlMotionClass`（literal `css()` class — Panda の静的 extractor が source で見える形）で束ねられ、生成 CSS に実出力される。基準 SHA ビルドと候補ビルドで computed 値は同一（`transition-duration: 0.15s × 5` / `:active{transform:translateY(1px)}` — §5.2）
- focus-visible は既存 `focusRing`（`outline: 2px solid {colors.border.focus}`）
- `_motionSafe` hover で `buttonPop`（`{durations.pop}`・ease-out）、`_motionReduce` hover は `opacity: 0.8` に floor（生成 CSS で確認、reduced-motion guard の `data-motion=button-pop` 対象）
- pointer passthrough（caller の `onPointerEnter/Leave` を先に呼び、`pointerType !== 'touch'` の時だけ hover one-shot を発火）は #1516 修正後の shipped Home の挙動をそのまま保持する

## 2. ページ固有として残すもの（昇格しない理由）

- **HeroFlow**（背景 cover 滝・scroll parallax・34/45/56s drift）— hero 没入のアートディレクション。`heroLetter` の overshoot 曲線もここに属する（§1.4）
- **hero stagger**（150–590ms の per-element delay、22ms/char）— 導入シーケンス固有の演出値
- **gallery 機構**（`--slide` 82%/min(68%,1000px)、`--thumb` 52/72px、buffer wrap、scrollIndexOf）— 作品ギャラリーの機構
- **`data-work-*` の grayscale→color reveal** — direction B の「色は重ねる」拡張として Home 固有のモチーフ
- **`pageIcons` の path テーブル** — ページ→アイコンの写像（データ）

## 3. raw / semantic の役割境界（本 ticket での整理）

- `durations.*` / `easings.*` は appearance 非依存（light/dark 分岐が存在しない）ため semantic layer を介さず raw token のまま editorial が直接参照する。semantic indirection を足しても role の束ね方が増えるだけ（別名 2 段）で意味がないため、`src/editorial/type/tokens.ts` 冒頭の参照規約コメントにこの例外を明記した。「components は raw token を直接参照しない」規約は色・書体・余白（appearance 依存の値）についての規約であり、motion vocabulary は raw が役割名を直接担う
- `sizes.measure` / `sizes.page` / Container variant・`spacing.8` は DS-1（#1517）が着地済みの正本。本 ticket は Home 内の 800px literal 3 箇所を DS-1 の token 参照へ置き換えた（token 定義の再導入・上書きはしない）。`--gutter` は spacing 参照済み

## 4. #1293 への引き継ぎ

採用済み正本:

- `sizes.measure`（800px カラム）/ `spacing.4→6→8`（ページガター）— 他ページが Home と同じリズムで組む場合の参照先
- `durations.*` / `easings.*` — control/pop/spring/mask/sweep + spring/sweep の語彙（全て実参照接続済み、`controlMotionClass` が control の正本）
- `ControlLink` primitive — メディアリンク形の唯一の正本。150ms/1px press/focusRing/buttonPop/reduced floor を束ねる。#1518 DS-2 の先行 PR
- `useControlHoverMotion` + `data-btn-*` DOM 契約

残るページ差分（#1293 の作業対象、未着手）:

- 他ページは `PageSection`/`Container`(1024px)/`Grid` preset の旧 composition のまま。Home の 800px measure・ガター・ブリード構造への移行判断が各ページで必要
- grayscale→color reveal を media 面へ展開するかの意思決定（`MediaFrame` variant 案）

## 5. Proof 対応

1. **対応表**: §1–§2（実値→token/primitive→利用箇所、ページ固有の理由）
2. **二重正本なし**: `--gutter` は spacing 参照、800px は `sizes.measure`、150ms は `durations.control`、Home は ControlLink を参照。`panda cssgen` + ビルド済み CSS で `var(--*)` 解決を実測
3. **同条件実描画比較**: `docs/verification/design/issue-1484/render-comparison.md`（基準 SHA `5cb8d6a24` ビルド vs 候補ビルド、desktop/mobile × light/dark、通常/reduced。スクリーンショットは同ディレクトリ `renders/` に収録）。予期しない差分なし — 詳細は同文書
4. **ゲート**: `validate:fast`（offline gate）73 ステップ + `tsc --noEmit` / `biome check` / `ui:contract:check`（0 violation）/ `a11y:reduced-motion:check` / `a11y:reflow:check` / `architecture:check` / `css:check` / `docs:contamination:check` — PASS（worktree 実行。`tools:provenance:check` のみ実行環境の machine-global `url.*.insteadOf` git 設定により環境失敗、rewrite を除いた同一マシン実行で PASS、CI 環境では無関係）
5. **#1293 引き継ぎ**: §4
