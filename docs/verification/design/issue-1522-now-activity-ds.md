# /now・/activity の新デザインシステム統一 — 検証記録（Issue #1522）

親 Issue: #1293（DAG 2段目）。本記録は Issue #1522 の Falsifiable Minimal Proof と
共通 Proof（受入基準との対応）を完了させる。

- branch `1522` / PR #1541（base: `release-0-25-0`）
- before 基準: `origin/release-0-25-0` = `23261ca10`（DS-1 #1517 / DS-2 #1518 / DS-3 #1519 / DS-4 #1520 / ADR-0029 #1534 着地後）。作業中に trunk が `34e705229`（#1540 = #1521 /about の spacing 調整 + ledger format）へ進んだため本 branch は rebase 済み。進分は `/about` と ledger format のみで、`/now`・`/activity` の描画には影響しない
- after 基準: 本 branch の実装 commit `ba7c0925c`（以降の commit は本記録・artefact・gate 追記のみ）
- 測定スクリプト: `scripts/capture-ds1522.mjs`（status-only 自動 assert。
  生の観測値は本ディレクトリの `ds1522-observations-before.json` /
  `ds1522-observations-after.json`、スクリーンショット 24 枚は同ディレクトリ）

## 0. 受入基準との対応表

| Issue #1522 の要件 | 実装 | 証跡 |
| --- | --- | --- |
| `Container` の標準幅（800px）へ揃える | `PageSection` / `PageHero` に `containerVariant` prop を追加（既定は従来どおり `"wide"` で既存面は不変）。`/now`・`/activity` は hero・本文セクション・closing band の全 `PageSection` を `containerVariant="default"`（`sizes.measure` = 800px）に統一 | §3 実測（desktop 全 container = 800px / mobile = viewport 幅、variant 全部 `default`）＋ スクリーンショット 24 枚 |
| 見出し・リスト・タイムラインの余白リズムを統一 | 余白は `PageSection` の rhythm（hero/body/closing）と `marginBlockStart: '10'`（= §6 の list/card gap 40px）、行は C-5 の hairline separator、リスト reset は `listResetClassName` に一本化（Timeline の手書き `margin/padding/listStyle` リセットを削除） | §2 変更一覧・スクリーンショット |
| 操作・遷移要素を `Button` / `ControlLink` / `TextLink` へ置換 | `CurrentProjects`（`src/home/now/` — Issue 境界内）のプロジェクト外部リンク・「すべて見る」→ `TextLink variant="standalone"`。`Timeline` の項目タイトルリンク → `TextLink`（外部リンクの `rel`/`target` 契約維持）、カバーリンク → `ControlLink`（内容がメディアのアンカー形状）。closing band の `Button as="a"` は既に DS-2 適合のため無変更 | §2 + `Timeline.test.tsx` / `CurrentProjects.test.tsx` / `now/Page.test.tsx` |
| DS-3 規約（§4.4）: 単純な履歴・近況一覧の過剰なカード化を避け、独立した状態ブロックのみサーフェス化 | populated な時系列・近況一覧は**囲わない**（hairline separator のまま、カード化は 0 件）。サーフェス化したのは状態ブロックのみ: タイムラインの読み取れない状態（`timeline === null`）と空状態を `Panel variant="subtle"` へ（§4.4 判定基準 2: state）。`data-testid="activity-timeline-unavailable"` / `"activity-timeline-empty"` | §4 判定表 + `Timeline.test.tsx` |
| 既存のデータ取得・公開 URL・reduced-motion 契約を維持 | loader / head / canonical / index 契約は `now.tsx`・`activity.tsx` に不変のまま残す（`/now` はページ構成のみ `now/Page.tsx` へ抽出。`getCurrentProjects` の呼び出しと引数は同一）。アニメーション・preference read / opt-out の新設なし | §5 gate 結果（`validate:fast` 内の index/publication/i18n gate + `a11y:reduced-motion:check`） |
| Proof 1: desktop 1280 / mobile 375 / 390 × light / dark の Before / After スクリーンショットと `scrollWidth <= clientWidth` 実測 | `scripts/capture-ds1522.mjs` が 2 route × 3 viewport × 2 scheme = 12 組み合わせ × before/after を自動測定し、横オーバーフロー 0 を assert（失敗時 exit 1） | §3 の表 + `issue-1522/*.png`（24 枚）+ 観測 JSON 2 件 |
| Proof 2: `tsc --noEmit` / `biome check` / `ui:contract:check` / `css:check` / 対象テスト通過 | §5 の gate 表のとおり全 pass | §5 |
| 共通 Proof 3: 第三者レビューに耐える受入基準対応 | 本記録 §0 の対応表 | 本記録 |

## 1. 対象と結論の要約

| 対象ファイル | 判定 | 本 ticket での変更 |
| --- | --- | --- |
| `src/routes/now.tsx` | **要改修** → 実施 | ページ構成を `now/Page.tsx` へ抽出（thin route 化）。loader / head / chrome 契約は不変 |
| `src/routes/now/Page.tsx`（新設） | **要改修** → 実施 | hero + 2 列挙 + closing band の全セクションを 800px 読書メジャーへ |
| `src/routes/activity.tsx` | 既に適合（thin route） | コード変更なし。ページ構成は `activity/Page.tsx` が担当 |
| `src/routes/activity/Page.tsx` | **要改修** → 実施 | hero + chronology + closing band を 800px 読書メジャーへ |
| `src/routes/activity/Timeline.tsx` | **要改修** → 実施 | リンクを `TextLink` / `ControlLink` へ、手組みバッジ周辺の focus ring 手書きを削除（primitive 契約へ）、状態 2 種を `Panel variant="subtle"` へ、リスト reset を `listResetClassName` へ |
| `src/home/now/CurrentProjects.tsx` | **要改修** → 実施 | プロジェクト外部リンク・「すべて見る」を `TextLink variant="standalone"` へ（リンクのアフォーダンスは primitive 契約に一本化、レコード固有 metrics のみ `css()` に残す） |
| `src/editorial/primitives/blocks/PageSection.tsx` | DS-1 の機構補完 → 実施 | `containerVariant` prop 追加（既定 `"wide"`、既存呼び出しの描画は不変）。§5.0 の「ページは自分の幅を決めず、意味で variant を選ぶ」を `PageSection` 経由でも表現できるようにするための追加。本 ticket の対象境界（`src/routes/**`, `src/home/now/**`）に対する**唯一の境界外変更**であり、監督者確認用に PR 本文へ明記済み |
| `src/editorial/primitives/blocks/PageHero.tsx` | 同上 → 実施 | `PageSection` への `containerVariant` 伝播のみ（既定不変） |

## 2. 変更の詳細と根拠

### 2.1 幅（DS-1, layout-system.md §5.0 / §5.1）

- 旧実装（before）: 両ページの全 `PageSection`（`PageHero` 含む）が primitive 既定の
  `Container variant="wide"`（1024px ページキャンバス）で描画されていた。§5.1 の
  「wide = utility / index 面」に対し、`/now`・`/activity` は読書面（列挙・時系列の
  通読が主目的）であり、Issue の正本要件「Container の標準幅（800px）へ揃え」に従い
  `default` を選択した。
- 新設 prop は additive で、既定値は従来の `"wide"`。本 ticket で触れない全ページの
  描画は 1px も変わらない（`Container.test.tsx` / 既存 e2e が担保）。
- トーン面（closing band の `bg.inverse`）と separator の hairline は `PageSection`
  の所有物のため、コンテンツ列が 800px に変わってもフルブリードを維持する。
- `/now` の抽出（`now/Page.tsx`）は `/activity` の thin route + `Page.tsx` パターンと
  同型。`scripts/publication/surface.mjs` の `ROUTE_DIR_INERT_FILES` に申請済み
  （route 化しない inert ファイルとして明示）、landmarks gate の unit 定義
  （`scripts/check-a11y/landmarks/rules.mjs` の `now` unit）に同一 unit の
  colocated module として申請済み。

### 2.2 コントロール（DS-2, ADR-0022 C-6）

| 旧実装 | 新実装 | 根拠 |
| --- | --- | --- |
| `CurrentProjects` のプロジェクト外部リンク・「すべて見る」: 生 `<a>` + 手書き underline / offset / thickness / hover / focus ring | `TextLink variant="standalone"`（list-row アフォーダンス）+ レコード固有 metrics（font size / weight / 矢印）のみ `css()` | C-6「TextLink owns the inline-link affordance」。矢印は引き続き `aria-hidden` の drawn glyph（Issue #823 契約維持、テストで担保） |
| `Timeline` の項目タイトルリンク: 生 `<a>` + 手書き underline / hover thickness | `TextLink`（inline）+ `fontWeight: 600` の overlay のみ | 同上。外部 href の `rel="noopener noreferrer"` / `target="_blank"` は不変（テストで担保）。permalink を持たない項目は素の `<span>` のまま = リンク不可が視覚からも分かる |
| `Timeline` のカバーリンク: 生 `<a>` + 手書き focus ring | `ControlLink`（内容がメディアのアンカー形状）+ `display: block` のみ | ControlLink の doc「an anchor whose CONTENT is not text but media」。focus ring / control motion は primitive 契約 |

### 2.3 サーフェス（DS-3, layout-system.md §4.4）

| ブロック | §4.4 判定 | 表現 |
| --- | --- | --- |
| タイムライン（populated、年 → 月 → 行） | 囲わない（単純な時系列羅列 = C-5） | hairline `borderBottom` separator のまま。**本 ticket でカード化していない** |
| `/now` の 2 つの列挙（named / observed） | 囲わない（単純な一覧 = C-5） | hairline separator + group heading のまま |
| タイムライン読み取り失敗（`timeline === null`） | 状態ブロック（判定基準 2） | `Panel variant="subtle"`（`data-testid="activity-timeline-unavailable"`） |
| タイムライン空状態 / ソース取得失敗 | 状態ブロック（判定基準 2） | `Panel variant="subtle"`（`data-testid="activity-timeline-empty"`） |
| `CurrentProjects` の空状態文 | 状態ブロックに該当するが**本 ticket では触れない** | HOME（#1484 の外観維持契約）と同一コンポーネント・同一文を共有するため。HOME 側の変更は #1293 系の残差として親 Issue へ記録 |

§4.4 の機械的テスト（「カードを whitespace + hairline に置き換えて意味を失わないなら
カードではない」）: 本 ticket が新設したサーフェスは上記 2 つの状態ブロックのみで、
いずれも「populated な一覧とは異なる実行時状態を読ませる」目的を持ち、判定を満たす。

### 2.4 モーション（ADR-0029 / #1534）

新設したアニメーションは 0 件。`ControlLink` の `buttonPop` hover one-shot は
#1534 以降の「無条件再生」契約に従う（preference read / opt-out の新設なし）。
`a11y:reduced-motion:check` が機械検査で確認（§5）。

## 3. Proof 1 — 実測記録（`scripts/capture-ds1522.mjs`）

harness は**実 shipped コンポーネント**（`NowPage` / `ActivityPage` / `PublicNav` +
commit 済み fixture）を最小 TanStack router にマウントし、Playwright Chromium で
`colorScheme` emulation を使って測定する。webfont は自己ホスト版（Issue #876）を読み、
日本語も shipped の書体で描画する。

before 側は `src/routes/now/Page.tsx` が存在しないため、script が base の route
markup を検出してフォールバック構成（PageHero + PageSection + shipped
`CurrentProjects`）で描画する。描画要素はすべて shipped コードであり、差分は
shipped 側の変更をそのまま反映する。

### 3.1 横オーバーフロー（scrollWidth <= clientWidth）と幅

`document` と全 Container（hero + main 配下。共有 `PublicNav` の chrome 用 Container
は DS-4 契約の `wide` のままなので測定対象外）を測定。**before / after とも全 12
組み合わせで横オーバーフロー 0**（例: desktop 1280/1280、mobile-375 375/375、
mobile-390 390/390）。

| route | viewport | before: Container 幅 / variant | after: Container 幅 / variant |
| --- | --- | --- | --- |
| /now | desktop 1280 | **1024px** / wide | **800px** / default |
| /now | mobile 375 | 375px / wide | 375px / default |
| /now | mobile 390 | 390px / wide | 390px / default |
| /activity | desktop 1280 | **1024px** / wide | **800px** / default |
| /activity | mobile 375 | 375px / wide | 375px / default |
| /activity | mobile 390 | 390px / wide | 390px / default |

（各 2 scheme。生値は `ds-now-activity-observations-{before,after}.json`。
before の script 実行は「desktop の 800px 期待」で 14 件 fail する——これが
本 Issue が修正する対象そのものであり、after では全件 pass。）

### 3.2 スクリーンショット

2 route × desktop 1280 / mobile 375 / mobile 390 × light / dark = 12 面の full-page
を before / after で 1 組ずつ、計 24 枚を本ディレクトリに commit（
`now-*.png` / `activity-*.png`、`-before` / `-after` 接尾辞）。after の desktop で
hero・列挙・closing band の左端が 1 本の 800px 列に揃い、closing band のトーン面が
フルブリードを維持していることを目視確認済み。

## 4. Proof 2 — gate 結果

| Gate | 結果 |
| --- | --- |
| `pnpm exec tsc --noEmit` | OK |
| `pnpm exec biome check`（本 ticket の変更ファイル + `format:check` 全リポジトリ） | OK |
| `pnpm run ui:contract:check` | 0 violation(s), 432 suppressed, 0 stale, 0 duplicate group(s) across 384 files |
| `pnpm run css:check` | OK（exit 0） |
| `pnpm run a11y:reduced-motion:check` | clean（preference read / opt-out / autoplay なし） |
| 対象テスト（`vitest run src/routes/now src/routes/activity src/home/now`） | 9 files / 98 tests pass（`now/Page.test.tsx` 新設: 800px 契約・`gh-` 併分・closing Button を pin） |
| `pnpm run docs:contamination:check` | clean（3202 file(s) scanned） |
| `pnpm run validate:fast` | **OK — 73 declared step(s)、exit 0**（submodule checkout 後。`tools:provenance:check` は global git config の `url.*.insteadOf` がある環境では `GIT_CONFIG_GLOBAL=$(mktemp)` で実行する既知の環境差）。途中 1 回、`test/contract/management/clients.test.ts` の「30/min write budget」が負荷下で 1 度だけ flake したが、単体再実行で 8/8 pass を確認（本 ticket の変更と無関係の時間依存テスト） |

既存 gate の追従修正（2 件）:

- `scripts/publication/surface.mjs` — `src/routes/now/Page.tsx` を
  `ROUTE_DIR_INERT_FILES` へ申請（route 化しない inert ファイル。activity/Page.tsx と
  同一の位置づけ）。publication snapshot を `publication:write` で再生成し commit。
- `scripts/check-a11y/landmarks/rules.mjs` — `now` unit の file 群に
  `src/routes/now/**` を追加（h1 / `<main>` は `now/Page.tsx` が描画するため。
  activity unit と同一の考え方）。`deep.test.mjs` 32/32 pass。

trunk 既存の format 不整合の修復（1 件）: `quality/ledgers/closure-ledger.json` は
trunk head `23261ca10`（ledger commit）で JSON format が崩れており、`validate:fast`
の step 1 `format:check` が trunk 単体でも失敗する状態だった。本 branch では
`biome format` による**書式のみ**の修復を含む（内容の変更なし）。同様に
`quality/stale-review.json` の 2 件のレビュー記録は、文言を同一バイトのまま
`src/routes/now.tsx` → `src/routes/now/Page.tsx` へ移動した（レビュー日・判定は
引き継ぐ。`copy:stale:check` review queue empty を確認）。

## 5. 再現手順

```bash
pnpm install && pnpm exec panda cssgen
node scripts/capture-ds1522.mjs --label=after
# before の再現: origin/release-0-25-0 (= 23261ca10) の worktree に本 script を
# コピーし、--label=before で実行（desktop の幅期待で fail するのが正 = 修正対象）
GIT_CONFIG_GLOBAL=$(mktemp) pnpm run validate:fast
```
