# 構成契約の是正 — C-8 の撤回、C-1 / C-3 / C-4 の主語の同期（#1105 / #1107 / #1551）

v0.26.3 本番の owner 再監査（#1551、2026-12-24）は #1105 / #1107 に
「あらゆる構図を `PageSection` / `Panel` / `Grid` へ強制する規則」「一覧の
無条件 `slice` / `limit`」を廃止し、実際の退行だけを検出するよう求めた。
この記録は、**規範そのものが実害を生んでいた 4 点**（C-8 / C-1 / C-3 / C-4）
を是正した結果である。

## 1. 何が壊れていたか

| 条文 | 機械検査の内容 | 実害 |
| --- | --- | --- |
| C-8 | `.map(` の近傍に `slice` / `limit` / `Disclosure` / 専用 route への link のいずれかがあること | 合格させるには**データを隠す**のが最短経路。`href` を 1 つ置けば「curation 済み」と判定される。allowlist が 28 件まで育ち、ページの情報量を checker が決めていた |
| C-1（データ側） | `quality/ui/contract.json` の `jsxPatterns[].note` が「raw `<section>` は `PageSection` でなければならない」と読める | 検出器は既に「section-level の面決定をした `<section>`」だけを見ていた（`src/routes/index.tsx` は `PageSection` を使わない plain `<section>` のページグリッド — #1632）。**規範データと実装が食い違い**、次に読む人が要素の抽象化を強制する方向へ戻る余地があった |
| C-3 | `surface + block padding` を持つ style object を section 面とみなす | カードと帯を区別できないため、正当な component surface がすべて allowlist 行きになった（`sectionAllowlist` 32 件） |
| C-4 | `gridTemplateColumns` 等を editorial と allowlist 以外で禁止 | bespoke な track 列は競合座標系ではない（`gridAllowlist` 23 件）。実退行 #1657 は「measure から gutter をもう一度引く」型で、この規則では捕まらない |

## 2. 変えたもの

- `quality/ui/contract.json`
  - `clauses.C-8` を削除、`enumerationAllowlist`（28 件）を削除。
  - `contract.notes` に撤回理由を記録（"RETIRED (2026-12-24 owner re-audit …)"）。
  - `clauses.C-1.detection.jsxPatterns[0].note` を実装の実態（面決定のみ）へ同期。
  - `clauses.C-5.rationale` から C-8 への依存記述を削除。
- `scripts/check-ui/contract.mjs`: C-8 の定数・検出ブロック・allowlist キー・条文集約から C-8 を削除（`C-1 … C-7`）。
- `scripts/check-ui/contract.test.mjs`: 条文集約を C-1…C-7 に。**撤回が戻らないためのテスト**を追加（`clauses['C-8']` 不在・`enumerationAllowlist` 不在・`notes` に RETIRED 記録）。
- `src/editorial/layout-system.md`: §2 の条文集約を C-1…C-7 に。### C-8 を「Retired」節に書き換え（撤回理由を履歴として保持）。§C-5 / §9 / §11 の C-8 依存を実画面判断へ。
- `docs/adr/ADR-0022-…md`: §2.2.1「2026-12-24 再監査による改訂（本節が §2.2 を上書きする）」を追加。**条文の原文は履歴として残し**、二重正本にしないことを明記。§5.1 の条文集約も更新。
- `docs/adr/ADR-0023-…md` / `docs/runbook/review/ui-visual.md` / `docs/visual/composition-principles.md` / `docs/visual/site-concept-2026.md`: 条文集約と C-8 参照を追随。
- `src/home/ExploreSection.tsx`: 上限値は残すが、根拠を「C-8 の要求」から「この section が自分で宣言する設計判断」へ（コードは変えない）。

### C-3 / C-4 の新しい主語

- **C-3 `section-band-owner`**: 同じ style object が「surface」+「viewport に
  跨る（`width: 100%` / `minWidth: 100vw` / `gridColumn: 1 / -1`）」+
  「block rhythm」の 3 つを満たすときだけ帯とみなす。component surface の
  可否は §4.4、色は C-2。
- **C-4 `content-coordinate-owner`**: `maxWidth` / `width` / `minWidth` /
  `gridTemplateColumns` / inline padding の値に `--gutter` / `sizes.measure`
  / `measure-fluid` を含む式（＝座標式の再記述）を、`editorial` と参照 Home
  (`src/routes/index.tsx` — 条項内の `ownerPaths`) 以外で禁止する。
  **allowlist は作らない**（第 2 の座標系は債務ではなく欠陥）。
  grid の組み方自体は制約しない。

## 3. 効果（同じ tree で実測）

| 指標 | 変更前 | 変更後 |
| --- | --- | --- |
| allowlist エントリ総数 | 105 | **46**（C-8 28 件 / 規約縮小 31 件を撤去） |
| suppressed violation 署名 | 386 | **217**（−169） |
| 条文集約 | C-1〜C-8 | C-1〜C-7（C-3 / C-4 は主語を差し替え） |
| `ui:contract:check` | 0 violation / 0 stale / 0 duplicate | 同左（規範を緩めたのではなく、規範のうち実害のあった条項を外した） |
| fixture 検証 | 各条文の検出のみ | 違反 fixture で C-1〜C-6 を検出、**C-4 は allowlist で免除できないこと**も検証 |

`enumerationAllowlist` の 28 件は「ページが合格できなかった記録」であり、
削除は債務の踏み倒しではなく、**その債務を数えていた規則自体の撤回**である
（同じ情報量が #1657 / #1556 / #1560 / #1321 の実画面で判断される）。

## 4. 検証

- `node scripts/check-ui/contract.mjs` — 0 violation / 217 suppressed / 0 stale / 0 duplicate
- `node --test scripts/check-ui/contract.test.mjs` — 7 pass（撤回ガード・C-4 非免除ガードを含む）
- `pnpm run validate:fast` — 75/75
- `npx tsc --noEmit` — clean

## 5. 残り

- allowlist 46 件のうち、規範撤回で不要になったものを更に削る（#1108 / #1109 の残債）。
- C-1 の `sectionAllowlist` は実画面レビュー（`docs/runbook/review/ui-visual.md`）と
  重複する項目を含む。レビュー側で判断できるものを機械検査から外す余地がある。
