# Issue #1521: `/about` の DS-1〜DS-4 適合検証記録

作成: 2026-12-18 / branch `1521` / base: `release-0-25-0`（`23261ca10`、DS-4 #1539 マージ後）
位置づけ: Issue #1521（`/about` ページのデザインシステム適合）の
Falsifiable Minimal Proof の検証記録。親 Issue #1293 の DS-1〜DS-4 契約に従い、
他 Issue 管轄ファイル（`src/routes/now.tsx` / `src/routes/activity*` / `src/home/now/**`）には触れていない。

## 1. 対象範囲と変更内容

`/about` ページは #1296 / #1297 で `PageHero` / `PageSection` / `SectionHeading`
へ再構成済みであり、DS-1（Container 800px = `sizes.measure`）・DS-2
（`Button` / `ControlLink` / `TextLink` / `Badge` プリミティブ）・DS-3
（カード判定規約 layout-system.md §4.4）の構造要件は既に満たしていた。
本 ticket で残っていた差分は spacing リズムのみで、以下を修正した。

| ファイル | 変更 | 理由 |
| --- | --- | --- |
| `src/about/components/AboutPage.tsx` | `CurrentSection` / `FutureColumn` の `paddingBlockStart: '3'` → `'4'`、`PlanLane` の `paddingBlock: '3'` → `'4'` | hairline 区切り行の上下リズムを spacing スケールの 4（16px）へ揃える（DS-1 spacing 規約） |
| `src/about/components/CareerTimeline.tsx` | `itemStyle` の `paddingBlock: '5'` → `'6'` | timeline 項目の縦リズムを 6（24px）へ揃える |

手組みカード・独自コントロール・生の `<a>` は `/about` 配下に存在せず、
プリミティブ化の対象はなかった（`ui:contract:check` の violation 0 が裏付け）。
`quality/ui/contract.json` の allowlist 追加・変更はなし。

## 2. 検証コマンドと結果

| Gate | 結果 |
| --- | --- |
| `pnpm run ui:contract:check` | 0 violation(s) / 432 suppressed / 0 stale |
| `pnpm run css:check` | exit 0 |
| `pnpm exec tsc --noEmit` | exit 0 |
| `pnpm exec biome check`（変更ファイル） | clean |
| vitest（about 関連スイート） | 92 tests pass |
| `pnpm run validate:fast` | （PR 前に実施。結果は PR 本文に記録） |

## 3. 横スクロール検査（scrollWidth ≤ clientWidth）

ローカル dev server（worktree `1521`、port 4291）で `/about` を
Playwright chromium により計測。viewport × color-scheme の全組合せで
`document.documentElement.scrollWidth === clientWidth` を確認。

| viewport | light | dark |
| --- | --- | --- |
| desktop 1280×900 | 1280 = 1280 | 1280 = 1280 |
| mobile 390×844 | 390 = 390 | 390 = 390 |
| mobile 375×812 | 375 = 375 | 375 = 375 |

## 4. Before / After スクリーンショット

`docs/verification/design/` 配下。`desktop` = 1280×900、`mobile` = 390×844、
`375` = 375×812。変更は spacing のみのため差分は subtle であり、
レイアウト崩れ・横スクロールの非発生を確認するための記録である。

- `issue-1521-about-desktop-{light,dark}-{before,after}.webp`
- `issue-1521-about-mobile-{light,dark}-{before,after}.webp`
- `issue-1521-about-375-{light,dark}-{before,after}.webp`

計 12 枚。
