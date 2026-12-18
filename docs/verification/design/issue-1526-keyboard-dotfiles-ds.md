# /keyboard・/projects/dotfiles の新デザインシステム統一 — 検証記録（Issue #1526）

親 Issue: #1293（DAG 2段目）。本記録は Issue #1526 の Falsifiable Minimal Proof と
共通 Proof（受入基準との対応）を完了させる。

- branch `1526` / PR #1546（base: `release-0-25-0`）
- before 基準: `origin/release-0-25-0` = `9179fe9c4`（DS-1 #1517 / DS-2 #1518 /
  DS-3 #1519 / DS-4 #1520 / ADR-0029 #1534 / #1521 /about / #1522 /now・/activity
  着地後）。監督者確認済み: `/keyboard`・`/projects/dotfiles` は他ワーカーの手が入っていない
- after 基準: 本 branch の実装 commit `c3862c6fc`（以降の commit は本記録・artefact・
  capture script のみ）
- 測定スクリプト: `scripts/capture-ds1526.mjs`（status-only 自動 assert。
  生の観測値は本ディレクトリの `ds1526-observations-before.json` /
  `ds1526-observations-after.json`、スクリーンショット 24 枚は同ディレクトリ）

## 0. 受入基準との対応表

| Issue #1526 の要件 | 実装 | 証跡 |
| --- | --- | --- |
| `Container` の標準幅（800px）または資料に必要な幅バリアントへ揃え | `/projects/dotfiles` は読書面（README 抜粋の通読が主目的）のため hero・全 `PageSection` を `containerVariant="default"`（`sizes.measure` = 800px、#1522 で着地済みの prop）へ統一し、ページ内の独自幅リテラル（`max-width: 720px` × 5 箇所、repo tree 図の `420px`）を削除。`/keyboard` は `wide`（`sizes.page` = 1024px）を維持 — 配列図（canvas `minWidth: 710px`）+ key detail rail（`21rem`）の 2 列構成が読書メジャーに収まらないため、資料に必要な幅バリアントとして意味ベースで選択（§5.0 の規約どおり variant による選択であり、ページ独自の max-width は一切ない） | §3 実測（dotfiles desktop 全 container = 800px / keyboard = 1024px、mobile は viewport 幅）＋ スクリーンショット 24 枚 |
| 図表・コードブロックの `ScrollRegion` 契約（横スクロール局所化・キーボード到達性）を維持 | 変更はゼロ: 配列図・hidutil 対応表・出典表・repo tree 図はすべて `ScrollRegion`（labelled `role="region"` + `tabIndex={0}`、Issue #407 契約）内にそのまま。本 ticket でテーブルを囲っていた手作り box（`tableWrapStyle`）を削除したが、スクロール契約の本体（`ScrollRegion`）は無変更。横スクロールは局所のまま、document は全 12 組み合わせで overflow 0 | §3 の表 + `KeyboardPage.test.tsx`（`role="region"` / `tabindex="0"` を pin） |
| リンク・ボタン・カード境界を DS-2 / DS-3 の規約へ統一 | DS-2: プラットフォーム / レイヤー tab は semantic `role="tab"` のまま（DS-2 の閉集合に tab はなく、C-6 の明記された intentional non-control）だが、状態変化を共有の `controlMotionClass`（`durations.control` 150ms）へ寄せ、allowlist の理由を DS-2 規約に更新。リンクは既存の `TextLink` / `Button` 契約を維持。DS-3: §4.4 判定表（§4）に従い、status strip・platform flow・callout は**囲いを外し**、safe state は `Panel variant="subtle"`、key detail は `Panel variant="surface" frame` へ。 freshness 記録は raw `<section>` + 手作り box から `PageSection tone="sunken"` + 非囲み strip へ（/keyboard の同期 status と同一トーン処理） | §4 判定表 + `ui:contract:check` 0 violation（allowlist 縮小） |
| 既存の公開情報・URL・a11y を維持 | loader / head / canonical / meta は不変。`dotfiles-hero-title` id と landmarks unit（`keyboard` / `projects-dotfiles`）の h1・`<main>` 契約を維持（hero を `PageHero` へ移しても id・単一 h1 は不変）。roving tabindex / Arrow キー / `aria-pressed` / `aria-live` / `role="status"` は不変。外部 URL・`rel` / `target` 契約は `DotfilesIntroductionPage.test.tsx` が pin。アニメーション新設なし（tab の 150ms color transition は無条件再生 = ADR-0029 準拠、preference read / opt-out 新設なし） | §5 gate 結果（landmarks / publication / index gate は `validate:fast` 内で pass、`a11y:reduced-motion:check` clean） |
| Proof 1: desktop / mobile（375 / 390）× light / dark の Before / After スクリーンショットと `scrollWidth <= clientWidth` 実測 | `scripts/capture-ds1526.mjs` が 2 route × 3 viewport × 2 scheme = 12 組み合わせ × before / after を自動測定し、document と全 page container の横オーバーフロー 0 を assert（失敗時 exit 1）。full-page PNG 24 枚 + 観測 JSON 2 件を本ディレクトリに commit | §3 の表 + `issue-1526/*.png`（24 枚）+ 観測 JSON 2 件 |
| Proof 2: `tsc --noEmit` / `biome check` / `ui:contract:check` / `css:check` / 対象テスト通過 | §5 の gate 表のとおり全 pass | §5 |
| 共通 Proof 3: 第三者レビューに耐える受入基準対応 | 本記録 §0 の対応表 + §2 変更詳細 + §4 DS-3 判定表 | 本記録 |

## 1. 対象と結論の要約

| 対象ファイル | 判定 | 本 ticket での変更 |
| --- | --- | --- |
| `src/routes/keyboard.tsx` | 既に適合（thin route・loader / head 契約） | コード変更なし |
| `src/keyboard/components/KeyboardPage.tsx` | **要改修** → 実施 | tab に `controlMotionClass`（DS-2 共有契約）、status strip / flow block / callout の囲い解除（DS-3 §4.4）、safe state を `Panel variant="subtle"` へ、テーブル囲い box を削除、PageHero 移行で死んだ旧 hero スタイル（`_heroInnerStyle` 等 4 件・`maxWidth: '52rem'` を含む）を削除 |
| `src/keyboard/components/KeyboardDiagram.tsx` | **要改修** → 実施 | key detail rail を `Panel variant="surface" frame` へ（`aria-live` / `data-keyboard-detail` は plain wrapper に維持）。key cap と図面 canvas は illustration chrome（ノーモーション契約）として維持 |
| `src/keyboard/` その他（catalog / parse / load / format / geometry / sources） | データ層のため対象外 | コード変更なし（既存テスト 74 件が pass） |
| `src/routes/projects.dotfiles.tsx` | 既に適合（route glue。`Container` 囲みの privacy pointer は route 契約） | コード変更なし |
| `src/projects/DotfilesIntroductionPage.tsx` | **要改修** → 実施 | hero を共有 `PageHero` primitive へ、全 section を `containerVariant="default"`（800px）へ、独自幅リテラル削除、freshness 記録を `PageSection tone="sunken"` + 非囲み strip へ |
| `src/projects/` その他（snapshot / RichText / types） | データ層のため対象外 | コード変更なし |

境界外変更: **なし**。`PageSection` / `PageHero` の `containerVariant` prop は
#1522 で着地済みの既存機構を使用した。

## 2. 変更の詳細と根拠

### 2.1 幅（DS-1, layout-system.md §5.0 / §5.1）

- `/projects/dotfiles`（before）: 全 `PageSection` が primitive 既定の `wide`
  （1024px キャンバス）で、本文はページ独自の `maxWidth: '720px'` で細めていた =
  ページが自分の幅を決める二重構造。§5.1 の「default = 読書列」に対し本ページは
  読書面のため、hero・boundary・README 抜粋・related・provenance・freshness の
  全 section を `containerVariant="default"` に統一し、720px / 420px リテラルを削除した。
  読書列の決定は Container の token（`sizes.measure`）の一元契約に戻る。
- `/keyboard`（before / after とも）: 全 section が `wide`。配列図 canvas の
  `minWidth: 710px` + detail rail `21rem` + gap は 800px 読書メジャーに収らず、
  資料に必要な幅バリアントとして `wide` を選択するのが §5.0 の規約に合致する
  （「new width value requires a new token」に触れない = 既存 variant の意味選択）。
  desktop 1280 でも図の列は ~604px になり得るため、図の横スクロールは
  `ScrollRegion` に局所化されたまま（次項）。

### 2.2 コントロール（DS-2, ADR-0022 C-6）

| 旧実装 | 新実装 | 根拠 |
| --- | --- | --- |
| `/keyboard` のプラットフォーム / レイヤー tab（`role="tablist"` / `role="tab"`、roving tabindex）: DS token + `focusRing` は既に適合、ただし状態変化の transition なし | 同じ semantic 構造のまま、`className={cx(tabStyle, controlMotionClass)}` で DS-2 共有 interaction 契約（`durations.control` 150ms の color/border transition + 1px activation press）を適用 | C-6 は tab を「intentional non-controls … allowlisted per file with a reason」に明示。chrome を Button へ無理に寄せると `aria-selected` / roving tabindex の tab 語彙を壊すため、語彙は保持し interaction 契約のみ共有へ。allowlist の理由文を「手組み」から「DS-2 規約に基づく保持」へ更新（§5.0 の理由付記契約） |
| key cap（配列図のキー）: 図面上の押せるキー | 無変更（`aria-pressed` + DS token のまま。ノーモーション契約「The only state change is colour」を維持） | illustration chrome（swatches 同等）。allowlist 理由を更新 |
| リンク: `TextLink`（出典表・README・provenance） / `Button as="a"`（dotfiles CTA） | 無変更 | 既に DS-2 適合。`DotfilesIntroductionPage.test.tsx` が `rel="noopener noreferrer"` / 外部 URL を pin |

### 2.3 サーフェス（DS-3, layout-system.md §4.4） — 判定表

| ブロック | §4.4 判定 | 表現 |
| --- | --- | --- |
| `/keyboard` 同期 status strip（sunken band 内） | **囲わない** — 所属する `PageSection tone="sunken"` がすでに枠を与えている（named anti-pattern「the section already frames it」）。機械的テスト: box を whitespace に置き換えても意味を失わない | StateMark + 2 段組の非囲み flex strip |
| `/keyboard` platform flow 2 枚（02 — mechanism の Grid ペア） | **囲わない** — peer な読み物（判定基準のいずれも満たさない: 操作も runtime 状態も分類も浮上もない） | Grid columns=2 + 非囲み block、手順は番号付き list |
| `/keyboard` adoption / sync callout（2 箇所） | **囲わない** — 読み物。一回限りの強調はタイポグラフィ（`<strong>` lead）で表現 | 非囲み paragraph |
| `/keyboard` safe state（provenance 検証失敗 / platform 取得失敗 / 全体 unavailable） | **サーフェス化**（判定基準 2: state）— ページの正常系と異なる実行時状態を読ませる | `Panel variant="subtle"` + `role="status"`（旧: 手組み border.strong + bg.surface box） |
| `/keyboard` key detail rail | **サーフェス化**（判定基準 2: state — 選択中キーの live detail、`aria-live="polite"`） | `Panel variant="surface" frame`（旧: 手組み bg.surface + border.subtle box）。`aria-live` / `data-keyboard-detail` は plain wrapper に分離（Panel は `role` / `aria-busy` / `data-*` のみ pass-through のため） |
| `/keyboard` 参照テーブル 2 件の囲い（`tableWrapStyle`） | **囲わない** — 「a table does not get a box, it gets a caption and a hairline header rule」（`table.tsx` の記録どおり）。テーブルは `th` の bg.subtle + hairline + caption で構造化済み | box を削除し `ScrollRegion` 直差し（スクロール契約は不変） |
| dotfiles freshness 記録 | **囲わない**（旧: raw `<section>` + 手作り border + radius + isCurrent による 2 色 fill） | `PageSection containerVariant="default" tone="sunken" separator` + 非囲み strip。current / not-current は StateMark（ok / degraded）とラベル文言が担う（2 色 fill による状態表現は「hue で状態を言わない」Issue #887 規約にも整合） |
| dotfiles boundary panel 2 枚 / repo tree 図（figure Panel） | **既存の Panel 契約を維持**（#887 レビューで採用・記録済みの表現。DS-3 の Panel variant 規約に適合） | 無変更（`Panel as="article" variant="surface"` × 2、`Panel as="figure"`） |

§4.4 の機械的テスト: 本 ticket が**新たに**サーフェス化したのは safe state と
key detail の 2 種のみ（ともに state 基準を満たす）。削除した囲いは 7 箇所
（status strip、flow × 2、callout × 2、table wrap × 2 相当）＋ freshness の手作り box。
「カードを whitespace + hairline に置き換えて意味を失わないならカードではない」の
判定を全削除箇所は満たす。

### 2.4 モーション（ADR-0029 / #1534）

新設したアニメーションは 0 件。tab に適用した `controlMotionClass` は既存の
共有契約（150ms color transition、無条件再生）であり、preference read /
opt-out の新設なし。key cap のノーモーション契約は維持。
`a11y:reduced-motion:check` が機械検査で確認（§5）。

## 3. Proof 1 — 実測記録（`scripts/capture-ds1526.mjs`）

harness は**実 shipped コンポーネント**（`KeyboardPage` / `DotfilesIntroductionPage`
+ `PublicNav`）を commit 済みデータ（routes と同じ純粋ローダ
`loadKeyboardPage(KEYBOARD_SOURCES, …)` / `getDotfilesIntroduction(…)`。I/O なし）で
最小 TanStack router にマウントし、Playwright Chromium で `colorScheme` emulation を
使って測定する。webfont は自己ホスト版（Issue #876）を読み、日本語も shipped の
書体で描画する。before 側は base commit（`9179fe9c4`）の worktree に同一 script を
コピーして実行した（shipped コンポーネントは双方に存在するため同一 import で動作）。

### 3.1 横オーバーフロー（scrollWidth <= clientWidth）と幅

document と全 page container（hero + main 配下。共有 `PublicNav` の chrome 用
Container は DS-4 契約の `wide` のままなので対象外）を測定。**before / after とも
全 12 組み合わせで横オーバーフロー 0**。配列図・対応表の横スクロールは
`ScrollRegion` 内に局所化（region 自体は overflow scroll が契約どおりの動作で、
document / container には波及しない）。

| route | viewport | before: Container 幅 / variant | after: Container 幅 / variant |
| --- | --- | --- | --- |
| /keyboard | desktop 1280 | 1024px / wide | 1024px / wide（資料に必要な幅バリアントを維持） |
| /keyboard | mobile 375 / 390 | viewport 幅 / wide | 同左（不変） |
| /projects/dotfiles | desktop 1280 | **1024px / wide** | **800px / default** |
| /projects/dotfiles | mobile 375 / 390 | viewport 幅 / wide | viewport 幅 / default |

（各 2 scheme。生値は `ds1526-observations-{before,after}.json`。after 実行は
`--label=after` で variant / 幅の期待を自動 assert、before は overflow のみ assert。）

### 3.2 スクリーンショット

2 route × desktop 1280 / mobile 375 / mobile 390 × light / dark = 12 面の full-page
を before / after で 1 組ずつ、計 24 枚を本ディレクトリに commit
（`keyboard-*.png` / `projects-dotfiles-*.png`、`-before` / `-after` 接尾辞）。
after の目視確認: dotfiles は hero・boundary・README 抜粋・provenance の左端が
1 本の 800px 列に揃い、freshness が sunken band の非囲み strip になった。
keyboard は status strip・flow block・callout の囲いが外れ、key detail が
frame 付き Panel になり、図の横スクロールが region 内に留まっている
（dark 2 面含む）。

## 4. Proof 2 — gate 結果

| Gate | 結果 |
| --- | --- |
| `pnpm exec tsc --noEmit` | OK |
| `pnpm exec biome check`（対象ファイル + 新規 test / script） | OK |
| `pnpm run ui:contract:check` | 0 violation(s), 428 suppressed, 0 stale, 0 duplicate group(s) across 384 files（allowlist 3 エントリを縮小・理由更新） |
| `pnpm run css:check` | OK（panda-generated / src-css とも ok、exit 0） |
| `pnpm run a11y:reduced-motion:check` | clean（preference read / opt-out / autoplay なし） |
| 対象テスト（`vitest run src/keyboard src/projects`） | 8 files / 74 tests pass（新設: `KeyboardPage.test.tsx` 4 tests / `DotfilesIntroductionPage.test.tsx` 5 tests — 800px 契約・ScrollRegion 契約・Panel state block・TextLink rel 契約を pin） |
| `pnpm run docs:contamination:check` | clean（3212 file(s) scanned） |
| `pnpm run validate:fast` | **OK — 73 declared step(s)、exit 0**（submodule checkout 後。`tools:provenance:check` は global git config の `url.*.insteadOf` がある環境では `GIT_CONFIG_GLOBAL=$(mktemp)` で実行する既知の環境差）。publication snapshot は本 ticket の DOM 変更に追従して `publication:write` で再生成し commit（public URL 106 件、+0/-0 = 公開 URL 集合は不変、外部 host / boundary も不変）。`knip:check` は新規 entry point `scripts/capture-ds1526.mjs` を `knip.json` に申請（capture-ds1522.mjs と同一の位置づけ） |

## 5. 再現手順

```bash
pnpm install && pnpm exec panda cssgen
node scripts/capture-ds1526.mjs --label=after
# before の再現: origin/release-0-25-0 (= 9179fe9c4) の worktree に本 script を
# コピーし、--label=before で実行
GIT_CONFIG_GLOBAL=$(mktemp) pnpm run validate:fast
```
