# 旧 portfolio → Notion 移行の実行記録（2026-11-01）

Issue #766。台帳 (`portfolio-2025-inventory.json`) に対する**実行の記録**であり、
台帳そのものは `scripts/audit/legacy-portfolio.mjs` が生成する。
Notion の page id・token・secret はここに書かない（台帳も `recorded` / `null` の状態だけを持つ）。

本移行は `docs/adr/ADR-0018-notion-as-portfolio-cms-source-of-truth.md` に従う。

> **2026-11-02 の追記（Issue #811）。この文書は 2026-11-01 時点の実行記録であり、
> 以下は書き換えない。** その後の owner 決定は
> [`ADR-0019`](../adr/ADR-0019-publication-authority-and-unreviewed-assets.md) が持つ。
> 本文中で「未決」「owner の決定待ち」と書かれた 2 件は、どちらも決着した。
>
> | 本文の箇所 | いまの状態 |
> | --- | --- |
> | §3 `Role` ラベル | **決定済み**。表示ラベルは `Kind`（Issue #813、`docs/domain/portfolio/vocabulary.md`）。owner 決定ではなく、内容設計の決定である |
> | §5 slug 衝突 | **決定済み（owner、2026-11-02）**。「旧サイトのデータに合わせる」= 台帳の option (b)。旧サイト slug が正で、D1 の 3 行が移行時に退役する |
> | §6 停止条件のうち rights `unrecorded` | **公開の前提ではなくなった**（ADR-0019 §2.1）。未レビューは公開を止めず、公開面に表示される。ただし表示の実装まではコードも挙動も変えない（同 §4） |
>
> 台帳側は `scripts/audit/legacy-portfolio.mjs#DECIDED` に移され、
> `open_decisions` は空になった。生成済みの
> `portfolio-2025-inventory.json` は 2026-11-01 の記録なので再生成しない。

## 1. 対象と前提

| 項目 | 値 |
| --- | --- |
| 旧サイト | `my-web-2025` @ `ed1b9df`（`.reference/` の clone、gitignore） |
| 台帳 | 151 件。`published/public` 69 / `draft/draft` 80 / 空 2 |
| 移行先 | Notion `Portfolio Projects`（`NOTION_PORTFOLIO_DB_ID` が指す 1 データソース） |
| 公開判定 | 移行は公開を決めない。**68 件すべて Status=Draft / Visibility=Draft で書いた** |

## 2. database の整備

`scripts/_notion/mapper.mjs` が読む任意 property のうち欠けていた 5 件を追加した
（`PATCH /v1/data_sources/{id}`、追加のみ・削除も型変更もしない）。

| property | 型 |
| --- | --- |
| `PeriodEnd` | number |
| `Period` | rich_text |
| `Technologies` | multi_select |
| `Pinned` | checkbox |
| `Order` | number |

結果 9 → 14 property。語彙は `src/portfolio/notion/contract.ts` に合わせており、
新しい語彙は発明していない。

## 3. `Role` の作り方（owner 決定 2026-11-01）

旧サイトの `frontmatter` は title / slug / updated / draft の 4 キーしか持たず、
`role` に相当するデータは**どこにも存在しない**（69/69）。そこで owner は
「facet から機械生成する」を選んだ。事実の捏造にしないための条件は次の 4 つ。

1. **固定表**。`scripts/audit/legacy-portfolio.mjs#LEGACY_FACET_ROLES` が唯一の定義箇所。
2. **優先順位も固定**。`LEGACY_FACET_ROLE_PRIORITY`。
3. **生成したことを記録**。台帳の `role_source` が `facet-derived` / `owner-recorded` を分ける。
4. **表とテストを同じ commit に**。`scripts/audit/legacy-portfolio.test.mjs` が値を固定する。

| facet | `Role` に入る文字列 |
| --- | --- |
| `develop` | `Development` |
| `video` | `Video production` |
| `design` | `Design` |
| `other` | `Production` |

優先順位は `develop` > `video` > `design` > `other`。複数 facet を持つ 8 件はこの順で 1 つ選ぶ。

値は「作品の種類」を表す名詞にした（`Developer` ではなく `Development`）。
facet は**作品が何であるか**しか言っておらず、「この人がそれを担った」は言っていないためである。

### 表示ラベルの確認結果（未解決・owner 判断へ）

`Role` を表示する 2 か所は、どちらも `<dt>` が文字列 **`Role`** である。

| ファイル | 行 | ラベル |
| --- | --- | --- |
| `src/portfolio/components/cards/Tile.tsx` | 225 | `Role` |
| `src/portfolio/components/entry/PortfolioDetail.tsx` | 216 | `Role` |

そのため `Role` = `Video production` は **「担当: 映像制作」** と読める。
生成規則は「種類」しか主張していないのに、ラベルが「担当」を主張してしまう。
**公開コピーなので、この PR ではラベルを変えていない。** 選択肢は 2 つ。

- (a) ラベルを `Role` → `Type` / `種類` に変える（公開コピーの変更。owner 決裁）
- (b) 生成規則の値を「担当」と読める語に寄せる（過剰な主張になるため推奨しない）

68 件はすべて Draft なので、どちらを選んでも公開面は現時点で変化していない。

この未決事項は台帳 `portfolio-2025-inventory.json#open_decisions` にも 1 行で残している
（生成器 `scripts/audit/legacy-portfolio.mjs#OPEN_DECISIONS`）。**agent が答える項目ではない。**

**2026-11-02 追記:** 解消済み。表示ラベルは `Kind`（Issue #813）。台帳では
`DECIDED[0]` が `decided_by: 'issue-813'` として持つ。owner 決定ではない。

## 4. 書き込み結果

| 区分 | 件数 | 理由 |
| --- | --- | --- |
| 作成 | **68** | 必須項目がすべて記録から揃っている |
| 既存（前回作成） | 4 | 上の 68 に含まれる（再実行しても重複しない） |
| 未作成 | **1** | `facets+role`（下記） |

内訳: 前回 4 件 → 今回 64 件を追加し、合計 **68 / 69**。
68 件すべて **Status=Draft / Visibility=Draft**。`role_source` は
`facet-derived` 64 件 / `owner-recorded` 4 件。

### 未作成 1 件

`FlashBeat-BGM`。旧 `content_tags` には `Cubase` / `DTM` の 2 つがあるが、分類成果物
（Issue #78）はどちらも facet 語彙に写像しておらず、facet は 0 件である。そのため
`Facets`（必須、`develop`/`video`/`design`/`other` のいずれか 1 つ以上）が埋まらず、
`role` も表から導けない。`other` を機械的に当てると「分類済み」に見えてしまうので当てていない。
facet の写像は分類側（Issue #78）の権限なので、ここでは決めない。

台帳には **未移行 + 理由** として明示してある。

- `portfolio-notion-pages.json` の当該行: `state: "unmigrated"` / `reason: "no_facet"`
- `portfolio-2025-inventory.json` の当該行: `notion_page: "unmigrated"` /
  `notion_page_reason: "no_facet"`
- 理由コードは閉じた集合（`scripts/audit/legacy-portfolio.mjs#UNMIGRATED_REASONS`）。
  未知の state、または理由の無い `unmigrated` 行は**台帳に載せない**
  （「移行しなかった」だけを書いた行は、この台帳が防ぎたい半端な事実そのもの）。
- 集計: `by_notion_page: { recorded: 68, unmigrated: 1, null: 82 }`

旧 body の画像ブロックによる拒否（`image_block_unsupported`）は **0 件**。
69 件の `markdown_pages.body` に画像記法（`![…](…)` / `<img>`）は 1 件も無く、
画像は `media` テーブル側にある。

## 5. 公開面への影響

- 68 件は `Draft` / `Draft`。`src/portfolio/notion/publish.ts` は
  `published` + `public` の同時成立だけを公開するため、**公開面は変化していない**。
- `scripts/sync/portfolio-notion.mjs --dry-run` の refusal は 0。語彙は mapper と一致した。
- rights は 151/151 `unrecorded` のまま。権利記録なしに公開できるものは 1 件も無い。

### 実測（2026-11-01、status-only）

`https://rebuildup.dev` に対する読み取りのみ。slug は公開コンテンツであり、
id・token・secret は出力していない。

| 対象 | 実測値 |
| --- | --- |
| `GET /portfolio` | 200、一覧 3 件（`aulymo-v01` / `aulymo-v02` / `multislicer`） |
| `GET /portfolio/<移行 68 slug>` | **404 が 65 / 200 が 3** |

200 だった 3 件は**上の一覧と同じ 3 slug**で、いずれも移行前から D1 に存在する行。
`src/portfolio/load.ts` は slug 衝突で D1 を優先する（CMS は前面に出ない）。
したがって**移行によって公開面に新たに現れた件数は 0**。

公開面は「0 件」ではなく **3 件**で、その 3 件は移行前から同じ。この 3 件と
slug が一致する移行レコード 3 件は、仮に後で公開しても D1 行に隠れるため、
公開判断の前に slug を付け替えるか D1 側を畳むかを owner が決める必要がある。

配備済みの `origin/main` には `src/portfolio/notion/**` が存在しない
（`git grep notionProjects origin/main -- src/` が 0 件）。つまり現在の本番は
Notion を読む経路を持たず、公開面は書き込みの内容から独立している。

環境の明示: 上の実測は**本番** `https://rebuildup.dev` のもの。ローカルの
`:3000` は miniflare の D1 が空なので一覧 **0 件**になり、これは本番と矛盾しない。
「ローカルで見えない」は「公開されていない」の証拠にならないため、数字には必ず環境を添える。

### slug 衝突（owner 判断・未解決）

上の実測で 200 だった 3 件は、いずれも移行済みレコードと slug が一致する既存 D1 行である。
現行規則は「`src/portfolio/load.ts` は slug 衝突で D1 を優先する」なので、この 3 件は
**公開しても D1 行に隠れる**。選択肢は (a) 移行側の slug を付け替える（旧サイトの URL を捨てる）
/ (b) D1 行を畳んで移行側に寄せる（本文・画像の移し替えが要る）の 2 つで、
**どちらも選ばず** owner の決定として台帳 `open_decisions` に残している。

**2026-11-02 追記:** owner が選んだ。**(b)** — 旧サイト slug が正で、D1 の
3 行が移行時に退役する（`ADR-0019` §2.6）。台帳では `DECIDED[1]` が持つ。
台帳が書いていた「本文・画像の移し替えが要る」は不要である — 移行レコードが
旧サイトのデータであり、辻褄を合わせるのは D1 側だからである。実行は 0.8.1 の外。

## 6. まだ公開できない理由

| 停止条件 | 件数 | 解く主体 |
| --- | --- | --- |
| rights `unrecorded` | **151 / 151**（公開対象 69 を含む） | owner |
| 旧メディアの移行（`media_missing`） | **60** | #766 後段（R2 アップロード + `src/legal/**`） |
| 公開承認（`pending_owner`） | **60** | owner（権利記録が埋まってからまとめて確認する方針） |
| facet が無い | **1**（`FlashBeat-BGM`） | owner または分類側 |

## 7. 台帳の更新差分

`docs/migration/portfolio-2025/notion-pages.json` に移行状態を記録し、
`scripts/audit/legacy-portfolio.mjs --notion-pages=<path>` が
`portfolio-2025-inventory.json#items[].notion_page` に `recorded` を刻む
（既定のパスなので追加引数は不要）。**id は載せない。**

現状 `by_notion_page: { recorded: 68, unmigrated: 1, null: 82 }`、
`by_role_source: { facet-derived: 64, owner-recorded: 4, null: 83 }`。
`new_url` は 151 件すべて `null`（公開 URL は移行ではなく公開が決める）。
