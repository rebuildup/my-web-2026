# ADR-0031: Notion portfolio snapshot の ordered body 契約（v2）

- Status: Accepted（2026-12-29、Issue #1473 — #1748 監査コメント
  8154799741 の ingest 契約差し戻しを受けた実装）
- Issue: my-web-2026#1473
- 関連: ADR-0018（Notion を portfolio CMS の source of truth とする
  決定。§2.3 の交換形式と拒否規則のうち「節語彙」部分を本 ADR が更新）、
  Issue #889（image / bookmark の ingest）、Issue #1748

## 1. 背景

ADR-0018 §2.3 は本文を **6 つの固定 level-2 節**
（Motivation / Architecture / Constraints / Implementation / Evidence /
Retrospective）に射影する契約だった。2026-12 の live DB 実測でこの前提が
崩れていることが判明した:

- 公開 74 ページ・985 block。block 語彙は `image` / `paragraph` /
  `heading_2` / `bulleted_list_item` / `video` / `bookmark` / `divider`
  の 7 種のみで、`has_children` を持つ block は 0 件。
- `heading_2` のテキストは全文書で一意の自由記述（約 26 ページ）か、
  見出し自体が無いフラット構成（約 48 ページ）。6 語彙のいずれにも
  一致しないため、mapper は公開レコード **全件**を
  `unknown_section_heading` で拒否していた。

つまり著者は既に「作品ごとに異なる構成の記事」を書いており、契約側が
著者の実態に追従していなかった。選択肢は (a) 著者に 6 節へ本文を
戻させる、(b) schema v2 で順序付き block 列を受理する、の 2 つで、
(a) は著者の表現を契約に合わせる逆転であり公開面の情報量も失うため
(b) を採用した（Issue #1473 の確定仕様）。

## 2. 決定

snapshot schema を `portfolio-notion-snapshot.v2` とし、record の本文を
**順序付き block 列** `body` にする。block 型は判別共用体で閉じる:

`heading{level:1|2|3}` / `paragraph{markdown}` / `quote{markdown}` /
`list{ordered,items[]}` / `code{language,code}` / `divider` /
`media{index}` / `video{url,label}` / `link{label,url}`

- `media.index` は record 内 `media` 配列への参照であり、R2 key では
  ない。投影時（`publish.ts`）に `r2Key` へ解決する。index が
  `media.length` 以上を指す record は契約で拒否する。
- v1 record（`sections`）と v2 record（`body`）は union で共存し、
  snapshot の `schema` marker と record 形状の一致を superRefine で
  強制する（混在 file は拒否）。v1 snapshot は引き続き受理される。
- mapper（`scripts/_notion/mapper.mjs`）は連続する同種 list item を
  1 つの `list` block に畳み、`has_children` は
  `nested_block_unsupported`、未知 type は `unsupported_block`、
  video の `file` source は `video_source_unsupported`、本文が実質
  空なら `empty_body` で拒否する。bookmark は `link`、image は
  `media` descriptor + `media` block になる。
- ingest（`scripts/sync/portfolio-notion.mjs`）は policy が拒む image
  （SVG 等）を block ごと落とすため、`media` index を生き残った
  descriptor 列へ **remap** する。remap 不能な index は残さない
  （契約が fail-closed で検出する）。
- 投影（`publish.ts`）は v2 record を `bodyBlocks` としてそのまま
  project に載せ、v1 用の markdown cleaner は **一切適用しない**
  （cleaner は migration 残滓の修復であり、著者が書いた本文を
  書き換える根拠を持たない）。
- 描画は `PortfolioBody` が block 列を順にレンダリングし、
  `PortfolioDetail` は `bodyBlocks` がある project で 6 セクション
  構成を使わず単一の記事面を出す。
- CMS merge（`cms-merge.ts`）は `bodyBlocks` を CMS 優先でマージする。
- 公開の原子切り替え（Issue #1787、2026-12-31 追記）：
  #1787：定期処理は既公開作品だけを一世代にまとめ、D1 の
  portfolio_publication で直前の世代を保持して原子的に切り替える。
  公開目録・識別子・承認済み媒体の根拠は配備物に固定する。通常の
  編集では Git 操作や再配備を行わず、Worker は Notion に接続しない。
  block 契約そのものは変わらず、世代の payload はこの契約で検証
  された record 列を運ぶ。

## 3. 影響

- 公開面: v2 snapshot の project は固定 6 節ではなく Notion の
  block 順そのままの記事面になる。v1 record を持つ D1 側 project は
  従来どおり 6 節で描画される。
- 契約: `src/portfolio/notion/contract.ts` が v1/v2 union を所有し、
  `schema.ts` の `PortfolioBodyBlock` が描画側の型を所有する。
  cleaner（`exhibit.ts`）の適用範囲は v1 投影に限定されることが
  コメントで明記されている。
- 運用: runbook（`docs/runbook/sync/notion-portfolio.md` §3）の本文
  契約記述を v2 に更新した。`--r2-target=production` の credential
  合成手順（§5.5）も nested `infisical run` の実測済み手順に更新した。
- 残る人間判断: Notion DB のプロパティ設計（slug / status 等）は
  変更していない。block 語彙を将来広げる場合は mapper と契約の
  両方を同時に更新する。
