# DS-3: カード・サーフェス使い分け規約の Home 基準検証記録（Issue #1519）

作成: 2026-12-17 / branch `1519` / PR #1527（base: `release-0-25-0`）
位置づけ: Issue #1519（DS-3）の Falsifiable Minimal Proof のうち、
「Home の既存サーフェス（`ReactionsWidget` 等）が新規約に無矛盾で適合すること」の検証記録。
親 Issue #1484 の収束条件（規約と実装の正本を一致させる / Home の外観維持）に従う。

## 1. 確定した規約（layout-system.md §4.4 ↔ quality/ui/contract.json の 1対1 整合）

新規約は `src/editorial/layout-system.md` §4.4「When to enclose — the card decision rule」に
明文化した。機械可読側は `quality/ui/contract.json` の notes（`contract.notes` /
`primitives.notes`）と C-5 の summary / rationale が §4.4 を 1対1 で参照する。

| 規約の項目 | layout-system.md の場所 | contract.json の場所 |
| --- | --- | --- |
| カードの判定規約（interaction / state / classification / elevation） | §4.4「Anti-cardification criteria」1–4 | `contract.notes` DS-3 エントリ |
| 囲う対象（ウィジェット / 操作塊 / 状態ブロック）と表現 | §4.4「Enclose」表 | `contract.notes` DS-3 エントリ + `primitives.notes` DS-3 エントリ |
| 囲わない対象（読み物 / セクション区切り / 単純羅列） | §4.4「Never enclose」表 | C-5 `summary` / `rationale` |
| カードは Panel に一本化（手組み card div は許可しない） | §4.4「Both are Panel variants — a page never hand-assembles…」 | `primitives.notes` DS-3 エントリ |
| 手組みカードを allowlist で救済しない | §4.4（C-6 と同一 logic の明示） | `contract.notes` DS-3 エントリ（「deliberately NO allowlist」） |
| 入れ子 1 段階制限 | §4.4「One nesting level」 | （§4.4 参照。機械検出対象外であり notes からも単一の正本 §4.4 へのみリンク） |
| 同一カード反復の review finding | §4.4「Mechanical test」末尾 | C-5 `rationale` |
| 公開サーフェス PR の事前チェック項目 | §11 チェックリスト 9（§4.4 判定規約の全カード適合） | —（prose 側のチェックリスト） |

矛盾や形骸化した allowlist は残していない。本 ticket で allowlist は 1 行も増えておらず、
`ui:contract:check` の stale-check（0 stale / 432 suppressed / 0 violation）がそれを機械的に裏付ける。

## 2. サーフェス primitive の導入（最小限）

新規ブロック primitive のファイル追加は不要と判断し、既存 `Panel`
（`src/editorial/primitives/feedback/Panel.tsx`）に DS-3 語彙を任意 prop として追加した。

- `frame?: boolean` — `border.subtle` の 1px hairline。§4.4 の「囲う」表現の枠。
- `float?: boolean` — `controlFloat` 由来の静的な resting 影のみ
  （`shared-styles.ts` 新規 `cardFloatClass`。hover/active の応答 steps は持たない。
  影値は `controlFloatClass` の base と byte-identical で、Panda の生成 CSS 上は
  同一 hash class に畳まれる = 二重の正本にならない）。
- 既存呼び出しはデフォルト `false` で挙動不変（diff は Panel 内閉包）。

## 3. Home 既存サーフェスの無矛盾検証

検証対象: `src/routes/index.tsx` と `src/home/**`（本 ticket では未変更）。
基準: rebase 後 head `dc8fe15e6`（base `origin/release-0-25-0` = `4bfcea781`）。

### 3.1 ReactionsWidget（`src/home/reactions/widget.tsx`）

- **コンテナ**（`widget.tsx` L871–881 付近）: `backgroundColor: 'bg.surface'` +
  `borderWidth: 1px` + `borderColor: 'border.subtle'` + `borderRadius: 'lg'` +
  `padding: '6'`。これは `Panel variant="surface" padding="6" radius="lg" frame`
  と**トークン単位で同一の表現**である。§4.4 の判定基準 1
  （interaction — 訪問者が操作するインタラクティブなウィジェット）を満たす正当なカード。
  `float` はコンテナにはなく、§4.4 の「必要に応じた float 影」の「なし」側で無矛盾。
- **コンテナが手組み（`css({...})` 直書き）である点**: §4.4 の「cards are always
  through `Panel`」は消費ページ向けの forward ルールであり、このウィジェットは
  親 Issue #1484 が基準とした Home 実装（ハーベスト源）そのものである。本 ticket の
  対象ファイル境界（`layout-system.md` / `primitives/` / `contract.json`）に
  `src/home` は含まれず、#1484 の「Home の外観維持」要件上、本 ticket で Home を
  書き換えることはしない。表現が Panel カード語彙とトークン一致しているため
  規約との矛盾はなく、`Panel frame` への機械的移行（視覚差 0 の置換）を
  #1293（全ページ調整）の下流作業としてここに記録する。allowlist には登録しない
  （契約 gate に hand-assembled card の検出条項は新設しておらず、
  「allowlist で救済しない」方針と整合）。
- **ReactionChip / AddReactionButton**（`REACTION_CONTROL_CHROME`）: `bg.surface` +
  hairline + `controlFloat` resting 影 + hover/active + 150ms transition。
  §4.4 の「Compact controls inside a card are controls, not cards」の例外側 =
  C-6 の control 語彙であり、カードとは扱わない。無矛盾。
- **空状態**（「まだ反応はありません」）: ウィジェットカード内の plain text
  （`noteMonoSm`）。箱を足さず、§4.4 の one-nesting-level 制限も遵守。

### 3.2 その他の Home サーフェス

| 箇所 | 表現 | §4.4 判定 |
| --- | --- | --- |
| `src/home/ExploreSection.tsx` | `Panel`（`field.*` / `subtle` variant）を Grid+Panel 反復 | 判定基準 3（classification）。C-5 が許す Grid+Panel 反復の正規形。無矛盾 |
| `src/home/now/CurrentProjects.tsx` の「前回の表示から更新」chip | `bg.surface` + `radius full` の inline chip | コントロール（§4.4 の例外側）。カードではない。無矛盾 |
| `src/home/guide/VisitTrail.tsx` の trail link | `border.subtle` hairline の chip | コントロール語彙。無矛盾 |
| `src/home/status/incident-list.tsx` / `src/home/privacy/notice.tsx` / `src/home/chrome/composer.tsx` / `src/home/now/CurrentProjects.tsx` の区切り | `borderBlockStart` / `borderLeft` の hairline（`border.subtle`） | 「囲わない」側の構造化（hairline 区切り）。無矛盾 |
| `src/home/hero.tsx` | `borderTop` hairline | セクション区切り = 「囲わない」。無矛盾 |
| `src/routes/index.tsx` の作品サムネイル枠（`data-work-frame`） | 作品素材のアートディレクション（画像の枠） | UI カードではなく素材表現。§4.4 の対象外（#1484 がページ固有として残す領域）。無矛盾 |

結論: Home の既存サーフェスは、新規約 §4.4 に対して**矛盾なし**。
「囲う」はすべて interaction / state / classification のいずれかを根拠を持ち、
「囲わない」は whitespace・typography・hairline で構造化されている。

## 4. 検証コマンドと結果

基準: worktree `/home/basic/work/my-web-2026-i1519`、base `origin/release-0-25-0` = `25ba1e8fd`、branch `1519` 先頭（本記録を含む 2 commit）。

| Gate | 結果 |
| --- | --- |
| `pnpm run docs:contamination:check` | clean（3186 file scan） |
| `pnpm run ui:contract:check` | 0 violation(s), 432 suppressed, 0 stale across 383 files |
| `pnpm run css:check` | exit 0（`panda cssgen` 生成 CSS に `cardFloatClass` / `panelFrameClass` の宣言が抽出済みであることを確認 — silent-drop なし） |
| `pnpm exec biome check src/editorial/` | 120 files, no fixes applied（format:check / lint:check も全リポジトリで exit 0） |
| `pnpm exec tsc --noEmit`（= `pnpm run typecheck`） | exit 0 |
| `pnpm run validate:fast` | **全 73 step 通過（exit 0）**。初回記録時（分岐直後の古い base `4bfcea781`）は step 21 `release:assets:check` が失敗していたが、これは release cut commit が `release-assets/portfolio/0.25.0/` を staging していなかったことによる**分岐時点の一時的問題**であり、trunk 既存の問題ではなかった。上流 `25ba1e8fd`（stage 0.25.0 portfolio release assets）で解消済みで、rebase 後は failure なし。初回記録の「trunk 既存の失敗」という記述は訂正する |

補記（ローカル sandbox のみの環境差）: このサンドボックスの global git config には
`url.https://github.com/.insteadof`（`git@github.com:` → https の認証 shim）が入っており、
`tools:provenance:check` は rewrite の存在そのものを fail 条件とするため、shim が有効な
状態では step 29 で失敗する。submodule pin 自体は rewrite の有無に関わらず
15/15 pass（0 warn / 0 fail）であり、shim を分離した effective config
（= URL rewrite のない CI runner と同条件）では `validate:fast` 全 73 step が通過する。
実装変更に起因する失敗は存在しない。

## 5. 下流への引き渡し

- #1521–#1526（各ページ改修）は §4.4 の判定基準 1–4 と「Mechanical test」
  （whitespace + hairline 1 本で意味を損なわないならカードにしない）に従う。
- ReactionsWidget コンテナの `Panel frame` への機械的移行（視覚差 0）は
  #1293 の全ページ調整で実施する。
