# #1748 → release-0-26-7 全体評価（比較軸と実測）

- 対象 head: `c943e3e6f`（release-0-26-7 = public-candidate `0c1990958` + version/publication stage）
- 比較対象: 本番 `https://rebuildup.dev`（v0.26.6）/ my-web-2025（情報・操作の正本、`.reference/my-web-2025` ソースおよび監査コメント 8154799741 のギャラリー参照）
- 実測日: 2026-12-29。candidate は `vite preview`（seeded local D1）— **データ量の差は production D1 ではなく seed 由来であり得る**。構造・契約・描画の差分として読むこと。

## 1. 比較軸と実測

| 軸 | production (0.26.6) | candidate (0.26.7) | 判定 |
|---|---|---|---|
| portfolio index の総件数表示 | 「公開 74 件」「表示 71 件」 | 「すべて 74」pager 3頁 | **一致**（旧指摘の 79 件表記は現行 build では再現せず。D1 専用の正当作品を削除していない） |
| 種別 view | `?view=` パラメータは実質無効（3 URL で同一 DOM） | all/design/video/develop が実際に絞り込み（facet 74/37/29/17） | **改善**（2025 の All/Develop/Video&Design に対応する探索面が成立） |
| 一覧タイルの cover | text-only tile 13/27（img 非含有 link） | all/design/video で text-only 0、develop view で 12 | **改善**（legacy-thumbnails 35件補完 + v2 media で cover 欠落は develop view の文字カード仕様に限定） |
| 詳細記事の構成 | 固定6節（Motivation 等） | v2 ordered body「記事 / Article」単一面 | **仕様変更**（#1473 確定仕様どおり。74/74 slug で DOM 検証済み） |
| 本文⇔§07 Links 重複 | 重複残存（cclub-brochure-2025 の X リンク等） | `withoutCanonicalLinkItems` で 0 | **修正済み** |
| ページャ | activity pager が 390px で折返し | icon-only 化で 1 行 | **修正済み** |
| スクロール復元 | — | location.state.__TSR_key 不整合は upstream 既知挙動と同一（計測 artifact と確定、コード変更なし） | **非退行** |
| Home 重なり | settle 後 33.0px(1280)/21.0px(390) | 同値 | **一致** |
| /now vs /activity 日付 | 観測日 2026-12-28 で一致 | 同じく一致（seed データでも同規則） | **一致** |
| overflowX / undefined / NaN | 全 14 route × 2 viewport で 0 | 同じく 0 | **一致** |
| /activity 情報量 | len 3487 / links 148 / 全件フラット表示 | len 1163 / links 50 / 近況5件 + archive 20件/頁 pager + 年 facet | **仕様変更（退行ではない）** — `ba7c0925c` 系の再設計面。`MY_WEB_2026_DATA_SOURCE=production-readonly` の dev server で production D1/R2 を読んで再計測: 次へ操作で全頁を巡回し **74/74 slug** が `/portfolio/` リンクとして存在することを確認。prod が `2026-01-01` と出す箇所は candidate では Notion 著作 `periodLabel`（`2026` / `2025.11.08 公開`）を表示 — 年精度の仮日付ではなく著者記述を出す方が faithful |
| /about 画像 | imgs 2 | imgs 16 | candidate 側が豊富（退行ではない） |
| /links | len 906 / extLinks 15 | len 462 / extLinks 15 | 外部リンク数は一致。本文量差は seed/構成差の範囲 |

## 2. 2025（情報・操作の正本）との対応

| 2025 の操作 | candidate の対応面 | 状態 |
|---|---|---|
| All ギャラリー（グリッド） | `/portfolio`（all view、4列/2列タイル） | あり |
| Develop ギャラリー（交互配置＋ページ送り） | `/portfolio?view=develop`（pager あり） | あり（文字カード混在は監査指摘どおり残課題） |
| Video & Design（masonry） | `/portfolio?view=video` `/portfolio?view=design` | あり（masonry ではなくタイル grid。旧装飾復刻は監査が不要と明記） |
| 作品詳細の記事 | v2 ordered body（Notion の block 順そのまま） | #1473 で新設。旧6節固定を撤廃 |

## 3. 未解決・要フォロー

1. **v2 実画像レビュー（人間ゲート）**: `1748-shots@91370d32d` の 148 枚。DOM sweep は全緑だが、組版・余白・cover の意味は監督目視が必要。
2. ~~**/activity の production 突合**~~ → **解消**: `dev:production-data`（production-readonly bindings）で再計測し、pager 全頁巡回で **74/74 slug** の存在を確認。差分は seeded D1 ではなく面の再設計（近況+archive pager + 年 facet + 著作 periodLabel）由来。
3. **develop view の文字カード混在**: 監査が「白い文字カードとサムネイルカードの混在、行の間延び」を残課題として指摘。v2 とは独立の一覧面の課題であり、本 release のブロッカーとするかは監督判断。
4. **multislicer §07**: CMS links に GitHub repo が無く 3 件表示 — Notion 側の人間編集待ち（コード外）。

## 4. 結論

監査 8154799741 の必須是正 1（v2 contract）・2（反例と cleaner scope）は完了。3（本評価）は本書で実測を固定。4（release 枝・head-ref policy）は `release-0-26-7` / PR #1751 で充足。5（データ操作監査）は #1597/#1610 に固定済み。残るのは v2 実画像の監督レビューと freeze 後の全正規ゲート。
