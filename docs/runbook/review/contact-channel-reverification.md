# Contact channel の公開レビュー (Issue #1558)

> このファイル名は Issue #833 当時の「定期再検証」手順を指す。Issue #1558
> (owner 決定 2026-12-24) で **日付ベースの監査モデルは廃止** され、
> 手順は「公開・退役のレビュー」に置き換わった。パスは既存の参照
> (`quality/text/editorial-approvals.json`) を壊さないため据え置く。

`/contact` の channel 記録（`src/contact/channels.json`）を管理する契約は
**1 つ** だけである。

| 契約 | 決めること | 実装 |
| --- | --- | --- |
| **公開** | その channel を訪問者に見せるか | `active: true`（`src/contact/schema.ts#selectPublishedChannels`） |
| **記録の妥当性** | その channel が経路として成立するか | https URL / kebab-case id / `service` / `handle` / `purpose` が揃うこと（同 `ChannelsFileSchema`、module 評価時に fail-closed） |

**日付は存在しない。** 記録に `verified_at` は無く、page / loader / meta の
どこにも検証日・経過日数・「要再検証」・監査件数は出ない。訪問者が読むのは
「どの経路が、何の用件で使えるか」だけである。したがって:

- 時間が経っても channel は消えない（消すのは owner の `active: false`）。
- 日付を新しくしても、到達しなくなった channel は生き返らない。

## 実行主体

- **実行主体**: owner。agent は「その経路が本人に届くか」を確認できないため、
  channel の公開判断そのものは owner の作業。
- **頻度**: channel を追加・退役するとき。定期実行は無い（定期実行が
  必要だったのは日付モデルの方で、そのモデルは廃止された）。

## 手順

1. `/links` に掲載済みの公開アカウントか確認する。**未公開のメールアドレス・
   電話番号・私的 DM・非公開アカウントを推測して載せない**（Issue #1558 の
   不変条件）。`/links` が公開アカウントの正本。
2. `src/contact/channels.json` を編集する。
   - 追加/公開: `active: true` にし、`service` / `handle` / `purpose` /
     https URL を埋める。`$note` に「何の用件でここへ来るのか」を書く。
   - 退役: `active: false` にし、`$note` に退役理由と日付を書く（記録は
     消さない。なぜ載せなくなったかが次の判断の材料になる）。
3. リポジトリとしての URL を個人の連絡経路として載せない。サイト自身の
   リポジトリは `/links` と footer から辿れる。
4. `pnpm run typecheck` と `npx vitest run src/contact` を通し、
   `node scripts/check-public/private-ids.mjs` で公開文言への内部 ID 混入が
   無いことを確認する。
5. 公開文言（日本語 copy）を変えた場合は copy-editorial 承認ゲートの対象。
   `quality/text/editorial-approvals.json` に記録を作り owner レビューを待つ
   （gate の `not run` は advisory）。

## 公開面への影響

- `active: true` の channel だけが `/contact` に出る。順序は `purpose`
  （採用 → 制作依頼 → 技術 → 配布 → その他）、同順位は label 順で安定する。
- 公開 channel が 0 件なら空状態 1 種だけが出る（件数の内訳は出さない）。
  空状態もまた「`/links` を見る」という 1 つの経路を示す。

## この runbook がやらないこと

- 監査スクリプトは無い。`scripts/check-contact/` は Issue #1558 で削除した
  （日付モデルの廃止に伴い、監査対象そのものが消えた）。
- `channels.json` を自動で書き換えるものは無い。公開判断は常に owner の編集。
