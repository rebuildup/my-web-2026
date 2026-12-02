# v35 Proof — プロフィール全体のタイポグラフィスケール再設計（Issue #1393 / PR #1441）

- **設計正本**: `docs/visual/github-profile-readme.md` §29.21
- **対象ブランチ**: `1393m` → `1439`（Release PR #1432）
- **レンダリング**: `scripts/render-github-profile-typography.mjs` — コミット済み fixture データを同一 zoom（SVG px 1:1）でラスタライズし、4 surface を同一スタックへ合成。単体 SVG ではなく**全プロフィール**を比較対象とする。
- **承認状態**: **視覚受入（#1393）・正式公開（PR #1432）ともに人間の明示承認待ち**。

---

## 1. 同一データ・同一倍率による方式比較

すべて同一 fixture（`currentStreak: 204` / `totalContributions: 35239`）・同一倍率で描画。各案の `type-scale.json` が実際に使われたスケールを証明する。

| 案 | 数値 / 名義 | Desktop Dark スタック | 評価 |
|---|---|---|---|
| 現行 | 50/30px・800/800 | [current](./options/current/stacks/desktop-dark.png) | 数値が面を支配。名義・セクション見出しとの階層が破綻。 |
| A（抑制的最小） | 32/32px・800/800 | [option-a](./options/option-a-numbers-equal/stacks/desktop-dark.png) | 数値と名義が同格で、まだ数値主導。 |
| **採用** | **28/32px・700/800** | [adopted](./options/adopted/stacks/desktop-dark.png) | 名義が主役、数値は計器として残り、単位・バーとの関係が自然。 |
| C（過小） | 24/32px・700/800 | [option-c](./options/option-c-numbers-demoted/stacks/desktop-dark.png) | 数値がセクション見出しと同格になり計器として弱い。 |

各案のスケール実測: [current](./options/current/type-scale.json) / [A](./options/option-a-numbers-equal/type-scale.json) / [採用](./options/adopted/type-scale.json) / [C](./options/option-c-numbers-demoted/type-scale.json)。

## 2. 採用案の全プロフィール静止画

| バリアント | 静止画 |
|---|---|
| Desktop / Dark | [desktop-dark.png](./options/adopted/stacks/desktop-dark.png) |
| Desktop / Light | [desktop-light.png](./options/adopted/stacks/desktop-light.png) |
| Mobile / Dark | [mobile-dark.png](./options/adopted/stacks/mobile-dark.png) |
| Mobile / Light | [mobile-light.png](./options/adopted/stacks/mobile-light.png) |

- 合成条件: padding 16px / gap 10px / surface 順 identity → vitals → top-langs → activity-map。寸法は Desktop 832×874、Mobile 432×1150（fixture の activity 4 行）。
- 個別 surface の SVG は [`options/adopted/svgs/`](./options/adopted/svgs/) に保存。

## 3. 桁数変化の非退行

同一 zoom・同一スタック条件で数値のみを差し替えて描画。

| ケース | 入力 | Desktop Dark | Mobile Dark | 結果 |
|---|---|---|---|---|
| baseline | 204 / 35,239 | [画像](./options/adopted/stacks/desktop-dark.png) | [画像](./options/adopted/stacks/mobile-dark.png) | 基準 |
| 少桁 | 7 / 999 | [画像](./digit-variants/digits-short/stacks/desktop-dark.png) | [画像](./digit-variants/digits-short/stacks/mobile-dark.png) | 単位との結合・キャプションとの間隔を維持 |
| 多桁 | 1,234 / 1,234,567（表示 `1.2M`） | [画像](./digit-variants/digits-long/stacks/desktop-dark.png) | [画像](./digit-variants/digits-long/stacks/mobile-dark.png) | 衝突・クリッピングなし |

全ケースでスタック寸法は Desktop 832×874 / Mobile 432×1150 のまま（[manifest](./digit-variants/digits-long/manifest.json)）。`heroValue` の桁圧縮により 1M 以上は `1.2M` として表示され、それ以上の桁増でも不変。

## 4. トークン体系と実装の対応

| 役割 | 段 | Desktop / Mobile | weight | track | tabular |
|---|---|---|---|---|---|
| `caption` / `label` / `kicker` | T0 | 12 / 13 | 400 / 500 / 700 | 0 / kicker +1.2 | — |
| `body` / `strong` / `data` / `title` | T1 | 14 / 15 | 400 / 700 / 600 / 700 | 0 / title +1.2 | `data` |
| `detail` / `surface` / `unit` | T2 | 16 / 16 | 700 / 700 / 500 | -0.1 / surface +0.6 | `detail` |
| `stat` | T3 | 20 / 19 | 700 | -0.2 | ✓ |
| `display` / `rankGrade` | T4 | 24 / 22 | 700 | -0.3 / display +1.2 | — |
| `heroNum` | T5 | 28 / 26 | 700 | -0.5 | ✓ |
| `hero`（本人名） | T6 | 32 / 29 | 800 | -0.6 | — |

廃止した実装側上書き: `heroLs`（-1.2 / -0.9）、`heroNumWidth` の専用幅テーブル、`gaugeLabel` の既定 `ls: 1.2` と各所の `ls: 1.1 / 1.0 / 1.2`、炎の直書き 30/24px。現在 `bands.ts` に `ls:` は存在しない。

## 5. 検証結果

| 検証 | 結果 |
|---|---|
| `pnpm exec vitest run`（全体） | **248 files / 3934 passed**（1 expected fail / 1 skipped） |
| `pnpm exec vitest run src/http/github-profile/design.test.ts src/http/github-profile/bands.test.ts` | **2 files / 58 passed** |
| `node --test scripts/check-github-profile-typography.test.mjs` | **2/2 pass**（`ls:` / 第2幅テーブル / 旧 50px の残存ゼロ） |
| `node scripts/capture-github-profile-motion.mjs --check` | **16/16 PASS**、全バリアント `docReduce=0` |
| `node scripts/audit-github-profile-motion-frames.mjs` | `TOTAL issues=0` |
| `node scripts/check-reduced-motion.mjs` | OK |
| `pnpm run typecheck` / `format:check` / `lint:check` / `architecture:check` / `docs:contamination:check` | 全 PASS |

v34 の Discord 状態表示・Rank 値・データ値・局所アンビエントモーションは不変。寸法は上限として維持し、空白確保のための固定は行っていない。

---

## 6. 着手時の Skill 正式公開版確認

- `gh release list --repo rebuildup/aude-skills`: 最新 **v0.15.0**（2026-12-01）。`skills-lock.json` は `debug-execution` を v0.15.0、先行チケットの同期で `resource-efficiency` / `skill-selection` を v0.14.2 固定済み。`github-delivery` / `quality-gate` / `sandbox-runtime` は AGENTS.md §10 の意図的 fork のため blanket sync せず、本件に関わる未適用更新なし。
- `gh release list --repo rebuildup/design-skills`: 最新 **v0.7.1**（2026-11-27）。`motion-*` / `visual-review` / `reduced-motion-design` 等は v0.7.1 固定済み。`motion-system` の v0.3.0 pin は上流 v0.3.0 と v0.7.1 の `SKILL.md` がバイト同一で、ローカル版が `interaction-state` 相互参照のみを削除した fork であることを確認し据置。

---

※ 本 Proof は自律検証の記録であり、#1393 の人間視覚受入および PR #1432 の正式公開の代替ではない。
