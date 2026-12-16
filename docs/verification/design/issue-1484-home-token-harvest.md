# #1484 Home デザイン決定 → デザインシステム還元 記録

- Date: 2026-12-16
- 対象 SHA（基準）: `d8f3fc525` — v0.23.0 の main merge commit（= 公開版 `v0.23.0`、#1479 で先行公開した本人編集 Home）
- 対象状態: desktop 1440×900 / mobile 390×844、light/dark、通常/reduced motion。実描画の比較は `.tmp/1479-captures/prod-v0.23.0.png`（本番）と本 ticket の after capture。
- 実装差分の実測: `panda cssgen` で抽出した CSS を変更前後で対照。採用した参照は全て `var(--*)` 解決を確認（下表）。

## 1. 採取した決定 → 採用先 → 利用箇所

### 1.1 layout（余白・メジャー・グリッド）

| Home の実値 | 役割 | 採用先 | 利用箇所 |
| --- | --- | --- | --- |
| `--gutter` {base 16px, md 24px, lg 32px} | ページ左右マージン | `spacing.4 / 6 / 8` 参照（単一正本） | `src/routes/index.tsx` main grid。値は Container の `paddingInline {base:'4',md:'6',lg:'8'}` と同一ランプであることを実測確認 — 二重定義を解消 |
| `min(800px, 100% - gutter*2)` | 本文カラムのメジャー | `sizes.measure`（新設 raw token） | main grid `minmax(0, min({sizes.measure}, …))`、`WorkCaption` `maxWidth` |
| `1fr minmax(0, measure) 1fr` + `& > #works` 全幅 | コンテンツ列 + 作品セクションのブリード | ページ固有として維持 | gallery は作品素材のアートディレクションと一体の機構 |
| hero `minHeight: calc(100svh - …)` | ページ入口の縦リズム | ページ固有（hero の役割） | `PageSection` の `hero` rhythm とは別物：Home の hero は 100svh の没入構図 |
| footer `auto minmax(40px,160px) auto auto` | 4列リンク組版 | ページ固有（Home のフッター構成） | #1293 で他ページが必要になれば `Grid` preset 化を検討 |

### 1.2 type（文字）

| Home の実値 | 役割 | 採用先 | 利用箇所 |
| --- | --- | --- | --- |
| `sizeTitle` {base xl, lg 2xl} + weight 700 + lh 1.4 | hero h1「時間を溶かしています」 | 既存 `shared-styles.sizeTitle`（新設不要、記録のみ） | `src/routes/index.tsx` h1 |
| h1 の先頭 2 glyph に `WebkitTextStroke 0.16em canvas` + `paintOrder: stroke fill` | 白抜き縁取りの署名表現 | ページ固有（hero のアートディレクション） | 同上 — 他ページへ機械的に適用しない |
| `noteSansSm` / `bodySansMd` / `lg`+700 | 注記・本文・フッター identity | 既存 shared styles | name/year/caption/description/footer |
| caption title `md/600 lh1.6` | 作品タイトル | ページ固有（gallery caption の密度） | `WorkCaption` |

### 1.3 color / surface

全て既存 semantic token（`bg.canvas/surface/subtle`、`text.default/muted`、`border.subtle`）を参照済み — 新規 semantic color は追加しない（direction B の単一経路を維持）。

例外（既存 allowlist 済み、変更なし）:

- Discord Online バッジ `#32b77b` — ブランド資産色（C-2 allowlist 継続）
- 作品カバーの `grayscale(1)` ベース + hover で color reveal — 「無彩色グラウンドに色を重ねる」direction B の拡張として Home のアートディレクションに留める。#1293 で media 面へ展開する場合は `MediaFrame` variant の検討事項

### 1.4 motion（duration / easing / stagger）

新設 raw token（`tokens.ts#durations` / `#easings` → `panda.config.ts` `theme.tokens`）。役割名で命名し、値の別名乱立を避けた。

| token | 値 | 役割（変更理由） | 利用箇所 |
| --- | --- | --- | --- |
| `durations.control` | 150ms | 共有 control transition の刻み | `shared-styles.controlTransition` の正本値として記録（後述の制約で参照化は見送り） |
| `durations.pop` | 200ms | `buttonPop` ホバーのワンショット | `ControlLink` `animationDuration` |
| `durations.spring` | 260ms | 作品フレーム hover の持ち上げ | `workFrame` `transition: translate` |
| `durations.mask` | 320ms | 外側 clip の先行開示 | `workFrame` `[data-work-color]` transition |
| `durations.sweep` | 520ms | 色レイヤーの reveal | `workFrame` hover transition + `workColorSweep` animation ×2箇所 |
| `easings.hero` | `cubic-bezier(0.22,0.7,0.32,1)` | heroLetter glyph のオーバーシュート | hero intro（animation shorthand 内のため参照化は対象外 — 下記） |
| `easings.spring` | `cubic-bezier(0.22,1.45,0.36,1)` | フレーム持ち上げの着地 | `workFrame` translate transition |
| `easings.sweep` | `cubic-bezier(0.55,0,0.45,1)` | clip-path reveal の対称 | `workFrame` transitions + sweep animations |

トークン参照の実測（`panda cssgen`）:

- `transition: 'clip-path {durations.mask} {easings.sweep}'` → `var(--durations-mask) var(--easings-sweep)` に解決、値は変更前と同一
- `animationDuration: '{durations.pop}'` → `var(--durations-pop)` に解決
- `'--gutter': { base: '{spacing.4}', … }` → `--gutter: var(--spacing-4)` に解決、computed 値 16px 不変
- `min({sizes.measure}, …)` → `min(var(--sizes-measure), …)` に解決

**参照化しなかった箇所と理由**:

- `animation: 'heroDetail 310ms ease-out backwards'` 等の shorthand 文字列 — Panda の token 参照は shorthand 内の部分文字列を解決しない。各所の duration（220/310/365/380/410/420/480ms）は hero 導入の一回性 stagger で、役割を共有する値ではないため token 化しない（エイリアス乱立の禁止に該当）
- `controlTransition`（`shared-styles.ts` の import 文字列）— **Panda は import された文字列 const を transition 値として解決しない**（実測: 本番 CSS に `150ms` の transition 宣言は存在しない）。token 参照を埋め込んでも同じく drop されるため、リテラルのまま維持し値のみ `durations.control` に一致させた。**これは既存の silent-drop であり本 ticket では挙動を変えない**（§3 観察事項）

### 1.5 interaction / component

| Home の実装 | 採用先 | 利用箇所 |
| --- | --- | --- |
| `MediaLink`（anchor + controlTransition/controlPress/focusRing + buttonPop + `useControlHoverMotion` iconPopScale 0.35） | **`src/editorial/primitives/controls/ControlLink.tsx` に昇格**（C-6 の第 3 のリンク形：text link でも boxed control でもないメディアリンク）。`quality/ui/contract.json#primitives.components` に登録 | hero identity、SNS アイコン、footer identity/social、gallery links、caption links — index.tsx 内 13 箇所を `ControlLink` に置換。#1293 の他ページが同じ形を必要とした時の正本 |
| `WorkThumbnail`（scroll-snap frame selector、opacity 0.65→1、aria-current outline） | ページ固有 + 既存 C-6 allowlist 継続 | gallery 機構の一部 |
| `useControlHoverMotion`（animejs の fill sweep / glyph wave / icon pop） | 既存 primitive hook（変更なし、ControlLink が消費） | Button / ControlLink / WorkThumbnail |

## 2. ページ固有として残すもの（昇格しない理由）

- **HeroFlow**（背景 cover 滝・scroll parallax 0.14・34/45/56s drift）— hero 没入のアートディレクション
- **hero stagger**（150–590ms の per-element delay、22ms/char）— 導入シーケンス固有の演出値
- **gallery 機構**（`--slide` 82%/min(68%,1000px)、`--thumb` 52/72px、buffer wrap、scrollIndexOf）— 作品ギャラリーの機構
- **`data-work-*` の grayscale→color reveal** — direction B の「色は重ねる」拡張として Home 固有のモチーフ
- **`pageIcons` の path テーブル** — ページ→アイコンの写像（データ）

## 3. 観察事項（本 ticket の範囲外・挙動不変）

- `controlTransition` / `controlPress` は import 文字列/オブジェクト const として Panda に解決されず、**宣言はあるが生成 CSS に出ていない**（prod CSS 実測で `transition:150ms` / `translateY(1px)` ともに不在）。本番でも同じく未適用だったため本 ticket では変更しない。#1293 で interaction を正式に再設計する際に、Panda が解決できる形（同一ファイル literal または recipe/cva）へ移すか判断が必要
- `rawTokens.spacing` のカスタム値（4/8/16/24/40/64/96/128px）は Panda preset の 4px ランプと全キーで同一値。preset が同値を供給するため実害はないが、「golden-ratio scale」というコメントの説明と実態（4px グリッド + preset 補完）は一致しない。トークン削除は破壊的変更を避けるため見送り、記録のみ

## 4. #1293 への引き継ぎ

採用済み正本:

- `sizes.measure`（800px カラム）/ `spacing.4→6→8`（ページガター）— 他ページが Home と同じリズムで組む場合の参照先
- `durations.*` / `easings.*` — sweep/spring/pop/control の 5+3 語彙
- `ControlLink` primitive — メディアリンク形の唯一の正本
- `useControlHoverMotion` + `data-btn-*` DOM 契約

残るページ差分（#1293 の作業対象、未着手）:

- 他ページは `PageSection`/`Container`(1024px)/`Grid` preset の旧 composition のまま。Home の 800px measure・ガター・ブリード構造への移行判断が各ページで必要
- `controlTransition`/`controlPress` の silent-drop 修復（Panda 解決可能な形への移行）
- grayscale→color reveal を media 面へ展開するかの意思決定（`MediaFrame` variant 案）

## 5. Proof 対応

1. 対応表: §1–§2（実値→token/primitive→利用箇所、ページ固有の理由）
2. 二重正本なし: `--gutter` は spacing 参照、`800px` は `sizes.measure`、Home は ControlLink/durations/easings を参照。`panda cssgen` で `var(--*)` 解決を実測
3. 描画比較: 生成 CSS は token 参照化と変数追加のみで computed 値は同一（`16px→var(--spacing-4)`、`800px→var(--sizes-measure)`、`150/260/320/520ms`・bezier → `var(--*)`）。after capture を `.tmp/1484-captures/` に保存
4. ゲート: `tsc --noEmit`、`biome check`、`ui:contract:check`（0 violation）、`a11y:reduced-motion:check`、`a11y:reflow:check`、`architecture:check`、`css:check` 全て PASS（本 worktree 実行）
5. #1293 引き継ぎ: §4
