# `/contact` を「用件から経路を選ぶ」面へ再構成 — 実測記録

Issue #1558（親 #1551、v0.26.3 本番再監査）。owner 指摘は

> 問い合わせの目的は、訪問者が本人へ連絡できる経路を選ぶこと。
> 日付・verified ラベル・期限・監査件数が出ているのは内部状態の公開で、
> 訪問者の役に立たない。掲載されているのはサイト自身の repository だけで、
> それは個人への連絡経路ではない。

で、この記録は再構成後の**実描画**を production ビルドで測ったものである。

## 1. 本番に何が出ていたか（変更前の実測）

`https://rebuildup.dev/contact`（v0.26.3）を同じ Chromium で測った。

| 幅 | ページ高 | 横 overflow | 掲載経路 | 列 | 名前付きセクション |
| --- | --- | --- | --- | --- | --- |
| 1280 | 1,582 | 0 | **1**（`github-rebuildup-my-web-2026` = このサイトの repository） | 行の積み（grid なし） | 1 |
| 1440 | 1,582 | 0 | 1 | 行の積み | 1 |
| 390 | 1,948 | 0 | 1 | 行の積み | 1 |

本文には 「re-verified」×3 / 「検証」×3 / 「現在 re-verified な連絡手段は 1 件です」/
「N 日前に検証・要再検証」が出ていた。つまり **訪問者が読む面に監査台帳が載り、
連絡経路はサイト自身のリポジトリ 1 本**であった。

## 2. 何を変えたか

| 項目 | 変更前 | 変更後（この tree） |
| --- | --- | --- |
| 掲載基準 | `active` + `verified_at` が 30 日以内（日付ゲート） | **`active` 1 軸**（owner の公開スイッチ）。日付フィールド自体を持たない |
| 掲載経路 | サイト自身の repository 1 件 | owner が公開済みの本人アカウント 4 件（LinkedIn / X 技術 / X デザイン / X samuido）。repository は `active: false` で退役（理由を `$note` に記録） |
| 1 枚 | `<li>` の行（label / label-en / 用途 / 検証日 / URL リンク） | **独立したタイル**（Panel: 名称 + handle + 用途 + leave-site 記号）。タイル全体がリンク |
| 並び | 検証日の新しい順 | **用件順**（採用 → 制作依頼 → 技術 → 配布 → その他）。同順位は label 順で安定 |
| 内部状態 | 検証日・経過日数・要再検証の注記・監査不能件数・`data-empty-reason` | **全部削除**。DTO から `verifiedDaysAgo` / `audit` / `labelEn` / `unverifiableCount` を落とした |
| セクション | hero + 一覧（2） | 入口 + 経路 + ほかの入口（3）。`/links` と `/commission` は**リンクだけ**（内容は再掲しない） |
| 導入文 | 契約の説明（「re-verified」「掲載されていない手段は…」） | 1 行（用件に合う経路を選ぶ、という使い方だけ） |

データ・機能は不変: `/contact` の route、`PageClosing`（reaction + 保持案内）、
`/commission` への導線、`/links` との相互リンク。

## 3. 実測（production ビルド + preview、同じ tree）

| 幅 | ページ高 | 横 overflow | 列 | タイル幅 | タイル高 | 名前付きセクション |
| --- | --- | --- | --- | --- | --- | --- |
| 1280 | 1,582 → **1,006** | 0 | 行積み → **4 列**（238px） | 238 | 116 | 1 → 3 |
| 1440 | 1,582 → **1,006** | 0 | 行積み → **4 列**（238px） | 238 | 116 | 1 → 3 |
| 390 | 1,948 → **1,738** | 0 | 行積み → **1 列**（358px） | 358 | 116 | 1 → 3 |

- タイルは実測で `background: rgb(255,255,255)` / `border: 1px` / `radius: 16px`。
  hover で `border-color` が `border.subtle → border.strong` に上がる（/tools と同じ面）。
- SP のページ高が本番より下がるのは、4 経路が「1 行 1 枚」で並び、説明文が
  3 行に収まるためである。**PC の 4 列を SP に持ち込んでいない**（390 は 1 列）。
- タイル内に「検証」「verified」「N 日前」は 0 件、`<form>` は 0 個（実測）。

### 4 列にならなかった原因と修正（実測で見つけた欠陥）

最初のビルドでは `<li>` が `display:flex` で、Panel が `flex: 0 1 auto` の
ままだったため、内容が短いタイルは 238px のトラックの中で **166px** に縮み、
カードが列の中で浮いていた（`/tools` はカード内の画像が 100% 幅なので
たまたまトラック幅になっていた）。`<li>` を 1 セルの grid にして修正し、
再測で 238px（PC）/ 358px（SP）を確認した。

## 4. ヘッダー永続性（Issue #1616 の契約を実測）

`/about` →（header の Contact リンク）→ `/contact` の内部遷移で、
`[data-public-nav]` の DOM ノードが**同一のまま**残ることを確認した
（遷移前に印を付け、遷移後に同じノードが印を持つ）。`/contact` 上の
`[data-public-nav]` は 1 個、`h1` は「連絡」。

## 5. 削除したもの（差分）

- `scripts/check-contact/freshness.mjs` + `freshness.test.mjs` —
  30 日監査クロックの operator スクリプト。監査対象（日付）が消えたので削除。
  `package.json#contact:freshness:check` も撤去。
- `src/contact/schema.ts`: `AUDIT_WINDOW_DAYS` / `auditChannelState` /
  `daysSinceVerified` / `selectDisplayableChannels` /
  `countUnauditableChannels` / `verified_at`。
- `src/contact/public.ts`: `getVisibleChannels` / `getVisiblePublicChannels` /
  `getUnauditableChannelCount`、DTO の `verifiedDaysAgo` / `audit` / `labelEn`。
- `src/contact/load.ts`: `unverifiableCount`。
- `src/contact/page.tsx`: `AuditDueNotice` / `verifiedLabel` / 空状態の 2 分岐 /
  `Split` / `<Fragment>` の URL 分割（URL はタイルに出さない）。
- `src/contact/labels.ts`: `PURPOSE_LABEL_EN`（描画していない英語版）。
- `src/home/chrome/composer.tsx`: ホームの /contact CTA 説明から
  「re-verified」を削除（公開面の約束が変わったため）。
- **`verified channel` という指し先の語**: `/contact` はもう「検証済み channel」を
  持たないので、その語で /contact を指していた公開文言を「連絡経路」に合わせた —
  `src/about/profile/links.ts`（`/links` の一覧行）、`src/about/components/LinksPage.tsx`
  （2 箇所）、`src/routes/links.tsx`（meta description）、`src/routes/activity/Page.tsx`、
  `src/routes/now/Page.tsx`、`src/routes/profiles/StackPage.tsx`、
  `src/contact/commission/page.tsx`。主張は変えていない（訂正の窓口が /contact で
  あること）。`/activity` の文は時間語（「現在地」）を含むため review record を
  1 件更新し（`reviewedAt` 2026-12-24、agent-recorded / unconfirmed のまま）、
  `scripts/check-stale/content-review.test.mjs#SHIPPED_TODAY` を同じ日に合わせた。
- `scripts/capture-ds1522.mjs` と `SectionHeading.stories.tsx` の同一文サンプルも
  同じ語に揃えた（撮り直し・表示用の見本）。
- `quality/stale-review.json`: 消えた文の review record 7 件（orphan）を撤去。
- `quality/ids/boundary-baseline.json` / `quality/ids/boundary-triage.json`:
  `channels.json` の `verified_at` 等 7 件の baseline を撤去（finding 自体が消えた）。
- `docs/runbook/review/contact-channel-reverification.md`: 30 日再検証手順を
  「公開・退役のレビュー」に書き換え（ファイル名は既存参照のため据え置き）。

## 6. 契約との整合

- **C-5**: タイルは Grid + Panel、`<li>` は無装飾（list 意味論と
  `[data-channel-id]` を保つ）。
- **C-6**: 面・境界・radius は Panel、`<a>` はレイアウトのみ。
- **C-7**: `/about` `/tools` `/contact` の 3 箇所に重複していた見出し literals は
  `pageTitleHero`（`src/editorial/primitives/type/shared-styles.ts`）に集約。
  `node scripts/check-ui/contract.mjs` — 0 violation / 0 stale / **0 duplicate**。
- `copy:internal-ids:check` — violation 0（`src/contact/channels.json` から
  内部 ID と repo path を除去）。
- `copy:stale:check` — review queue 空（新しい日本語 copy に時間語を入れていない）。

## 7. 検証

- `pnpm run validate:fast` — 75/75
- `npx vitest run src/contact` — 44 pass
- `node scripts/check-public/private-ids.mjs` — violations 0
- `node scripts/check-stale/content-review.mjs` — queue 空 / orphan 0
- `pnpm run knip:check` — 0 new（未使用 export を残さない）
- ブラウザ: `tests/browser/pages/contact.spec.ts` 5 pass / `tests/browser/nav.spec.ts` 16 pass /
  `/activity` `/now` `/commission` `/stack` の page spec 16 pass（計 37 pass / 1 skipped）
- 実測: `.tmp/measure-contact.mjs` **42 checks — ALL PASS**（1280 / 1440 / 390 の各 12 項目 + 列/高さ 5 + 遷移 4）

## 8. この単位の外

- 新しい日本語 copy の owner レビュー（copy-editorial 承認）は未記録。
  `pnpm run copy:approval:check` は PR diff に対して `not run`（advisory）を返す。
- `/contact` は prod smoke の representative route 集合（`scripts/prod/smoke-routes.mjs`
  は `/` `/about` `/portfolio` `/tools` + `/api/v1/health`）に入っていないため、
  構造の回帰は `tests/browser/pages/contact.spec.ts`（リリース PR の E2E）が持つ。
  代表集合への追加は別チケットの判断。
