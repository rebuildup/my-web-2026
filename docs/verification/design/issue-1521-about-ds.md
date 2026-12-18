# Issue #1521: `/about` を新デザインシステムへ統一 — 検証記録

作成: 2026-12-18（rebase 版）/ branch `1521` / base: `release-0-25-0`
（`9179fe9c4`、PR #1540 / #1541 マージ後）
位置づけ: Issue #1521 の Falsifiable Minimal Proof の検証記録。
親 Issue #1293（2026-12-16 節: Home 由来の体系へのページ別調整）および
先行着地済みの DS-1（#1517）/ DS-2（#1518）/ DS-3（#1519）/ DS-4（#1520）の
契約に従う。ADR-0029（motion parity — アニメーション無条件再生、
preference read / opt-out の新設禁止）に逆行する変更は入れていない。

※ 経緯: Issue #1521 の最初の PR（#1540、spacing リズム正規化のみ）は
2026-12-18 に merge・issue close されたが、その内容は Issue 本文の要件の
うち spacing のみを満たすものであった（幅要件・リンク置換は未実施）。
本 PR は #1540 の成果を trunk 側で引き継いだ上で、Issue 本文の要件全体
（Container 標準幅 800px への統一、リンクの primitive 置換、Proof 一式）
を完成させるフォローアップである。spacing 正規化（#1540 分）と
`PageSection` / `PageHero` の `containerVariant` プロップ（#1541 /
Issue #1522 分）は trunk 側に着地済みのため、本 PR の差分には含まれず、
`/about` はその `containerVariant` を利用する。2026-12-18 時点で
`9179fe9c4` への rebase を完了している。

## 1. 対象範囲と変更内容

対象ファイル境界: `src/routes/about.tsx`、`src/about/`
（幅の仕組みは #1541 が `PageSection` / `PageHero` に追加済みの
additive な `containerVariant` プロップを利用し、
`src/editorial/layout-system.md` §5.1 に読書幅の適用例として
`/about` を追記）。

| # | 変更 | ファイル | 対応する Issue 要件 |
| --- | --- | --- | --- |
| 1 | `PageSection` / `PageHero` の `containerVariant` プロップ（#1541 追加、既定 `wide`）を利用。`default` は Container の `default`（`sizes.measure` = 800px） | `src/editorial/primitives/blocks/PageSection.tsx`, `PageHero.tsx`（trunk 着地済みの仕組みを利用） | Container の標準幅（800px）へ揃える（仕組みの提供） |
| 2 | `/about` の hero + 7 セクションすべてに `containerVariant="default"` を指定し、フッターの `Container variant="wide"` を既定（800px）へ変更。独自幅の指定をページから除去 | `src/about/components/AboutPage.tsx` | Container の標準幅（800px）へ揃え、独自幅や旧余白を除去 |
| 3 | セクション spy の固定バーを 800px measure に揃え、リンクを素の `<a>`（独自 hover）から `TextLink` + `[aria-current="location"]` の状態語彙へ移行（DS-4 の PublicNav strip 前例と同じ二チャネル表記: 太ルール + 太ウェイト、色だけに依存しない） | `src/about/components/AboutSectionSpy.tsx` | リンク・アクションの置換、素のリンク・独自ホバー表現の除去 |
| 4 | `/links` の行リンクを素の `<a>`（独自の underline-thickening hover、手書き focus ring 付き）から `TextLink variant="standalone"` へ、空状態の `/contact` ポインタを `TextLink` へ置換。`inlineLinkStyle` を削除 | `src/about/components/LinksPage.tsx` | 同上 |
| 5 | ExperienceCard のタイトルリンクは `cardTitleLinkClassName`（ADR-0022 C-5/C-6 の DS 共有パターン、portfolio index と同一）を維持 | `AboutPage.tsx` | DS-3: 読み物はカード化しない（現状が規約適合のため維持） |

（spacing 正規化 — hairline 区切り行 `3`→`4`、timeline 項目 `5`→`6` — は
PR #1540 として trunk に着地済み。）

### DS-3 §4.4 判定（enclose / not enclose）

`/about` の本文は読み物（prose / list）であり、手組みのカード枠は
存在しない。`ExperienceCard` / `SkillsList` / `CareerTimeline` /
`CurrentSection` / `FutureColumn` はすべて `borderBlockStart` の
hairline separator + 型階層で構成され（C-5: 単純リストは枠でなく
hairline で構成）、§4.4 の anti-cardification 基準を満たす。
enclose が必要な操作ブロック（reactions widget 等）は
`ReactionsWidget` 側が既に `Panel` を所有しており、本 ticket では
不変。`ui:contract:check` 0 violation（432 suppressed / 0 stale）が
規約適合の静的裏付け。

### 維持したもの（既存契約の維持確認）

- 公開情報・URL・セクション構造: `ABOUT_DATA` / `SKILLS` /
  `selectPublishableCareerEntries()` は無変更。セクション順
  （hero → 01–07 → footer）と `id`（`about-section-*`）は不変。
  `src/routes/about.tsx` は head/OGP/JSON-LD 契約ごと無変更。
- a11y: `SkipLink` / `aria-labelledby` / `aria-current` /
  focus ring は primitive 側に統合され維持（むしろ spy / links の
  focus ring が手書きから primitive の契約へ統一された）。
- `PetCompanion`: `petSafeAreaStyle` + `<PetCompanion />` の
  構成と動作は無変更（capture の full スクリーンショットに描画される）。

## 2. 検証コマンドと結果

| Gate | 結果 |
| --- | --- |
| `pnpm exec tsc --noEmit` | exit 0 |
| `pnpm exec biome check`（変更ファイル） | clean |
| `pnpm run ui:contract:check` | 0 violation(s) / 432 suppressed / 0 stale / 0 duplicate group |
| `pnpm run css:check` | exit 0 |
| `pnpm run a11y:reduced-motion:check` | exit 0 |
| `pnpm run a11y:reflow:check` | no violations（spy の nowrap は reflow 契約に抵触するため導入せず） |
| `pnpm exec vitest run src/about` | 6 files / 92 tests pass（既存契約の回帰はすべて無変更で通過。幅契約は capture スクリプトの自動 assert が担保） |
| `pnpm run docs:contamination:check` | clean |
| `pnpm run publication:check` | PASS: 106 public URLs, +0/-0（本 ticket による公開 URL surface の変更なし） |
| `guard check --all` | no violations |
| `pnpm run validate:fast` | 結果は PR 本文に記録 |

## 3. Proof 1 — Before / After スクリーンショットと横スクロール実測

`scripts/capture-dsabout.mjs`（status-only 自動 assert スクリプト）を
追加した。実装ページ（`PublicNav` + `AboutPage`、repo 管轄 snapshot +
experience 2 件の fixture）を `.tmp/` 配下の throwaway harness で
ビルド・ループバック配信し、Playwright Chromium で以下を自動計測する:

- viewport: desktop 1280×900 / mobile 375×812 / 390×844
- appearance: light / dark（`colorScheme` emulation）
- 各組合せで `html` / hero / main / 各 section / footer の
  `scrollWidth <= clientWidth` を実測（1 つでも超過で exit 1）
- `--label=after` のとき、ページ所有の全 `data-container-variant`
  が `default`（800px measure）であることを assert（before の木は
  正当に `wide` を出すため label ゲート）
- フッター chip リンクの hover が ink / underline / border の
  いずれかを step させ、かつ animation を伴わないことを assert
  （DS-2 TextLink 契約）

実行:

```
node scripts/capture-dsabout.mjs --label=before  # base trunk 上で
node scripts/capture-dsabout.mjs --label=after   # 本 branch 上で
```

before は base `9179fe9c4` を専用一時 worktree で実行（共有
チェックアウトには触れない）。

### 実測結果（両 label とも 6 組合せ × 全 region で `scrollWidth <= clientWidth`）

| viewport | light | dark |
| --- | --- | --- |
| desktop 1280×900 | 1280 ≤ 1280 | 1280 ≤ 1280 |
| mobile 390×844 | 390 ≤ 390 | 390 ≤ 390 |
| mobile 375×812 | 375 ≤ 375 | 375 ≤ 375 |

container variant の実測（ページ所有コンテナ、1 run あたり 9 個 = hero + 7 section + footer）:

- before（`9179fe9c4`）: 9 / 9 が `wide`（1024px キャンバス）
- after（本 branch）: 9 / 9 が `default`（800px measure）

生の観測値: `docs/verification/design/issue-1521/ds-about-observations-{before,after}.json`

### スクリーンショット（`docs/verification/design/` 配下、36 枚）

- フルページ: `issue-1521-about-{desktop,mobile,375}-{light,dark}-{before,after}.webp`
- hero 領域: `issue-1521-about-hero-…-{before,after}.webp`
- footer 領域: `issue-1521-about-footer-…-{before,after}.webp`

before = base `9179fe9c4` の描画、after = 本 branch の描画。
desktop では左右の余白が狭まり本文列が 800px に揃うこと、
mobile では gutter が同一ランプ（16/24/32px）に乗ることが
full スクリーンショットで確認できる。

## 4. 受入基準との対応表

| Issue #1521 の要件 | 実装 | 検証 |
| --- | --- | --- |
| `Container` の標準幅（800px）へ揃え、独自幅や旧余白を除去 | 変更 #1 / #2（hero + 7 section + footer + spy が 800px measure に統一、ページ内の `variant="wide"` 指定を削除） | Proof 1 の container variant 実測（before 9/9 `wide` → after 9/9 `default`）+ capture スクリプトの自動 assert |
| リンク・アクションを `Button` / `ControlLink` / `TextLink` へ置換し、素のリンクや独自ホバー表現をなくす | 変更 #3 / #4（spy + links の素の `<a>` と独自 hover を廃止）。`/about` 本体にアクション（Button 形）は存在せず、リンクはすべて `TextLink`（card title は DS 共有パターン `cardTitleLinkClassName`） | `ui:contract:check` 0 violation + capture の hover probe（ink step / animation none） |
| DS-3 の規約に従い不要なカード枠を整理し、読み物としてタイポグラフィ階層を整える | §4.4 判定の結果、カード枠の新設・削除は不要と判断（現装飾が hairline + 型階層で規約適合） | 本記録 §「DS-3 §4.4 判定」+ `ui:contract:check` |
| 既存の公開情報・URL・セクション構造・a11y・`PetCompanion` の動作を維持 | データ・ルート・`id`・landmark は無変更（§「維持したもの」） | `vitest run src/about`（92 tests、既存 assertion はすべて無変更で通過）+ `publication:check` PASS |
| Proof 1: desktop 1280 / mobile 375・390、light/dark の Before/After + `scrollWidth <= clientWidth` 実測 | `scripts/capture-dsabout.mjs` + webp 36 枚 + observations JSON を commit（`.tmp` のみで証明しない） | 本記録 §3 |
| Proof 2: `tsc --noEmit` / `biome check` / `ui:contract:check` / `css:check` / 対象テスト | §2 の表（+ `a11y:reduced-motion:check` / `a11y:reflow:check` / `docs:contamination:check` / `publication:check` / `validate:fast`） | §2 / PR 本文 |
| Proof 3: 受入基準との対応を検証記録に明記 | 本節 | — |
