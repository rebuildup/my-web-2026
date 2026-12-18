# Issue #1524 — 導線・依頼系 3 ページ（/contact・/commission・/links）の新デザインシステム統一 — 検証記録

親 Issue: #1293（DAG 2段目）。DS-1 #1517 / DS-2 #1518 / DS-3 #1519 / DS-4 #1520 が
対象 release trunk にマージ済みであることを前提に、3 ページのコンテンツ幅・
ボタン/リンク・カード/サーフェス・余白リズムを Home 由来の新デザインシステムへ
統一した。

- branch `1524` / base: `origin/release-0-25-0` = `23261ca10`
- before 基準: 同 commit の 3 ページ（DS 系列 #1517–#1520 は 3 route を未改変 —
  `git log d023e6399..HEAD -- src/routes/{contact,commission,links}.tsx` が空であることで確認）
- after 基準: 本 branch head
- 測定スクリプト: `scripts/capture-1524.mjs`（status-only の自動 assert。
  生の観測値は本ディレクトリの `route-surface-observations-{before,after}.json`）

## 1. 対象と結論の要約

| 対象 | 判定 | 本 ticket での変更 |
| --- | --- | --- |
| `src/routes/contact.tsx` | 要改修 → 実施 | ReactionsWidget（連絡導線）を収め先の `Container` へ移動（§2） |
| `src/contact/page.tsx` | 要改修 → 実施 | channel 一覧セクションの読書測度を `Container` default（800px）へ。外部 URL 行を `TextLink` standalone へ（§3） |
| `src/contact/commission/page.tsx` | 要改修 → 実施 | 6 セクションの子要素を `Container` default（800px）へ。software 在庫を 4 列 → 2 列へ（§4） |
| `src/about/components/LinksPage.tsx` | 要改修 → 実施 | グループ行を `Container` default（800px）へ。外部 URL 行を `TextLink` standalone へ（§5） |
| `src/routes/commission.tsx` / `src/routes/links.tsx` | 既に適合 | コード変更なし。thin route（framework contract + 共通 chrome の明示マウント）のまま |

`PageHero` / `PageSection` / `SectionHeading` / `Panel` / `Split` / `Stack` 経由で
既に新体系に乗っていた構成は本 ticket で触れず、残差は「読書測度が 1024px キャンバス
のまま」「外部 URL 行が手書き `<a>`」「ReactionsWidget がグリッド外に素置き」の
3 点だった。これを潰したのが本 ticket の本体である。

route file が境界の正本（Issue 境界: 3 route）。page composition（`src/contact/`
`src/about/components/`）はその面自身の責務であり、#1521（`src/about/`）と同様、
要件を満たすために同じ面の実装へ 1 レベル深く触れる。page 側の変更は §1 の表に
対応付けて記録する。

## 2. ReactionsWidget の収め先（/contact, 連絡導線）

- 旧実装: widget を route が裸でレンダリング — 「Reactions disabled in this
  environment.」の 1 行がビューポート端（x=0）で全幅に素置きだった
  （before 実測: `reactions-line x=0 w=1280`）。
- 新実装: 閉じ帯の `Container`（default = `sizes.measure`）内に移動。privacy
  pointer が後続する順序と `bare` の 1 行扱いは不変（about の `footerExtras`
  と同型 — widget → notice の順）。
- widget 自身の card 実装（`bg.surface` + hairline + picker）は DS-2 / §4.4 の
  管轄であり、本 ticket では触れない。

## 3. /contact — channel 一覧の読書測度と外部 URL 行

- 幅: `PageSection` の内部 `Container variant="wide"`（1024px セクション
  キャンバス）に対し、行リスト = 読書コンテンツのため子要素を `Container`
  default（800px）へ。セクションの tone 帯はページ幅を保ったまま跨ぐ
  （layout-system.md §5.0 — ページは意味で variant を選ぶ）。
- 外部 URL 行: 旧 = 生 `<a>` に underline / thickness / hover / focus を手書き
  → 新 = `TextLink variant="standalone"`（DS-2 C-6）。ink + underline + hover
  ink step + focus ring は primitive の契約に一本化。`data-testid`
  "contact-channel-link"、`target="_blank"` + `rel="noopener noreferrer"`、
  `<wbr>` による URL 分割（#300）と `→` の離脱記号は不変。
  `overflow-wrap: break-word` は縮む flex item へ移動し、375px での
  折返し挙動を維持。
- audit-due / empty state は `Panel`（state block — §4.4 の判定規約で card を
  得る）のまま。

## 4. /commission — 読書測度と情報密度

- 幅: 同 §3 — 6 セクションの子要素を `Container` default へ。tone 帯はページ幅を保つ。
- 密度: software 在庫の `Grid columns={4}` は 800px 測度では 1 列 ~166px となり、
  均質カードグリッドの逆説（layout-system.md §4.4）を再現するため 2 列へ。
  services の 2 列グリッドと process / requirements / contact の
  `Panel`+hairline 構成は不変。

## 5. /links — directory 行の読書測度と外部 URL 行

- 幅: 同 §3 — グループ行を `Container` default へ。tone 帯はページ幅を保つ。
- 外部 URL 行: 同 §3 — `TextLink variant="standalone"` へ。`word-break:
  break-all` を縮む flex item へ移動し、375px での折返し（#1163 系）を維持。

## 6. Proof 1 — Before / After スクリーンショットと実測

`docs/verification/design/issue-1524/` 配下に before / after を commit した
（撮影条件: desktop 1280×900 / mobile 375×812 / mobile 390×844 × light / dark、
`deviceScaleFactor: 2`、自己ホスト webfont 読込済み、`pnpm run dev` 実測。
before = `23261ca10` を実サーブした同条件ハーネス。analytics consent panel は
固定オーバーレイのため全ページ capture に重なる — panel 自身の同意ボタンで
訪問者が可能な形で同意したコンテキストで撮影し、表面そのものを証跡にした
（PR #1543 レビュー指摘への対応）。観測 JSON のスキーマは commit 済み
`scripts/capture-1524.mjs` の出力（`route` / `viewport` / `colorScheme` /
`scrollWidth` / `clientWidth` / `overflow`）に一致）。

| ファイル群 | 内容 |
| --- | --- |
| `{contact,commission,links}-{desktop,mobile-375,mobile-390}-{light,dark}.webp` | ページ全体（PublicNav + PageHero / PageSection + 共通フッター） |
| `route-surface-observations-{before,after}.json` | `scripts/capture-1524.mjs` の生の観測値（route × viewport × appearance の 18 組） |

`scrollWidth <= clientWidth` 実測（`scripts/capture-1524.mjs`、18/18 組が
before・after とも overflow なし — 本 ticket の幅変更は測度の置換であり、
overflow 契約の強化ではない）:

```
before: contact/commission/links × desktop/mobile-375/mobile-390 × light/dark — 18/18 ok
after:  同 — 18/18 ok
```

## 7. Proof 2 — gates

| Gate | 結果 |
| --- | --- |
| `tsc --noEmit` | 通過 |
| `biome check`（対象 3 面を含む全ファイル） | 通過（format:check 含む） |
| `ui:contract:check` | 通過（0 violation / 432 suppressed / 0 stale） |
| `css:check` | 通過 |
| `a11y:reduced-motion:check` | 通過 |
| `composition:lint` | contact / links PASS（contract 収集 @w1440/w390） |
| 対象テスト | `src/contact/page.test.tsx` (13) / `src/about/components/LinksPage.test.tsx` (8) / `src/contact/commission/logic.test.tsx` / `src/contact/filter.test.ts` — 48 passed |
| `docs:contamination:check` | 通過（3200 files clean） |

## 8. 既存契約の維持（対応表）

| 受入基準（Issue 本文） | 実装と証跡 |
| --- | --- |
| リンク先の維持 | href 全不変 — `LinksPage.test.tsx` が全 group/link の `href` を、`page.test.tsx` が channel URL を assert（§3/§5） |
| 受託条件の維持 | `/commission` の内容は `logic.ts` 由来のまま（セクション構成・受付休止の文言・料金非公開を含む）。本 ticket は構成と測度のみ |
| フォーム/連絡機能の維持 | フォーム無し（parked — page.test.tsx が `<form` の不在を assert）。/contact の fail-closed gate（`public.ts`）・reactions の live region 契約は不変（widget.test.tsx） |
| a11y の維持 | `lang` 属性・`aria-hidden` の記号・sr-only アンカー・focus ring（TextLink 契約）・skip link を全維持。`a11y:reduced-motion:check` 通過（ADR-0029 — motion の無条件再生、preference read/opt-out の新設なし） |
| Container 標準幅（800px） | §3/§4/§5 — 3 ページの読書測度を `Container` default へ（§6 実測・スクショ） |
| Button / ControlLink / TextLink | §3/§5 — 外部 URL 行を `TextLink` standalone へ（Home と同一 primitive のホバー・押下体験）。CTA は 3 ページに存在しない（commission は parked、contact は channel 行が導線） |
| DS-3 カード規約・情報密度 | §4 — software グリッド 4 列 → 2 列。card は §4.4 の判定規約で得られている Panel のみ（audit-due / empty / process steps / requirements） |
