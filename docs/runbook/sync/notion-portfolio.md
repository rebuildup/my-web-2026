# Notion → portfolio snapshot の取り込み（operator runbook）

Notion で編集した作品を、公開サイトが読む snapshot に取り込む運用者向けの手順。
公開済み作品の更新は §1.1、新しい画像を含む通常の取り込みは §5 を参照する。
認証情報を持たずに動作を確認する場合は §5.1 の fixture を使う。

## 1. これは何か / 何ではないか

| はい | いいえ |
| --- | --- |
| 公開済み作品だけを定期的に読み取り、D1 の `portfolio_publication` で一世代として原子的に公開する | 定期実行で新規公開したり、Notion に書き戻したりする |
| commit された snapshot を build が読む（bundle は承認済み集合と退避先を兼ねる） | Worker がリクエスト時に Notion を読む |
| 通常の編集は Git 操作・PR・再配備なしで、次回の定期実行から通常 30 分以内に公開する | 「Notion で Publish した瞬間に公開」 |
| サイトは検証済みの D1 世代と bundle の snapshot を読む | 非公開作品も含めて全件を複製する |

既公開作品の通常編集は、09:25/21:25 JST の次回定期実行から通常30分以内に公開する。Git commit、PR、再配備はない。Notion は読み取り専用。新規公開・公開目録・媒体承認・schema・コードの変更は通常のリリース手続に限る。既存の portfolio_project 等は変更しない。

Issue #1787 は Issue #814 の定期実行禁止を、公開済み作品の一方向の読み取りに
限って改めた。通常の取り込みや Notion への書き込みは定期実行しない。

### 1.1 公開済みの作品だけを更新する

既存の snapshot を含む checkout で、まず書き込みなしで確認する。

```sh
infisical run --env=dev -- node scripts/sync/portfolio-notion.mjs --published-only --dry-run
```

`written=false` と `would_upload=0` を確認する。更新候補を確認したい場合は、
使い捨ての作業ツリーで `--dry-run` を外し、`src/portfolio/notion/snapshot.json`
の差分をレビューする。同じ内容なら `unchanged` と表示し、ファイルを更新しない。

対象は `publication.json` が選んだ作品のうち、既存の snapshot と `pageId`・
`slug` が一致し、Notion 上でも `Published` かつ `Public` のページである。
ページが欠落したり、識別子や公開状態が変わったりした場合は中断し、既存の
snapshot を残す。別のページに同じ slug を付けても引き継がない。

画像は公開 `/media/` から取得できる既存オブジェクトとバイトが一致する場合に
再利用する。アップロードは行わない。新しい画像が必要なら、運用者が画像と権利を
確認し、通常の取り込み（§5.5）で扱う。通信や画像の検証に失敗した場合も snapshot
は更新しない。この手順で新しい作品が公開されたり、Notion の内容が書き換わったり
することはない。Worker は引き続き Notion にアクセスしない。

### 1.2 定期実行は D1 の `portfolio_publication` へ原子的に公開する

リリース後に、タグで固定した運用専用の clean な `ops/current`
checkout に切り替えてから運用を開始する。前提は migration
`0015_portfolio_publication.sql` の適用済みであること。launchd は
`RunAtLoad`（ログイン時の追いつき）と `StartCalendarInterval`
（ローカル時刻 09:25 / 21:25）に加えて `StartInterval` 900 秒の
watchdog で下のコマンドを起動する。plist に認証情報は置かない。
Infisical `dev` の認証情報を使うのは、コマンドが起動する取り込み用の
子プロセスだけである。plist の `TZ` は `Asia/Tokyo` で、ホストのシステム
タイムゾーンが JST であることを前提にする。

```sh
node scripts/sync/operations/portfolio.mjs --execute
```

このコマンドはタグで固定した `ops/current` で動き、Notion の読み取りと本番
D1 への世代書き込みを自分で扱う（env のメタデータは明示的に渡す）。
`--execute` を省いた確認では Notion を読み、bundle 済みの承認済みデータとの
比較だけを行い、書き込みも通知もしない。

既に成功した枠は skip する。状態は `.tmp/runs/portfolio-status.json`
（`{slot,checkedAt,generation,revision,result,lastChange}`）、失敗は
`.tmp/runs/portfolio-failure` に記録し、Issue #1787 に一度だけ通知して
次の 15 分枠で再試行する。公開の切り替えは revision の CAS で行い、直前の
世代は `previous_*` 列に保持される。

`node scripts/sync/operations/portfolio.mjs --status` は外部通信や書き込みなしで
最終確認と直近の変更（lastChange）を表示する。失敗通知済み、成功記録なし、または
予定時刻から30分を過ぎても確認できない場合は終了コード1を返す。応答消失などで
書き込み時刻を確認できず、新しい版を再照合した場合は observed（確認時刻）と記録する。

公開後の確認は、production の health / version と、3 つの作品詳細ページの
`portfolio-generation` meta が期待する世代と一致することで行う。HTTP 検証が
失敗しても自動では巻き戻さない。戻す場合は運用者がスケジュールを止めてから
`node scripts/sync/operations/portfolio.mjs --rollback --execute` を明示的に
実行し、保持された前世代を復元する。配信が記録済み世代を返し続ける障害では
前置の配信照合が rollback を止めない（rollback は前置照合を行わず、復元後の
世代を post-commit で照合する）。current 世代のラベルや payload が破損して
いても rollback は `previous_*` の検証だけで進み、破損した current は
verbatim で次の rollback 対象へ繰り越される。

### 1.3 コードリリースを跨ぐ世代の移行

`portfolio_publication` の世代は、その時点の bundle が承認する record 集合に
対してのみ有効である。コードリリースで承認済み集合・媒体情報・リンク宛先の
規則が変わると、旧 deployment が書いた世代は `publishedRecords` に拒否される。
リンク宛先の承認集合には `links` 行・`link` / `video` ブロックに加え、本文
Markdown 内の inline link がレンダラと同じ lexer で正規化した宛先も含まれる。

- **reader**: 拒否された世代は前世代→bundle の順に退避し、公開面は bundle の
  内容を配信し続ける。テーブル未作成・DB エラーは reader 側で握りつぶさない
  ため、**migration `0015` の適用前に reader を含む版を配備してはならない**。
  空テーブル（行なし）は bundle をそのまま返す。
- **writer**: 保存済み世代が現 bundle の規則に適合しない場合、次回実行で
  bundle を基準（baseline）へ rebase する。`previous_*` には bundle 基準を
  seed し、規則に適合しない旧 payload を rollback 対象にしない。rebase の
  前置配信照合は reader が実際に配信する世代（current → previous → bundle
  の退避順で最初に検証を通るもの）を対象にする。rebase 後の行は通常経路に
  戻り、内容が bundle と同じでも 1 度だけ書き込んで治癒する
  （結果は `published` + `rebased`）。digest 不整合は rebase せず失敗として
  通知する — 規則不適合の payload でも、格納ラベルが payload 自身の
  digest と一致しない場合は「旧世代」ではなく破損として扱う。
- **移行の順序**: ① migration `0015_portfolio_publication.sql` を本番 D1 に
  適用 → ② reader を含むリリースを配備 → ③ `ops/current` を新しいタグへ切替。
  ②と③の間も旧タグの writer は旧 bundle の規則で動き続けるため、①より前に
  ②を行ってはならない。移行に失敗した場合は旧版のまま維持し、テーブルが
  存在しない状態で新 reader を動かさない。

launchd の登録・確認・解除は label `dev.rebuildup.my-web-2026-portfolio`
を対象に行う（この文書では登録しない）:

```sh
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/dev.rebuildup.my-web-2026-portfolio.plist
launchctl print gui/$(id -u)/dev.rebuildup.my-web-2026-portfolio
launchctl bootout gui/$(id -u)/dev.rebuildup.my-web-2026-portfolio
```

## 2. Notion 側の前提（owner が行う）

1. **integration を作る。** Notion の Settings → Connections → Develop or manage
   integrations → New integration。type は **Internal**。
   （Public / OAuth ではない。internal connection token は静的で、refresh 経路を
   持たない — ADR-0018 §2.9）
2. **capability を絞る。** 付与してよいのは:

   | capability | 付与 | 理由 |
   | --- | --- | --- |
   | Read content | **必須** | `read_content`。portfolio の本文・property を読む唯一の権限 |
   | Update content | **禁止** | `insert_content`。この platform は Notion に書かない |
   | Insert content | **禁止** | 同上 |
   | Read user information | 任意（現状は不要） | 誰が書いたかを表示しないため |

   `quality/integrations-scope.json` の notion 行が
   `required: [read_content]` / `denied: [insert_content]` を宣言している。
3. **対象 database を接続に共有する。** database ページ右上 `⋯` → Connections →
   作成した integration を追加。**共有を忘れると API は 404 を返す**
   （integration 自体は有効なのに見えない、が最初のつまずきどころ）。
4. **database の property を定義する**（§3）。

### 3. database の形

`Title` は Notion の title property、それ以外は rich text / number /
multi_select / select / checkbox。**名前は完全一致**で読まれる。

| property | 型 | 必須 | 備考 |
| --- | --- | --- | --- |
| `Title` | title | ✔ | 公開タイトル |
| `Slug` | rich_text | ✔ | `[a-z0-9][a-z0-9-]{0,127}`。Notion で編集できる識別子 |
| `Summary` | rich_text | ✔ | 一覧に出る 1〜2 文 |
| `Role` | rich_text | ✔ | 仕事の種類。表示ラベルは `Kind`（Issue #813 の語彙決定）。property 名 `Role` の改名は Issue #813 の未解決項目 |
| `PeriodStart` | number | ✔ | 西暦（例 `2024`） |
| `PeriodEnd` | number | | 未完了なら空 |
| `Period` | rich_text | | 表示用の期間文字列（例 `2024`） |
| `Facets` | multi_select | ✔ | `develop` / `video` / `design` / `other` |
| `Technologies` | multi_select | | 自由記述 |
| `Status` | select | ✔ | `Published` / `Draft` / `Archived`。**`Published` だけが公開対象** |
| `Visibility` | select | ✔ | `Public` / `Unlisted` / `Draft`。**`Public` だけが公開対象** |
| `Pinned` | checkbox | | 一覧の先頭に固定 |
| `Order` | number | | 小さいほど先 |
| `Links` | rich_text | | 1 行 1 リンク: `<kind> <url> [label]`。kind は `repo` / `demo` / `release` / `article` / `shop` / `video` / `other`。URL は https のみ |

### 本文（page body）の形

本文は **順序付き block 列**（snapshot schema `portfolio-notion-snapshot.v2`）。
固定の節語彙は無い — 見出しは著者が自由に付ける。block は出現順に
`heading` / `paragraph` / `quote` / `list` / `code` / `divider` / `media` /
`video` / `link` のいずれかになる。

使える Notion block: paragraph / heading_1-2-3 / bulleted list /
numbered list / quote / code / divider / image（source は `file` または
`external`）/ bookmark（http/https のみ）/ video（`external` のみ。
`file` upload は `video_source_unsupported` で拒否）。**それ以外は error**
（黙って落とさない）: `has_children` を持つ block は
`nested_block_unsupported`、未知 type は `unsupported_block`。
連続する同種 list item は 1 つの `list` block に畳まれる。

- `image` は ingest 時にバイトを取得して SHA-256 で
  `portfolio/notion/<sha256>.<ext>` に入れ（既存オブジェクトと同一バイト
  ならその key を再利用）、本文には `media` block（record の `media`
  配列への index）として残る。**Notion の署名付き URL（約 1 時間で失効）
  は本文にも snapshot にも書かない**。policy が拒む type（SVG 等）は
  block ごと記録から外れ、後続の `media` index は繰り上がる。
- `bookmark` は `link` block（label + URL）になる。
- `video`（external）は `video` block（URL + caption label）になる。
- 本文が divider だけ等で実質空なら `empty_body` で拒否する。

権利は `quality/licensing/license-inventory.json` でオフライン判定し、Notion の画像ごとに snapshot の `media[].rights` へ保存する。`recordEvidenceStatus` は画像が1件以上あり全件が `recorded` のときだけ `reviewed`、それ以外は `unreviewed` を返す。旧サイトの公開決定とは分け、確認状態を本文に転記しない（#1740）。

v1（6 節固定）の snapshot / record は
`portfolio-notion-snapshot.v1` marker で引き続き受理されるが、新規の
取り込みは常に v2 を書く。

**`Draft` のページは validate せず skip する**（Issue #889 follow-up、
ADR-0018 §2.3 参照）。`Status` を最初に読み、`Draft` なら required
property・本文・image を一切検証せず、`skipped page=<id> slug=<slug>
reason=draft` の1行と final line の `skipped_draft=N` で報告する。
`Published`（Public / Unlisted）と `Archived` は従来どおり全件検証し、
欠落があれば error のまま中断する。`Status` が無い / 未知の値も error
（`unknown_status`）のまま。skip は findings ではなく、報告される状態である。

**配信 policy が拒む image type は skip**（同 follow-up）。バイトを取得した
結果の content-type が配信 allowlist（`src/http/media/router.ts`。SVG は
意図的に含まない）に無い場合のみ `media_skipped page=<id> block=<id>
code=media_content_type_refused detail=declared` を出してその block を記録から
外し、final line の `media_skipped=N` に計上する。それ以外の失敗
（transport / 非 200 / timeout / size超過 / 判定不能）は従来どおり中断し、
**何も書かない**。allowlist 自体は広げない。

## 4. secret の置き場所

| 項目 | 値 |
| --- | --- |
| **名前** | `NOTION_TOKEN` / `NOTION_PORTFOLIO_DB_ID` |
| 値 | **この文書にも repo にも Issue にも書かない**。operator が Infisical に直接入れる |
| Infisical 環境 | **`dev`**（理由は下記） |
| Infisical path | `/`（`scripts/infisical/seed.mjs` の既定と同じ） |
| `cloudflare.config.ts` secret bindings / `REQUIRED_RUNTIME_SECRETS` (`scripts/_cloudflare/contract.mjs`) | **入れない** |
| `scripts/run/deploy-inner.mjs#REQUIRED_RUNTIME_SECRETS` | **入れない** |
| `NOTION_PORTFOLIO_DB_ID` | secret ではない。`--database-id` で渡すか、env に置く（**`--database-id` が env より優先**） |

**なぜ `dev` か。** これは本番 runtime secret ではなく **運用者ローカルの
credential** である。根拠:

| 事実 | 帰結 |
| --- | --- |
| `pnpm build` は Notion の取り込みを呼ばない（実測: `vite build` → `build-tools` → `check-client-bundle`） | build のたびに token を要さない |
| Worker は Notion を読まない（snapshot を bundle しているだけ） | runtime secret ではない |
| 公開済み作品の定期読み取りは build と分けて実行する（ADR-0018 §2.2） | 通常の CI や Workers Builds に token は渡さない |
| `REQUIRED_RUNTIME_SECRETS` / `cloudflare.config.ts` secret bindings に名前を足さない | `prod` に置くと「宣言されていない prod secret」になり、`cf:config:drift:check` の観点で乖離する |

つまり `prod` に置くのは **本番 runtime が読む secret だけ**にする。

**なぜ `secrets.required` に入れないか**: それは *Worker が runtime で読む* secret の
宣言である。`NOTION_TOKEN` は offline tooling の credential で、Worker の
import graph に入らない。加えて `quality/integrations-scope.json#allowlist.entries`
が空のうちは、integration 名を `secrets.required` に足すと
`pnpm run integration:scope:check` が error を出す（allowlist は owner だけが
書ける — ADR-0018 §5）。

値を入れる操作（operator が自分の shell で実行する。agent は実行しない）:

```sh
infisical secrets set NOTION_TOKEN --env=dev --path=/
infisical secrets set NOTION_PORTFOLIO_DB_ID --env=dev --path=/
# プロンプトに値が現れる。stdout に値は出ない。
```

`infisical secrets --env=dev --path=/` / `infisical secrets get ... --plain` の
ような **値を列挙するコマンドは禁止**（AGENTS.md §4、Issue #139）。

## 5. 実行手順と期待結果

### 5.1 token 無しで全経路を検証する（今すぐできる）

```sh
node scripts/sync/portfolio-notion.mjs \
  --fixture scripts/fixtures/notion-portfolio/portfolio.json \
  --dry-run
```

期待:

```
synced records=3 digest=sha256:148e88ed1be3… written=false
exit=0
```

`records=3` は fixture の 3 ページ。うち 1 ページは `Draft` + `Unlisted` で、
公開面には出ない（`publish.ts` が落とす）。**この実行はネットワークを使わない。**

### 5.2 token を入れた後の最初の実行（2026-11-01 に実施済み）

```sh
# DATABASE_ID は env（NOTION_PORTFOLIO_DB_ID）から来るので、指定は任意
infisical run --env=dev --path=/ -- node scripts/sync/portfolio-notion.mjs --dry-run
```

期待（dry-run なので何も書かない）:

```
synced records=<N> digest=sha256:<16桁>… written=false
exit=0
```

`<N>` は data source のページ数。**ここで `records=0` なら共有忘れ**（§2 手順 3）、
`refused page=… ` 行が出たら本文の形が §3 の語彙から外れている。

**configured id は database id でも data source id でもよい**（2026-11-01 追加）。
Notion の data-source model では 1 つの表に 2 つの id があり、UI からコピーできるのは
たいてい data source id である。CLI はまず `/v1/databases/{id}` を読み、404 のとき
同じ値を data source id として query する。どちらでも解決しなければ 404 で止まる
（別の表を黙って選ぶことはない）。

**property 名は §3 の表と完全一致している必要がある。** 違う名前の
database を指していると、1 ページについて property の数だけ
`missing_property` が出る。まず `data source` の property 名を確認する
（値を出す必要はない。名前と種別だけで足りる）。

#### 2026-11-01 の実行結果（owner が `dev` に secret を投入した後）

| 段 | 結果 |
| --- | --- |
| token / id の存在 | どちらも注入された（`infisical run` は 7 secret を注入） |
| `GET /v1/databases/{id}` | **404** — configured id は database id ではなかった |
| `GET /v1/data_sources/{id}` | **200** — data source id として解決。property は 3 件（`名前: title` / `タグ: multi_select` / `作成日時: created_time`） |
| `POST /v1/data_sources/{id}/query` | **200** — 1 ページ |
| mapping | `missing_property` 7 件 + `unknown_status` / `unknown_visibility` / `missing_motivation` = **1 ページ / 9 件**で refuse。何も書いていない（exit 1） |
| 判定 | 読めるが、**§3 の property schema を持たない data source を指している**。§2 の database を作り、property を §3 の名前で用意するか、正しい id に差し替える |

これは code の欠陥ではなく、owner 側の database 準備待ちである。
`--dry-run` は何も書いていないので、この状態で repo は無変更。

問題がなければ本実行:

```sh
infisical run --env=dev --path=/ -- \
  node scripts/sync/portfolio-notion.mjs --database-id <DATABASE_ID>
```

期待:

```
synced records=<N> digest=sha256:… written=true
exit=0
```

すると `src/portfolio/notion/snapshot.json` が書き換わる。差分を確認し、
commit する。

2 回目以降、内容が変わっていなければ:

```
unchanged records=<N> digest=sha256:… written=false
```

### 5.3 database id の探し方

Notion で database を開いたときの URL の `?v=` より前の 32 桁 hex
（`https://www.notion.so/<workspace>/<32桁>?v=<view>`）。API はこれを
`database_id` として受け付ける。**workspace id ではない。**

### 5.4 exit code

| code | 意味 | 次にすること |
| --- | --- | --- |
| 0 | 書いた / 変わらない / `unavailable` を記録した | `git diff` を見る |
| 1 | 本文が語彙から外れている / 生成物が契約を通らない | 表示された `refused page=… <code> at=… expected=…` を直す |
| 2 | 引数が誤り | `--help` |
| 3 | credential 不在 / 401・403・404 / ネットワーク | §2 の共有と token を確認 |

### 5.5 `--r2-target=production` の credential 配置

production への media upload / reuse scan を伴う実行は、1 プロセスで
**Notion credential（`dev` env）と R2 scoped credential（`prod` env）の
両方**を必要とする。`infisical run` は 1 env しか注入しないため、
**nested で合成する**（2026-12-29 実測で `r2_list_failed` /
`missing credential: NOTION_TOKEN` の gap を解消）:

```sh
infisical run --env=prod -- infisical run --env=dev -- \
  node scripts/sync/portfolio-notion.mjs --r2-target production
```

外側 `prod` が `CLOUDFLARE_R2_API_TOKEN` を、内側 `dev` が
`NOTION_TOKEN` / `NOTION_PORTFOLIO_DB_ID` を注入する。外側の env は
内側の `infisical run` にそのまま引き継がれる。

`NOTION_TOKEN` を `prod` に置くことは §4 の方針に反するため、この
nested 手順を正規形とする。実測の経緯は
[`docs/verification/portfolio/notion-sync-r2-2026-11-26.md`](../../verification/portfolio/notion-sync-r2-2026-11-26.md) §3。

## 6. 反映の流れ（編集 → 公開）

既公開作品の通常編集（本文・property の更新）は定期経路を通る:

```
Notion で本文を編集
  → launchd が 09:25/21:25 JST（+ 15 分 watchdog）に
    scripts/sync/operations/portfolio.mjs --execute を起動
  → Notion を読み取り専用で読み、bundle の承認済み集合と照合
    （動画の宛先は完全一致、その他のリンクは bundle が既に持つ
    宛先 URL の集合に限る。未承認の宛先を含む世代は拒否される）
  → 検証済みの世代を D1 portfolio_publication へ CAS で原子的に公開
  → Worker が次のリクエストから新しい世代を配信
  → 通常 30 分以内に公開面が変わる（Git commit / PR / 再配備なし）
```

新規公開・公開目録・媒体承認・schema・コードの変更は従来どおり手動経路:

```
Notion で本文を編集
  → 運用者が通常の取り込みを実行
  → snapshot.json の差分を review して commit
  → PR → release branch → main
  → Cloudflare Workers Builds が deploy
  → 公開面が変わる
```

手動経路の遅延は「次の build まで」であり、意図された仕様である。

### 6.1 commit する snapshot のキーは「deploy 先の bucket」に存在しなければならない

`planMedia` は**同一バイトの既存 object を再利用**する（`reused=N`）。つまり
取り込み先 bucket に `portfolio/<slug>/thumbnail/<sha>.jpg` があれば、snapshot は
content-addressed な `portfolio/notion/<sha>.jpg` ではなく**その key を指す**。

そのため `--r2-target=local` で取り込んだ snapshot をそのまま commit すると、
local bucket にしか無い key が本番の公開面を指し得る（2026-11-06 の再 ingest で
実際に 3 件発生 — `docs/verification/portfolio/notion-reingest-2026-11-06.md` §5）。

commit 前の確認（読み取りのみ・値は出さない）:

```sh
# snapshot が参照する全 key を、本番の media origin で存在確認する
node -e '
const s=require("./src/portfolio/notion/snapshot.json");
console.log([...new Set(s.records.flatMap(r=>r.media.map(m=>m.r2Key)))].join("\n"));
' > /tmp/keys.txt
while read -r k; do
  c=$(curl -s -o /dev/null -w "%{http_code}" -I --max-time 25 "https://media.rebuildup.dev/$k")
  [ "$c" = "200" ] || echo "$c $k"
done < /tmp/keys.txt
```

404 が 1 件でも出たら commit しない。直し方は 2 つだけ:

1. 同じバイトが `portfolio/notion/<sha>.<ext>` に存在するなら、snapshot の key を
   そちらへ戻す（バイトは失われない）。
2. 存在しないなら `--r2-target=production --execute` で object を投入する
   （owner の実行判断が要る）。

「local で見えたから本番にもある」は根拠にならない。

## 7. 失敗時の読み方

| メッセージ | 意味 |
| --- | --- |
| `missing credential: NOTION_TOKEN is not set` | env が無い。exit 3。何も書いていない |
| `missing target: pass --database-id or set NOTION_PORTFOLIO_DB_ID` | id が無い。exit 3 |
| `credential rejected or integration not shared with the database` | 401/403。token 不正 or 共有忘れ |
| `not found while reading the database (...)` | 404。configured id が database id でも data source id でもない、または共有忘れ |
| `not found while reading the data source (...)` | 404。data source としても解決しない。id の誤り or 共有忘れ |
| `database has N data sources; the portfolio must be exactly one` | 複数 data source。**owner の判断が要る**（どの source が portfolio か） |
| `database has no data source (...)` | 2025-09-03 未満の形。共有を確認 |
| `sync failed: request timed out` / `network request failed` | 一次障害。exit 3、何も書かない |
| `refused page=… <code> at=… expected=…` | 本文の形。ADR-0018 §2.3 の語彙に直す |
| `refused … missing_property at=property <Name>` | data source に §3 の property が無い。**property 名が違う**のが典型（下記） |
| `sync aborted: N page(s) could not be mapped (M finding(s))` | 1 ページが複数の property で落ちうるので、ページ数と指摘数を分けて出す |
| `skipped page=… slug=… reason=draft` | `Draft` ページを validate せず skip した（error ではない）。final line の `skipped_draft=N` に計上 |
| `media_skipped page=… block=… code=media_content_type_refused detail=…` | バイトは取得できたが配信 allowlist が拒む type（SVG 等）。その block のみ skip（`media_skipped=N`）。allowlist は広げない |
| `media refused page=… block=… code=…` | 画像バイトの取得に失敗（`media_download_failed` / `media_too_large` / `media_content_type_refused` など）。exit 1、**何も書いていない** |
| `sync aborted: media ingest failed code=…` | R2 の list / dedupe scan が失敗（`r2_list_failed` / `r2_scan_failed` / `r2_scan_budget_exceeded`）。同一バイトを保証できないため書かない |
| `sync aborted: media upload failed code=…` | R2 への put に失敗（`media_upload_failed`）。**snapshot は書いていない**（オブジェクトが無いファイルを正本にしない） |
| `unavailable records=N reason=source_error` | 429 / 5xx。**最後の既知内容を保持したまま** `availability: unavailable` を記録した |
| `sync aborted: unavailable reason=…` | `--published-only` で通信障害。exit 3。snapshot は変更していない |
| `sync aborted: published identity, visibility or content changed outside the contract` | 対象ページの欠落、識別子・公開状態の変更、または取り込み不可の本文。対象を差し替えず、§1.1 の条件を確認する |
| `sync aborted: published media missing or refused` | 既存の公開オブジェクトで画像を検証できない。レビューを経て通常の取り込みで扱う |
| `refusing to write the snapshot: it contains a token value` | 防御機構。**commit しないで**、何が起きたか報告する |

## 8. やってはいけないこと

- token の値を echo / printenv / log / Issue / PR / commit のどこにも出さない。
- `REQUIRED_RUNTIME_SECRETS` / `cloudflare.config.ts` secret bindings に `NOTION_TOKEN` を足さない。
- 定期実行に `--published-only` を付けずに取り込みを実行しない。
- `quality/integrations-scope.json#allowlist.entries` を agent が書かない
  （owner の記録である）。
- `snapshot.json` を手で編集しない。気づかないうちに契約から外れ、reader が
  `null` を返して**CMS 分が丸ごと非公開になる**（fail-closed なので静かに起きる）。

## 9. 未決事項（owner）

1. `quality/integrations-scope.json#allowlist.entries` へのエントリ追加
   （形式案: `docs/migration/notion-cms-integrations-scope-draft.md` §4）。
2. ledger の notion 行 `grant` は `public_integration_oauth_token` だが、本実装は
   **internal connection token** を使う。`token_retention.refresh` の
   「Notion issues no refresh token」も vendor 文書（2026-11-01 確認）と食い違う
   （OAuth は `refresh_token` を返す）。ledger は owner 専管のため agent は編集
   していない。→ `docs/migration/notion-cms-integrations-scope-draft.md` §5。
3. integration token の実体（database id、発行日）。値は Issue に書かない。

## 10. 書き込み（単発）— レガシーのメディアと本文の投入

`scripts/write-portfolio/to-notion.mjs` は、旧サイトの SQLite に入っている
ポートフォリオ画像を Notion のページへ入れる **単発** の operator 操作である。
ADR-0018 §2.11。

```sh
# 計画だけ（外部へ書かない）
pnpm exec infisical run --env dev -- node scripts/write-portfolio/to-notion.mjs --dry-run

# 実行（state が無い初回は --state を明示する）
pnpm exec infisical run --env dev -- \
  node scripts/write-portfolio/to-notion.mjs --apply --state .tmp/notion-write-state.json
```

- 出力は status-only（件数・バイト数・理由コード）。トークンもレスポンス本文も出さない。
- `--state` は再実行の冪等性の唯一の根拠である。失うと再実行は
  `--allow-duplicates` 無しでは拒否される（fail-closed）。
- 帰属は `media.content_id` ではなく **DB が持つ唯一の `contents.id`** で決める。
  25 行は `content_id` が NULL だが、その DB が作品を所有している。
- 1 件の失敗で全体を捨てない。失敗は件数として報告され、終了コード 1 になる。
- 実行したら `docs/verification/portfolio/notion-write-log.md` に 1 行追記する。

### 記事本文の投入（2026-11-04、単発・使い捨て）

本文の投入は、リポジトリに残さない**使い捨ての operator スクリプト**で 1 回だけ
実行した（ADR-0018 §2.11）。手順の要点だけを残す:

1. SQLite から記事構造を抽出する。`markdown_pages.body` の
   `<Image>` / `<Bookmark>` / `<Spacer>` / `<Html>` を順序どおりに解釈し、
   見出し・段落・画像・リンク・区切りの列にする。
2. 帰属は `frontmatter.slug`。DB のファイル名ではない（§2.11 決定 5）。
3. ページ本文は `Motivation` / `Implementation` / `Evidence` の 3 区画。
   旧記事の見出しは `heading_3` に落として原文のまま残す。
4. 画像は `<Image>` が現れた位置に `image` ブロックとして挿入する。
   本文に参照の無い画像は `Evidence > Media` にまとめる。
5. 追記が成功した後にだけ、既存のスキャフォールド（2 ブロック）を削除する。
6. 実行後は `notion-write-log.md` に 1 行追記する。

本文 writer を**恒久化していない**理由: 1 回の移行でしか使わず、契約
（本文の構造）がまだ固まっていない。2 回目が必要になったら Issue を立てて
`scripts/write-portfolio/to-notion.mjs` に統合する。
