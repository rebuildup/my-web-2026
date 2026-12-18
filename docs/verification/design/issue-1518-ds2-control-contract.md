# DS-2: ControlLink 昇格とボタン・リンク体系の契約統一 — 検証記録（Issue #1518）

親 Issue: #1484（上流デザインシステム還元 / DAG 1段目）。本 ticket は DS-2
「ControlLink 昇格とボタン・リンク体系の契約統一」の Falsifiable Minimal Proof を
完了させる。

trunk には PR #1485（merge `00ca8beb1`）で ControlLink 昇格・`durations`/`easings`
トークン・`layout-system.md` §C-6 改訂・`quality/ui/contract.json` の `ControlLink`
登録が着地済み。本 ticket はその上で Proof を機械化した（shipped 挙動は変更しない）。

※ rebase 履歴: 着地後に #1534（ADR-0029 — `prefers-reduced-motion` 下でも全
アニメーションを再生する owner policy 反転）が merge されたため、Proof の期待値は
#1534 後の契約（motion parity）で再記録している。

## 1. 役割境界の確定（実装との一致確認）

| primitive | 役割 | 実装 |
| --- | --- | --- |
| `Button` | アクション / CTA（boxed control） | `src/editorial/primitives/controls/Button.tsx` |
| `ControlLink` | アイコン・サムネイル等を含む構造化リンク（anchor） | `src/editorial/primitives/controls/ControlLink.tsx`（#1485 で昇格済み） |
| `TextLink` | 本文インラインリンク（ink + underline） | `src/editorial/primitives/feedback/TextLink.tsx` |
| `ToggleChip` | カタログフィルタのトグルチップ（`aria-pressed`） | `src/editorial/primitives/controls/ToggleChip.tsx` |

正本は `src/editorial/layout-system.md` §C-6（「Controls are primitives」）と
`quality/ui/contract.json` の `primitives.components`（`ControlLink` 登録済み）。
`src/editorial/primitives/type/shared-styles.ts` の `controlMotionClass` /
`focusRing` は `css.raw()` 抽出契約（Panda の静的抽出は import オブジェクトを
追えない — Issue #1512）に従い、単一の needle として参照される。

## 2. Proof 1 — panda cssgen 後の全状態クラスの実在

`pnpm exec panda cssgen` 後の `styled-system/styles.css` に対し、
ControlLink / Button / TextLink が依存する状態ルールを needle 検索で確認
（機械検証は `node scripts/capture-ds2.mjs` に内蔵。欠落があれば exit 1）:

- `controlMotionClass` の 150ms 遷移ステップ
  （`transition: background-color var(--durations-control) ease, color … border-color … transform … box-shadow …`）
- 1px activation press（`transform: translateY(1px)`、`:active` 実装ルール）
- `@keyframes buttonPop` と `.hover\:anim-n_buttonPop:is(:hover, [data-hover])`
  （hover one-shot。#1534 後は motion preference ゲートなしで無条件発火）
- Button variant hover: `.hover\:bg-c_bg.subtle` / `.hover\:bg-c_accent.interactive`
- focus ring: `.focusVisible\:ring-w_2px` / `outline-style_solid` / `ring-c_border.focus`
- TextLink ink: `.hover\:c_text.default` / `.tu-o_0.15em` / `.hover\:bd-c_border.strong`

生成 CSS に 3px 系 outline ルールは存在しない（shipped 宣言は 2px で一貫）。

## 3. Proof 2 — 通常 / reduced motion の実動作・計算値

方法: `vite build` → `vite preview` 相当の loopback 配信（`serveDirectory`）で、
shipped primitive をそのままマウントしたハーネスを Playwright Chromium で
2 コンテキスト（`reducedMotion: 'no-preference'` / `'reduce'`）実測。
生の観測値は `.tmp/ds2-control-contract-observations.json`（capture script の出力）。

#1534（ADR-0029）により motion は無条件で再生され、両コンテキストの計算値は一致
（motion parity）:

| 項目 | no-preference | reduce |
| --- | --- | --- |
| focus-visible | match、`solid 2px` / `border.focus` | 同一 |
| hover one-shot（ControlLink / Button） | `buttonPop` 発火 | 同一（発火） |
| :active press | `translateY(1px)` | 同一 |
| transition duration | `0.15s × 5`（`durations.control`） | 同一（floor なし） |
| transition property | `background-color, color, border-color, transform, box-shadow` | 同一 |
| TextLink ink | underline、hover で ink 変化のみ（animation なし） | 同一 |

capture script は上表を ASSERT し、不一致があれば exit 1 で失敗する
（#1512 型の silent-drop — 生成 CSS から状態ルールが欠けて実挙動と乖離する
欠陥クラス — を機械的に検出する）。

## 4. Proof 3 — ゲート結果

| ゲート | 結果 |
| --- | --- |
| `pnpm run validate:fast` | OK — 73 declared step(s) |
| `pnpm run ui:contract:check` | 0 violation / 432 suppressed / 0 stale |
| `pnpm run css:check` | OK |
| `pnpm run a11y:reduced-motion:check` | OK（#1534 反転後の契約 — preference read / opt-out の禁止を機械検査） |
| `tsc --noEmit` | OK |
| `pnpm exec biome check`（対象契約ファイル + capture script） | OK |
| `pnpm run docs:contamination:check` | clean — 3196 file(s) scanned |
| `tools:provenance:check` | PASS（submodule checkout 後。グローバル git config の `url.*.insteadOf` リライトがある環境では FAIL する既知の環境差 — 空の global config で実行） |

## 5. 再現手順

```bash
pnpm install
pnpm exec panda cssgen
node scripts/capture-ds2.mjs
GIT_CONFIG_GLOBAL=$(mktemp) pnpm run validate:fast
```
