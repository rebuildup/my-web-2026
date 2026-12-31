# ADR-0018 — Notion を portfolio の CMS SoT とし、公開サイトは snapshot を読む

- Status: **Accepted**（owner 決定 2026-11-01） / **Amended 2026-11-02**（Issue #814 —
  「同期」ではなく「単発の書き込み + サイトは読み取りのみ」） /
  **Amended 2026-11-18**（Issue #1008 — §2.11a: merge が供給する authoring
  項目に role / links を追加。production D1 変更は含まない） /
  **Amended**（Issue #1787 — 公開済み作品に限り、Notion からの定期読み取りを認める）
- Date: 2026-11-01
- Accepted on: 2026-11-01 — owner が「Accepted を選ぶ」と決定（総合監督経由で伝達）
- Owner instruction: `.tmp/supervisor/portfolio/OWNER-2026-11-01.md`（build-time のみ /
  scheduled sync 禁止 / 編集可能性の実証 / 全件移行は不要）
- Ticket: Issue #765（採用と取り込み基盤） / Issue #766（旧サイトからの代表例の移行） /
  Issue #814（責務の言い換えと実行時依存の固定） / Issue #1787（公開済み作品の更新）
- Target release: `release-0-8-1`（0.8.1）
- Implemented at: `src/portfolio/notion/`（contract / publish / reader / generated
  snapshot）、`scripts/sync/portfolio-notion.mjs`（通常の取り込みと公開済み作品の更新）、
  `scripts/_notion/mapper.mjs`（Notion block → Markdown）、
  `scripts/_notion/transport.mjs`（Notion API read）
- Companion docs:
  [`docs/migration/notion-cms-audit-2026-11-01.md`](../migration/notion-cms-audit-2026-11-01.md) /
  [`docs/migration/notion-cms-integrations-scope-draft.md`](../migration/notion-cms-integrations-scope-draft.md) /
  [`docs/runbook/sync/notion-portfolio.md`](../runbook/sync/notion-portfolio.md) /
  [`docs/domain/surface/integrations.md`](../domain/surface/integrations.md) /
  [`docs/security/api/token-scope.md`](../security/api/token-scope.md)

> **採用の記録。** `Status: Accepted` は repository owner の決定（2026-11-01）に
> よる。agent がこの ADR を書いたこと・本行を編集したことは承認の証拠ではない
> （AGENTS.md §6 / `docs/runbook/review/issue-lifecycle.md`）。決定の出所は owner の
> 指示であり、この行はその**記録**であって認定ではない。

> **2026-11-02 の更新（Issue #814）。** owner の言い直し:
> 「厳密には同期ではない。書き換えは単発で行うし、サイト側は読み込みを行うだけでいい。」
> この時点で定めた責務は次の 2 つだった。
>
> | 責務 | 主体 | いつ | 何を保証しないか |
> | --- | --- | --- | --- |
> | **書き込み（単発）** — Notion の database に内容を入れる | 人が 1 回実行する | 任意のタイミング | 定期的な一致、双方向の反映、次回実行の存在 |
> | **読み取り** — サイトが公開データを読む | Worker / build | リクエスト時 / build 時 | Notion への到達性、編集の即時反映 |
>
> #1787 は #814 の定期実行禁止を、公開済み作品の一方向の読み取りに限って改める
> （§2.2）。Notion への書き戻しと公開サイトからの Notion へのアクセスは
> 引き続き行わない。公開の切り替えは D1 の `portfolio_publication` への
> 書き込みで行い、Git 操作や再配備を伴わない。

## 1. Context

### 1.1 何が決まっていないか

owner は 2026-11-01 に「Notion を Portfolio の CMS の source of truth として
採用する」と決定した（Issue #765 body）。同日の指示で範囲が絞られた:
**build-time のみ**、**scheduled sync は作らない**、**旧サイト全件移行は不要**、
ただし **「Notion で本文を編集すると build に反映される」ことを実証する**。

決まっていないのは採用そのものではなく、取得境界と交換形式である。

| 事実 | 出典 |
| --- | --- |
| `docs/domain/surface/integrations.md` の notion 行は `uncommitted`、promotion condition は「実際の capability が Notion data を SoT として読む必要が生じたとき」 | 同 §Current state |
| `quality/integrations-scope.json#allowlist.entries` は空。Notion token は 1 本も取得していない | 同 |
| `/integrations/*` は dispatch されるが handler 未 mount で 404 | `src/http/integrations/boundary.test.ts` |
| portfolio の公開データは D1 `portfolio_project` / `portfolio_link` / `portfolio_media` と R2 `MEDIA`。runtime は `src/portfolio/load.ts` が D1 を読む | `migrations/0007_portfolio.sql`, `src/portfolio/public.ts` |
| 「offline で取得 → committed snapshot → reader-side validation」の実装済み前例が `src/projects/**` にある | `src/projects/{types,snapshot}.ts`, `scripts/sync/project-introductions.mjs` |
| portfolio の本文レンダラは Markdown を入力に取る（`motivationMd` 等） | `src/portfolio/markdown/lexer.ts`, `src/portfolio/data/schema.ts` |

### 1.2 この ADR が解く問題

1. 取得境界（runtime か build-time か）
2. 更新の伝播（誰が・いつ・どの経路で公開状態を変えるか）
3. 失敗時の振る舞い
4. token の authority
5. 公開権限（Notion の property が公開を決めてよいのか）
6. **交換形式**（Markdown か rich text か）

## 2. Decision

### 2.1 Notion は **authoring の SoT** であり、公開時の runtime dependency ではない

文章・タグ・リンク・メディア参照の正は Notion の database に置く。旧データを
Notion に投入する書き込みは運用者が行う単発の操作である。公開サイトは
**リクエスト時に Notion を読まない**。定期処理は Notion を読み取り専用とし、
公開の切り替えとして D1 の `portfolio_publication` への書き込みを含む（§2.2）。
`src/portfolio/notion/transport` に相当する通信コードは `scripts/` にのみ存在し、
Worker の import graph に入らない。

サイトの読み取り先は 3 つで、いずれも実行時の external call ではない。

| 読み取り先 | いつ | 依存 |
| --- | --- | --- |
| D1 `portfolio_project` / `portfolio_link` / `portfolio_media` | リクエスト時 | Worker binding（`DB`） |
| D1 `portfolio_publication`（CMS 世代の選択、Issue #1787） | リクエスト時 | Worker binding（`DB`） |
| `src/portfolio/notion/snapshot.json`（commit 済み） | build 時（Vite が bundle に inline） | リポジトリのファイル |

Notion への実行時依存は 0 である — network call なし、binding なし、
credential なし。この性質は `src/portfolio/notion/runtime-boundary.test.ts` が
固定する（`fetch` / `NOTION_TOKEN` / provider endpoint が bundle 対象の
モジュールに現れないこと）。

### 2.2 定期読み取りは公開済み作品だけを snapshot に取り込み、D1 で公開する

```
Notion database ──(node scripts/sync/portfolio-notion.mjs)──▶
        src/portfolio/notion/snapshot.json（commit される）
                                    │
                                    ▼  Vite が bundle に inline
                     src/portfolio/notion/reader.ts → publish.ts
                                    │
                                    ▼
                        src/portfolio/load.ts（D1 と merge）
```

定期経路では `reader.ts` が先に D1 の `portfolio_publication` を読み、
検証済みの世代を bundle の代わりに採用する（Issue #1787）。上の図は
手動経路と bundle の退避経路を示す。

- 通常の取り込みは運用者が実行する。定期実行に使えるのは `--published-only`
  だけである。このモードは `publication.json` が選ぶ作品について、既存の
  snapshot にある `pageId` と `slug` の組を固定し、同じページが `Published`
  かつ `Public` のときだけ取り込む。slug が同じでも別のページには差し替えない。
  公開対象の追加・削除や Notion の編集は行わない。
- 画像は公開 `/media/` で取得できる既存オブジェクトとバイトが一致する場合に
  再利用する。定期読み取りでは画像をアップロードしない。新しい画像は運用者が
  内容・権利をレビューし、通常の取り込みで扱う。
- 対象ページの欠落、識別子・公開状態の変更、画像の検証失敗、通信障害があれば、
  `--published-only` は失敗し、既存の snapshot を書き換えない。
- 検証は `infisical run --env=dev -- node scripts/sync/portfolio-notion.mjs --published-only --dry-run`
  で行う。使い捨ての作業ツリーで snapshot を更新するときだけ `--dry-run` を外す。
- 定期実行はリリース後、タグで固定した運用専用の `ops/current` で、launchd が
  `RunAtLoad`（ログイン時の追いつき）、ローカル時刻 09:25 と 21:25、
  および 900 秒ごとの watchdog で起動する。launchd に認証情報は置かない。
  `node scripts/sync/operations/portfolio.mjs --execute` が取り込み用の子プロセスだけに
  Infisical `dev` を使い、既公開作品の一世代を作る。
  #1787：定期処理は既公開作品だけを一世代にまとめ、D1 の portfolio_publication で
  直前の世代を保持して原子的に切り替える。公開目録・識別子・承認済み媒体の根拠は
  配備物に固定する。通常の編集では Git 操作や再配備を行わず、Worker は Notion に
  接続しない。旧経路の「内容の digest で重複を防いでレビュー用の Draft PR を開く」
  はこの決定で置き換える。失敗は解消までの 1 件につき Issue #1787 に一度通知し、
  watchdog の次回起動（最長 15 分後）で再試行する。
- 時刻は取得の予定であり、公開の期限ではない。運用の開始はリリースと
  `ops/current` の切り替え後とし、スクリプトの配置だけで開始したとは扱わない。
- 出力は **status-only**（件数・digest の先頭・理由コード）。本文・タイトル・
  token を stdout に書かない。
- snapshot は commit され、ticket PR の差分として review される。差分が
  review できることが、外部データを公開物へ持ち込む統制である。
  **この統制は手動の取り込み経路に限る。** 定期処理が公開する世代は
  commit / PR / review を経ず、代わりに `publishedRecords` の契約検証と
  `publicationDigest` の世代 digest が統制になる（§2.2、Issue #1787）。
- 手動経路の反映の遅延は「次の build」まで。これは仕様であり、欠陥ではない
  （`docs/runbook/sync/notion-portfolio.md`）。定期経路は次回の定期実行から
  通常 30 分以内に公開する。

### 2.3 交換形式は **Markdown**（Notion の rich text ではない）

| 候補 | 判定 | 理由 |
| --- | --- | --- |
| **Markdown（採用）** | 採用 | 既存レンダラ（`markdown.lexer.ts`）の入力そのもの。commit されたファイルの diff がそのまま読める。語彙が有限なので、未対応 block を **error にできる** |
| Notion rich text（annotations の JSON） | 不採用 | レンダラを新設する必要があり、diff が構造 JSON になって review できない。Notion の語彙すべてに対して表示を定義し続ける義務も生じる |
| Notion の HTML（`sanitizeNotionHtml` 経由） | 不採用 | sanitisation は ingest 境界の防御であって交換形式ではない。公開バイトが「作者が書いた review 可能なテキスト」ではなく「parser の出力」になる |

変換は **total ではない**。`scripts/_notion/mapper.mjs` は次を error として
返し、sync 全体を失敗させる（何も書かない）:

> **2026-12-29 追記（ADR-0031）**: 本節の「6 つに固定された level-2 節」
> 契約は `portfolio-notion-snapshot.v2` の順序付き block 列へ置き換わった。
> live DB 実測で公開 74 ページ全件が旧契約を拒否されることが判明したため
> （Issue #1473）。v1 record / snapshot は引き続き受理されるが、新規の
> 取り込みは v2 を書く。以下の拒否規則のうち節語彙に関するもの
> （`unknown_section_heading` / `content_before_first_section` /
> `missing_motivation`）は v1 record のみに適用される。

- 未知の level-2 見出し（`unknown_section_heading`）— 節は 6 つに固定
- 最初の見出しより前の本文（`content_before_first_section`）
- `image` block（`image_block_unsupported`）と `bookmark` block
  （`unsupported_block`）— **読み込み側は未対応のまま**だった（書き込み、
  作者がページに画像とリンクを持つこと自体は §2.11 で認めた）。**読み込みは
  Issue #889 で閉じ、`file` / `external` の image と http/https の bookmark
  を読む。** 残る拒否は次だけ:
  - `image` block のうち `file` / `external` 以外の source
    （`image_source_unsupported`）と、http/https 以外の image URL
    （`image_url_invalid`）— URL は media descriptor に載せて ingest が
    バイトを R2 へ移し、本文・リンク・snapshot には一切書かない
  - `bookmark` block のうち http/https 以外の target（`invalid_bookmark_url`）
    — 本文の Markdown リンク 1 行（文書順）になる
- その他の未対応 block（`unsupported_block`）
- mention / equation など Markdown に落ちない rich text（`unsupported_rich_text`）

**沈黙して落とさない**ことが要点である。落とした段落は「作者が書かなかった
段落」と区別がつかない。

**通常の取り込みでは `Draft` のページはこの変換に入らない（Issue #889 follow-up、2026-11-04）。**
`Status` を最初に読み、`Draft` なら required property・本文・image を一切
検証せず **skip** する（status-only の1行と `skipped_draft=N` の計数）。
理由: 公開の権限は repository にあり（§2.6）、`published` にしか投影されない
下書きが公開の前提を満たさないことを「欠陥」として取り込み全体を止めることは
できない。`Published`（Public / Unlisted）と `Archived` は従来どおり全件検証し、
欠落があれば error のまま中断する。`Status` が無い / 未知の値も error
（`unknown_status`）のまま。skip は findings ではなく、報告される状態である。

### 2.4 変更が公開面に届くまで

公開面が変わる経路は次の 2 つである。

**手動経路（新規公開・新しい画像・schema / コード変更）** — レビューした差分を
次のデプロイに含めたとき:

1. owner が Notion で本文・property を編集する（サイトはまだ何も知らない）。
2. 通常の取り込みは運用者が実行する。公開済み作品の更新候補は定期読み取りでも
   作れる（§2.2）。どちらも `--dry-run` で先に確認できる。
3. 内容 digest が変わっていれば `src/portfolio/notion/snapshot.json`
   が書き換わる。変わっていなければ `unchanged` と表示し、書かない。
4. 差分を commit し、PR を経て release branch → `main` に届く。
5. `main` へのマージは Cloudflare Workers Builds が deploy する
   （`docs/runbook/ci/cloudflare-workers-builds.md`）。次の deploy で公開面が変わる。

**定期経路（既公開作品の本文更新のみ、Issue #1787）** — Git 操作も再配備も
伴わない:

1. launchd が `scripts/sync/operations/portfolio.mjs --execute` を起動する。
2. 取り込みは Notion を読み取り専用で読み、bundle 済みの承認済み record 集合と
   照合する（§2.2 の固定条件）。
3. 検証を通った世代を D1 の `portfolio_publication` に原子的に書き、直前の世代を
   `previous_*` 列に保持する。revision の CAS で古い世代への巻き戻りを防ぐ。
4. Worker は次のリクエストから `readPublication` で新しい世代を検証・採用する。
   `publishedRecords` が拒否する変更は公開されず、前の世代が残る。

自動化の対象は更新候補の取得と、定期経路に限った世代の公開である。手動経路では
候補を書き出しただけでは公開面は変わらない。

### 2.5 失敗時の振る舞い

| 段階 | 失敗 | 記録 | 公開面 |
| --- | --- | --- | --- |
| 認証（401 / 403 / 404） | token 不正 / integration 未共有 | **何も書かない**。exit 3 | 変化なし。operator が直す |
| transport（timeout / 429 / 5xx） | 一次障害 | `--published-only` は何も書かず exit 3。通常の取り込みは既知の内容を保持し、`availability: unavailable` と理由・観測時刻を記録する | 最後に公開した内容を維持 |
| content（mapping 拒否） | 未対応 block / property 欠落 | **何も書かない**。exit 1。拒否を全件列挙 | 変化なし |
| reader（契約違反） | snapshot が schema を通らない | `parseSnapshot` が `null` を返し、CMS 由来の 0 件として扱う | CMS 分は非公開。D1 分は不変 |

401 を `unavailable` として記録しない。それは運用ミスであって障害ではない
（`scripts/sync/project-introductions.mjs` が守っているのと同じ区別）。

### 2.6 公開権限は Notion に移さない

`status` / `visibility` は **入力** であり、公開の権限ではない。

- 公開判定は `src/portfolio/notion/publish.ts#isPublicRecord` が行い、
  `published` + `public` の同時成立だけを公開とする。これは D1 loader が
  SQL にハードコードしている述語と同じであり、**2 つの情報源が同じ規則に
  従う**ことを意味する。`archived` は D1 側でも公開されないため、CMS でも
  公開しない（`toProject` は `published` 以外で `null`）。
- 権利未記録の asset は、反映後も公開されない（`src/legal/**` の判定を
  offline で通り、`rights: 'recorded'` 以外は URL を持たない）。
  **この行は 2026-11-02 時点の `src/legal/**` の挙動を記述している。**
  owner は 2026-11-02 に「旧サイトは全て移行する必要がある。権利がなんだとかは
  無駄」「選別はいらない。全て公開する」と述べており、公開権限の置き場を
  変える決定は Issue #811 の ADR が持つ（AGENTS.md §4 の順序により、
  `src/legal/**` の変更はその ADR の着地後に行う）。#811 が着地したとき、
  この項目は「未 review の asset も公開され、公開面がその状態を表示する」に
  置き換わる。**この ADR はその置き換えを行わない。**

### 2.7 実行時は bundle された snapshot を読む（apply を挟まない）

当初案（§3.1 option A）は「snapshot → offline apply → D1」だった。実装は
**bundle された snapshot を loader が D1 と merge する**形を採る。

| 判断 | 理由 |
| --- | --- |
| apply を挟まない | apply は production D1 への書き込みを伴う。build-time のみという owner 指示の範囲を超え、別の承認境界を作る |
| merge を loader に置く | 既存の公開境界・pagination・query budget・adjacency をそのまま使える。`PortfolioLoader` の契約は変わらない |
| 代償 | 公開述語が 2 箇所（SQL と `isPublicRecord`）になる。`src/portfolio/load.test.ts` の CMS merge 節と `src/portfolio/notion/publish.test.ts` が両方を固定する |
| bundle 予算 | 記録件数は 1 桁〜数十件を想定。`bundle:budget:check`（Issue #482）が実測で上限を判断する |

`createD1PortfolioLoader(env, { cmsProjects })` の注入 seam は、**テストが
merge 経路を通すため**のものである（snapshot が空の commit では merge 節が
一度も実行されない）。production の呼び出しは `publishedPortfolioLoader` /
`publishedProjects(env.DB)` を通り、CMS 行は `readPublication` が検証した
D1 世代か bundle のどちらかになる（Issue #1787）。`notionProjects()` の
無引数既定は fixture とテストのために残る。

#### slug が両方に存在する場合の規則（D1 が勝つ）

移行期間中は、同じ slug が D1 の行にも snapshot の記録にも存在しうる。
規則は **1 slug = 1 URL = 1 カード** で、所有は D1 とする。

| method | 実装 |
| --- | --- |
| `loadPortfolioProject` | D1 の行を引き、無いときだけ CMS に fallback する（追加 query 0） |
| `loadPortfolioAdjacent` | D1 全行（`LIMIT` なし）の slug 集合から CMS 行を除外してから並べる（追加 query 0） |
| `listPublishedProjectIndex` | 同上（追加 query 0） |
| `listPortfolioProjects` | 現在ページの D1 行だけでは衝突を網羅できないため、`CMS が 1 件以上のときだけ` slug 射影を 1 本追加する。page query と並行に発行するので往復は増えない |

逆（CMS が勝つ）は採らない。detail が D1 を返す以上、list だけ CMS を返すと
同じ URL へのカードが 2 枚出るか、片方が別内容になる。`load.query-budget.test.ts`
は merged 時の追加が **ちょうど 1 文** であることを固定する。

この規則は「衝突を許容する」ことを意味しない。移行の途中状態を安全に
表示するためのもので、恒久的な重複は #766 で解消する。

### 2.8 Snapshot contract

`src/portfolio/notion/contract.ts` が唯一の契約である。reader 側で
fail-closed に検証する。

| field | 意味 | 検証 |
| --- | --- | --- |
| `schema` | `portfolio-notion-snapshot.v1` | 未知 version は `null`（公開しない） |
| `source.databaseId` | 取得元の識別子（secret ではない）。**database id でも data source id でもよい** | 非空文字列。**workspace id も token も記録しない** |
| `source.idKind` | `database` \| `data_source`。configured id がどちらとして解決したか | 任意。無い場合は「不明」（fixture / 旧 snapshot）であって database と推定しない |
| `source.capabilities` | 実際に行使した capability | `read_content` のみ |
| `source.fetchedAt` / `observedAt` | 取得時刻 / 観測時刻 | ISO 8601。parse 不能は invalid |
| `availability` | `public` \| `unavailable` | `unavailable` と `unavailableReason` は必ず対 |
| `contentDigest` | 内容の SHA-256 | `sha256:[0-9a-f]{64}` |
| `records[]` | 公開判定に必要な最小の投影 | 未知 facet / 未知 link kind は invalid |

`records[]` は Notion page の全 property を写さない。`src/projects/types.ts` が
「上流 document より意図的に狭い」と明記しているのと同じ理由である。

**configured id の解決順**（2026-11-01 追加）。data-source model では 1 つの表に
database id と data source id の 2 つがあり、Notion の UI からコピーできるのは
たいてい data source id である。operator に「どちらをコピーしたか」を当てさせない。

1. `GET /v1/databases/{id}` を読む。成功したら `data_sources[]` がちょうど 1 つで
   あることを要求し（複数は §5 の owner 判断）、その data source を query する。
2. 404 のときだけ、同じ値を data source id として `POST /v1/data_sources/{id}/query`
   する。data source id は database endpoint の知らない id なので、これは
   「別の表を黙って選ぶ」推測にはならない。解決しなければ 404 で止まる。
3. query 側の 404 は fallback しない。id が database id として入ってきた場合、
   それは本当の失敗である。

どちらの経路で解決したかは `source.idKind` に残す。

### 2.9 Secret contract

| 項目 | 値 |
| --- | --- |
| 名前 | `NOTION_TOKEN` / `NOTION_PORTFOLIO_DB_ID`（`{PRODUCT}_{ROLE}`、`docs/runbook/secrets/infisical.md` §3.2）。id は secret ではないが、token と同じ場所に置く |
| 種別 | **internal connection token**（静的。OAuth の refresh token ではない） |
| 値の所在 | Infisical **`dev`**（ADR-0015 §1）。この repository のどのファイルにも書かない。`prod` に置かない理由: `pnpm build` は sync を呼ばず、Worker も Notion を読まず、CI にも sync step が無い。本番 runtime secret ではないので `prod` に置くと `secrets.required` と乖離する |
| 誰が使うか | **offline sync スクリプトのみ**。Worker は読まない |
| `wrangler*.jsonc` | **登録しない**。`secrets.required` に足すと allowlist が空のうちは `pnpm run integration:scope:check` が error にする |
| 出力 | status-only。値を echo しない・ログに載せない。snapshot に混入した場合は書き込みを拒否する（`findCredentialLeak`） |
| 保持期限 / 失効 | `quality/integrations-scope.json` の notion 行（90 日 / revocation 手順）に従う |

vendor 文書の drift は `docs/migration/notion-cms-integrations-scope-draft.md` §5 に
記録した。要点: **OAuth public connection は `refresh_token` を返し、access
token は失効しうる**。個人 workspace の CMS 読み出しには internal connection
token を使うため、refresh 経路は不要であり、ledger に refresh 手順が無いことは
欠落ではなく対象外である。

### 2.10 変えないもの

- §4 の Cloudflare service は増やさない。KV / Queues / Workflows は不要。
- `/integrations/*` は **404 のまま**。
- `src/http/**` は inbound 境界のまま。取り込みは `scripts/**` に置く。
- D1 / R2 の binding と公開 prefix は変えない。
- 旧サイト全件移行（#766）はこの ADR の範囲外。代表 2〜3 件で経路を証明する。

### 2.11 本文とメディアは authoring の一部である（2026-11-04 owner 決定）

owner 発言（この決定を記録したセッション内）:

> my-web-2025 での SQLite データベースに含まれる全バイナリを抽出して
> Notion にアップロードする必要がある。
>
> 記事ファイルも同じだ。構造を全て抜き出し、同じ内容でNotionページに
> 同期させる。NotionをCMSとして使うというのはExcelのようにテーブルに
> することではない。それぞれを記事として独立して使えるようにすることである。

決定:

1. **メディアと本文は作者が Notion で持つ。** 旧サイトのポートフォリオ
   画像は `my-web-2025` の SQLite `media` テーブルの BLOB にしか存在せず、
   記事本文は同じ DB の `markdown_pages.body` にしか存在しなかった。
   そのため Notion の 68 ページには画像が 1 枚も無く、本文は要約 1 段落だけ
   だった。作者が本文を書く面と、作者が作品の絵を持つ面を分けない。
2. **Notion は表ではなく記事の面である。** 各ページは
   `Motivation`（要約）/ `Implementation`（旧記事の見出し・段落・画像を
   元の順序で）/ `Evidence`（リンク・未参照画像）という本文を持ち、
   1 ページで読み切れる記事として成立する。プロパティの行に畳まない。
3. **Notion への書き込みは単発**。運用者が 1 回実行する。定期実行が
   許されるのは §2.2 の読み取りと `portfolio_publication` への世代公開だけである。
4. **投入した範囲（実測、2026-11-04）**:
   - 記事: 69 ページ / 916 ブロック（既存 68 + 新規 1）
   - 画像: 137 ファイル / 114,950,713 B（全て投入。本文中の位置に 115、
     本文に参照の無い 22 は `Evidence > Media`）
   - 外部URL画像 8（旧ページの hotlink）、旧データで失われた参照 2
   - 旧テストフィクスチャ `media-list-*` / `media-rt-*` の 160 ファイル /
     2,840 B は対応する Notion ページが無いので投入しない（`no_notion_page`）
   - 検算: 137 + 160 = 297、114,950,713 + 2,840 = 114,953,553（旧 DB の総数）
5. **帰属はファイル位置ではない。** 画像は DB が持つ唯一の `contents.id`、
   本文は `frontmatter.slug`。旧エクスポートは 2 記事を別 DB へ重複して
   書き出しており（`prototype` → `content-ProtoType-brochure.db`、
   `aulymo-v02` → `content-aulymo_v03.db`）、ファイル名と `contents.id` の
   一致は同一性の証明にならない。この規則の結果、`aulymo-v03` と
   `prototype-brochure` は**本文が存在しない**（ページは作り、要約のみを置く）。
   本文を捏造しない。
6. **capability は `read_content` + `insert_content`。** writer は追記だけを
   行い、既存 block を書き換えない。`update_content` は §2.9 の ledger で
   拒否のままにする。例外は既存スキャフォールドの削除だが、これは
   `DELETE /v1/blocks/{id}`（`insert_content` の範囲）であり、削除対象は
   書き込み前にバックアップし、本文の追記が成功した後にのみ実行する。
7. **読み込み側はこの節の範囲外。** `scripts/_notion/mapper.mjs` は
   `image` を `image_block_unsupported`、`bookmark` を `unsupported_block`
   として返し、`mapNotionPage()` は `media: []` を固定で返す。投入済みの
   ページを ingest すると fail-closed する。これは**未実装を未実装として
   残す**選択であり、読み込み対応は Issue #889 で閉じる。黙って画像や
   リンクを落とす変更は入れない（§2.3 の「沈黙して落とさない」）。

実行記録: `docs/verification/portfolio/notion-media-write-2026-11-04.md`。

### 2.11a 追記（2026-11-18、Issue #1008）— merge が供給する authoring 項目の確定

#913 の merge は「6 セクション本文 + media union」だけを CMS から供給し、
`role` と `links` は D1 のままだった。#1008 の実測で、D1 の `role` 空欄
（約 50 行）と link 未整備（約 10 行）が #78 受入契約との不整合として
顕在化した。両者を分けて裁定した。

| 項目 | 裁定 | 理由 |
| --- | --- | --- |
| `role` | **merge 対象に追加**（CMS の非空値が勝つ）。ただし投影は `publish.ts#recordedRole` が facet 由来ラベル（`kind-labels.ts`）を `null` に落としてから行う | §2.11 の「authoring は Notion」を role にも適用する。snapshot の Role property は移行行に facet 由来語（`Video production` 等）を持つため、無条件 merge は Issue #813 違反になる。reader 側 guard で recorded role のみが通る |
| `links` | **merge 対象に追加**（CMS の非空 list が勝つ。空は既存値を消さない） | Notion の link/bookmark block は authoring 内容であり、D1 側は同一ソースの移行コピーにすぎない。D1 が空で CMS が持つ slug を救う。両方空の 13 slug は**どの store にも存在しない** — 補完不能であり、owner の Notion 加筆待ち |
| `media` | 変更なし（union 維持） | 34 slug は legacy 台帳でも `legacyMediaRows=0` — 原本に素材が無い。merge では補えない |

#1787 では、順序付き本文を持つ v2 レコードのタイトル・概要・技術も採用する。
CMS にカバーがあればそちらを採用する。D1 の ID・公開状態・並び順は維持し、
ページ送りのカーソルが使う更新日時も D1 の値を残す。v1 レコードの扱いは変えない。

merge の実装は `src/portfolio/notion/cms-merge.ts` の `mergeCmsAuthoring` に
集約し、`load.ts` と operator 検証 `scripts/verify/portfolio.mjs` が
**同一コード**を実行する（ルールの二重実装を作らない）。検証側は
「D1 格納データの契約」（storage）と「merge 後の公開データの契約」
（public）を分けて報告する。`role` 空は #813 により合法状態であり、
link / media の欠落は公開ゲートではなく content gap として slug 付きで
毎回報告する（`--strict-content` で失敗化可能）。

**production D1 への書き込みは本決定に含まない。** role の D1 空欄は
「記録された role が無い」状態として #813 が正当と認めたものであり、
link / media の欠落は格納データの欠陥ではなく authoring ソースの不在
である。D1 修復が必要になるのは storage 契約違反（例: facet 由来語が
`role` 列に残る行）が検出された場合だけで、その際は dry-run / 差分 /
ロールバックを伴う migration と owner 承認を別途要する。

## 3. Comparison — 取得境界の候補

| 軸 | runtime read | scheduled sync → snapshot | **build-time のみ（採用）** |
| --- | --- | --- | --- |
| vendor 障害の影響 | 公開面が直接落ちる | snapshot の `stale` として劣化 | deploy できないだけ。公開面は前回のまま |
| 追加 service / ADR（§4） | キャッシュ層が必要 | 不要 | 不要 |
| token の到達範囲 | Worker runtime | CI / operator の shell | operator の shell のみ |
| 公開差分の review | 見えない | PR で review | **PR で review** |
| 反映遅延 | 0 | 1 sync 間隔 + merge | 次の build まで |
| 定期実行の運用 | なし | あり（失敗監視が要る） | **なし** |

これは 2026-11-01 の比較で、当初は右列を採用した。#1787 で公開済み作品に
限り中央列の定期取得を認めたが、この表はその時点の記録として残す。現行の
公開条件は §2.2 / §2.4 のとおりで、定期経路は D1 の `portfolio_publication`
世代を介して公開面を変える（Git 操作・再配備なし）。表中の「定期実行の運用:
なし」「反映遅延: 次の build まで」は手動経路の性質であり、定期経路には
適用されない。

### 3.1 却下した保存先の変種

| 案 | 判定 | 理由 |
| --- | --- | --- |
| snapshot → offline apply → D1 | 不採用（今回は） | production D1 への書き込みが build-time の外に出る。§2.7 |
| snapshot を Static Assets から fetch | 不採用 | fetch + parse が runtime に入り、公開判定が 2 箇所に分裂する |
| **bundle された snapshot を merge（採用）** | 採用 | 同期読み出し。pagination / budget / 隣接をそのまま再利用 |

補足（Issue #1787）: `portfolio_publication` への世代書き込みはこの表の
「offline apply → D1」ではない。`portfolio_project` 等の行を apply せず、
検証済み payload を別表に保持して reader が選択するだけである。

## 4. Consequences

### 4.1 良くなること

- 手動経路では、外部データが公開物になる瞬間に必ず review 差分が存在する。
  定期経路では代わりに `publishedRecords` の契約検証と世代 digest が統制になる
  （§2.2）。
- token が Worker に存在しない（runtime secret が増えない）。
- 公開面は vendor 障害に劣化モードで応答する（stale / unavailable）。
- 「Notion で編集 → build で反映」の経路が、fixture だけでなく実際の API
  呼び出しコードまで含めて存在する（token を差すだけで動く）。

### 4.2 コスト / 制約

- 新規公開と新しい画像の取り込みは運用者が扱う。定期経路の失敗時は
  直前の世代を維持し、原因を確認する。
- 公開述語が 2 箇所（SQL / `isPublicRecord`）になる。テストで固定している。
- snapshot schema と D1 schema の 2 つを保守する。
- 未対応 block は error である。作者は節見出しの語彙（6 種）に従う必要がある。

### 4.3 品質ゲートへの影響

- `integration:scope:check` — notion 行の status 変更と allowlist entry は
  同一 PR で必要。**entry は owner が記録する**（agent は書かない）。
- `legal`（`assets:license:check`）— 旧メディアは権利未記録のため、移行時は
  全て `hold` から始まる。
- `bundle:budget:check` — §2.7 の判断に効く。
- `scripts/*.test.mjs` — `scripts/sync/portfolio-notion.test.mjs` が
  拒否時に書かないことと、5xx の際に `--published-only` はファイルを維持し、
  通常の取り込みは既知の内容を保持して `unavailable` を記録することを検証する。

## 5. Open questions（owner の判断。この ADR は決めない）

1. **`quality/integrations-scope.json#allowlist.entries` の追加** — agent は
   書かない。形式は `docs/migration/notion-cms-integrations-scope-draft.md` §4 に
   案がある。
2. **integration token の実体** — Infisical の環境・path、database id。
   値は Issue に書かない。
3. **公開承認の置き場** — Notion の property を入力とし、承認は repository の
   記録に置く（§2.6）か、承認も Notion に寄せるか。前者を提案している。
4. **旧サイトの全件移行**（#766）の範囲と、draft 80 件 / `mechanical_drop` 91 件
   の扱い。
5. **引用した人名（依頼者名）を含むタイトルの公開可否** — 権利・プライバシー。

## 6. Rejected alternatives

- **runtime read**: 公開経路が vendor に依存し、token が Worker に載り、差分
  review を失う。
- **Notion を直接編集 UI としてサイトに埋め込む**: 認証・権限・CSRF の面が
  一気に増え、§4 の追加 service と新しい公開境界が必要になる。対象外。
- **`/integrations/*` を mount して OAuth で接続する**: 誰の grant で読むのかが
  未定義。この ADR は internal connection token を offline tooling の
  credential としてのみ扱う。
- **無制限の定期取り込みと双方向同期**: 2026-11-01 の判断どおり採用しない。
  #1787 で認めた定期実行は §2.2 の条件を満たす読み取りに限る。

## 7. References

- `docs/domain/surface/integrations.md` — 候補 roster と promotion condition
- `docs/security/api/token-scope.md` — scope / retention / revocation
- `docs/domain/project-introductions.md` — offline snapshot の前例
- `scripts/sync/project-introductions.mjs` — 失敗時の 2 分類
- `docs/runbook/sync/notion-portfolio.md` — token 投入と実行手順
- `docs/migration/notion-cms-audit-2026-11-01.md` — 現状監査
- Notion API: `Notion-Version: 2025-09-03`（data source model の最小 version）。
  `POST /v1/databases/{id}/query` は 2025-09-03 で deprecated。
  取得は `GET /v1/databases/{id}` → `data_sources[]` →
  `POST /v1/data_sources/{id}/query` の 3 段。
