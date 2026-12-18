# DS-2: ControlLink 昇格とボタン・リンク体系の契約統一 — 検証記録（Issue #1518）

親 Issue: #1484（上流デザインシステム還元 / DAG 1段目）。本 ticket は DS-2
「ControlLink 昇格とボタン・リンク体系の契約統一」の完了に必要な残作業として、
trunk（`origin/release-0-25-0` head = `00ca8beb1`、PR #1485 マージ済み）上で
Proof（Falsifiable Minimal Proof）を実行し、その結果を記録する。

## 1. 役割境界の確定（実装との一致確認）

対象ファイル境界は Issue 本文のとおり。trunk の実装が規約と一致していることを
機械ゲート（`ui:contract:check` — 0 violation / 432 suppressed / 0 stale）と
`css:check` / `a11y:reduced-motion:check` の全 PASS で確認した。

| primitive | 役割 | 実装 |
| --- | --- | --- |
| `Button` | アクション / CTA（boxed control） | `src/editorial/primitives/controls/Button.tsx` |
| `ControlLink` | アイコン・サムネイル等を含む構造化リンク（anchor） | `src/editorial/primitives/controls/ControlLink.tsx`（#1485 で昇格済み） |
| `TextLink` | 本文インラインリンク（ink + underline） | `src/editorial/primitives/feedback/TextLink.tsx` |
| `ToggleChip` | カタログフィルタのトグルチップ（`aria-pressed`） | `src/editorial/primitives/controls/ToggleChip.tsx` |

正本は `src/editorial/layout-system.md` §C-6（「Controls are primitives」）と
`quality/ui/contract.json` の `primitives.components`（`ControlLink` 登録済み、
#1485 で着地）。

## 2. Proof 1 — panda cssgen 後の全状態クラスの実在

`pnpm exec panda cssgen`（= `pnpm install` の prepare で codegen 済み）後の
`styled-system/styles.css` に対し、ControlLink / Button / TextLink が
依存する状態ルールを needle 検索で確認:

- `controlMotionClass` の 150ms 遷移ステップ
  （`transition: background-color var(--durations-control) ease, color … border-color … transform … box-shadow …`）
- 1px activation press（`transform: translateY(1px)`、`:active` 実装ルール）
- `@keyframes buttonPop` と `.motionSafe\:hover\:anim-n_buttonPop`（motion-safe ゲート付き hover one-shot）
- `focusVisible:ring-w_2px` / `outline-style_solid` / `ring-c_border.focus`（focus ring）
- `.motionReduce\:hover\:bg-c_bg.subtle` / `bg-c_accent.interactive`（variant の reduced-motion hover）
- TextLink の ink（`.hover\:c_text\.default`、`.tu-o_0\.15em`、`.hover\:bd-c_border\.strong`）

機械検証は `node scripts/capture-ds2.mjs` に内蔵
（生成 CSS とハーネス配信 CSS の両面で needle を assert し、欠落があれば exit 1）。

## 3. Proof 2 — 通常 / reduced motion の実動作・計算値

方法: `vite build` → `vite preview` で配信した本物のページを Playwright
Chromium で 2 コンテキスト（`reducedMotion: 'no-preference'` / `'reduce'`）で
計測。対象は実装 primitive をそのまま使う要素（harness は
`scripts/capture-ds2.mjs` が生成）。

| 項目 | no-preference | reduce |
| --- | --- | --- |
| focus-visible | match、outline `solid 2px` / `border.focus` | match、outline `solid 2px` / `border.focus`（Chromium の UA フォーカスリングが太まる場合がある — 下記注記） |
| hover one-shot | `buttonPop` 200ms ease-out（motionSafe ゲート） | 発火しない（`animation-name: none`、resting markup が reduced markup） |
| hover フォールバック（ControlLink） | opacity 1 | opacity 0.8（`_motionReduce._hover`） |
| :active press | `translateY(1px)`（150ms 遷移） | `translateY(1px)`（`1e-05s` floor で即時） |
| transition duration | `0.15s × 5`（`durations.control`） | `1e-05s`（universal floor、`src/styles.css` reduce ブロック） |

**注記**: `prefers-reduced-motion: reduce` 下では Chromium の UA がフォーカスリングを
太く描画する（3px）。製品 CSS 側の宣言は `focusVisible:ring-w_2px`（2px）で
一貫しており、生成 CSS にも 3px のルールは存在しない。UA 挙動であり
shipped CSS の契約は守られている。

## 4. Proof 3 — ゲート結果

| ゲート | 結果 |
| --- | --- |
| `pnpm run validate:fast` | OK — 73 declared step(s) |
| `pnpm run ui:contract:check` | 0 violation / 432 suppressed / 0 stale |
| `pnpm run css:check` | OK |
| `pnpm run a11y:reduced-motion:check` | OK（per-component opt-out + universal floor + no autoplaying media） |
| `tsc --noEmit` | OK |
| `pnpm exec biome check src/editorial scripts/capture-ds2.mjs` | OK |
| `pnpm run docs:contamination:check` | clean — 3195 file(s) scanned |
| `tools:provenance:check` | PASS（グローバル git config の `url.*.insteadOf` リライトを除外した環境で実行。submodule pin 15/15 pass） |

## 5. 再現手順

```bash
pnpm install
pnpm exec panda cssgen          # Proof 1 の生成 CSS
node scripts/capture-ds2.mjs   # Proof 2（.tmp/ds2-control-contract-observations.json に記録）
pnpm run validate:fast          # Proof 3（GIT_CONFIG_GLOBAL を空に置き換えた環境で provenance も PASS）
```
