# `/portfolio` を「4 つの見方」に分けた再構成 — 実測記録

Issue #1556（親: #1551 v0.26.3 本番再監査）。owner 指摘は

> カテゴリごとに見たい情報が違う。全部を 1 つのカード列に押し込むのではなく、
> 見方ごとに構成を変える。PC は Home の座標に合わせる。

で、この記録はその再構成後の**実描画**を測ったものである。数値の出所は
`docs/verification/portfolio/views-1556-measurements.json`（機械生成）で、
本文の表はその転記ではなく同値であることを `node -e` で確認している。

## 1. 何を測ったか

| 項目 | 値 |
| --- | --- |
| 対象 surface | `/portfolio`（`?view=all\|development\|video\|design`）と詳細 1 枚 |
| 描画元 | `src/portfolio/components/gallery/views.tsx` + `src/routes/portfolio/index.tsx` |
| データ | `pnpm run dev:production-data`（読み取り専用・実 R2 メディア 74 点） |
| 条件 | 1280×900 / 1440×900 / 390×844（`deviceScaleFactor: 1`） |
| ブラウザ | Chromium（`@playwright/test`） |
| 再生成 | `node scripts/capture-portfolio/views.mjs http://localhost:15911 --out docs/verification/portfolio/views-1556-measurements.json` |
| 合否契約 | `tests/browser/portfolio/views.spec.ts`（同じ性質を pass/fail で持つ） |

計測は撮影ではなく **assertion 付きの測定**である（`node .tmp/measure-1556.mjs` は
40 項目、全 PASS）。ページング・URL 往復・クライアント遷移・
`aria-current` の一意性も同じ harness で測っている。

## 2. 実測（4 見方 × 3 幅）

`canvas` は本文カラムの実測幅。Home の座標（`sizes.page` を gutters で
挟んだ 1024）に一致し、**PC で 1024 を超えない**ことが要件である。

| 幅 | view | canvas | 構成 | ページ高 | 横 overflow | 実画像 | 「プレビュー未登録」 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1280 | all | 1024 | 4 トラック（grid） | 1,605 | 0 | 12 | 0 |
| 1280 | development | 1024 | 1 行 1 展示（行内 12 トラック / 7+5） | 5,660 | 0 | 12 | 0 |
| 1280 | video | 1024 | 2 トラック・16:9 + 再生マーク | 3,139 | 0 | 4 | 0 |
| 1280 | design | 1024 | 3 段（CSS `columns`、比率保持） | 2,650 | 0 | 10 | 2 |
| 1440 | all | 1024 | 4 トラック（grid） | 1,605 | 0 | 12 | 0 |
| 1440 | development | 1024 | 同上 | 5,660 | 0 | 12 | 0 |
| 1440 | video | 1024 | 同上 | 3,139 | 0 | 4 | 0 |
| 1440 | design | 1024 | 同上 | 2,650 | 0 | 10 | 2 |
| 390 | all | 358 | **2 トラック**（一望性を保つ） | 2,620 | 0 | 12 | 0 |
| 390 | development | 358 | 1 トラック（縦積みの再構成） | 6,753 | 0 | 12 | 0 |
| 390 | video | 358 | 1 トラック | 4,882 | 0 | 4 | 0 |
| 390 | design | 358 | 1 トラック | 6,546 | 0 | 10 | 2 |

`design` の「プレビュー未登録」2 件は**実メディアが無い作品**であり、
空の矩形ではなく面 + 語で出している（下§4）。比率は 16:9 の
`all` で 0.563、`design` の 6 枚で 234 / 331 / 187 / 254 / 467 / 463 px と
**高さが揃わない**ことがメイソンリーの証拠である。

## 3. 見方ごとに構成が違うことの証拠

| 主張 | 測った値 |
| --- | --- |
| hub は 4 つの見方を 1 行に並べる | `nav[aria-label^="見方"] > ul` は 1280 で `247px × 4`、4 つの `li` の `top` は全て 210 |
| hub は 390 で縦積み | 同 ul は 390 で `358px × 1` |
| `all` は PC で 4 列 | `grid-template-columns` のトラック数 = 4（1280 / 1440 とも） |
| `all` のサムネは 16:9 | 244×137（比 0.563） |
| `development` は 1 行 1 展示 | `article` 12 トラック、子は `span 7`（587px）/ `span 5`（413px） |
| `development` は左右交互 | cover の x 位置が 左→右→左→右 |
| `video` は 16:9 の視聴面 | 500×281、再生マーク `svg` = 12 個 |
| `design` は比率保持のメイソンリー | `column-count: 3`、高さ 6 種 |
| ページングは 1 ページ 12 点 | 各 view `itemsOnPage = 12`、`aria-current` は常に 1 つ |
| `?view=` は URL 状態 | クライアント遷移で復元、reload で復元、back/forward で往復 |
| 詳細はカードから到達できる | `/portfolio/ty-plus` 200 |

「モバイル向け縦積み構成を PC へ機械的に拡張しない」という制約は、
390 の `all` が 2 列のまま（1 列に潰さない）であることと、
`development` の 390 が 1 列（横幅の狭い PC の圧縮ではない）であることの
**両方向**で満たしている。

## 4. 不要物の削除差分

| 消したもの | なぜ |
| --- | --- |
| `cards/Tile.tsx`（+ `.test` / `.stories`） | 4 見方のどこでも使わない。カード 1 種に全情報を載せる構成そのものが指摘対象 |
| `MediaPlaceholder.tsx` | 空の矩形。実メディアが無い作品は「プレビュー未登録」の面 + 語で出す |
| `FACET_CHIP` / `MEDIA_LINK_CHROME`（`compact-surfaces.ts`） | 見方ごとの構成に移したので、chip の見た目を共有する相手が消えた |
| `quality/ui/contract.json` の `/portfolio` C-3 / C-4 例外 | 構成を作り直したので例外が不要になった（例外は対象が消えれば stale で落ちる） |

`node scripts/check-ui/contract.mjs` は **0 violation / 0 stale / 0 duplicate**。

## 5. `Grid` プリセットでは表現できない構成（実測で確定）

最初の実装は 4 見方を `Grid columns={n}` のプリセットで組んでいました。実測すると
`/portfolio?view=all` の 390 で **1 トラック**（ページ高 4,838）でした。プリセット 4 は
`base: 1fr / md: 2 / lg: 4` なので、これは実装の誤りではなく **プリセットの表現力の限界**です。
`all` は「一望」が役割なので、390 でも 2 列を保つ必要があります（現行 2 トラック、
ページ高 2,620）。プリセット 5 も `base: 1fr` なので同じです。

そこで 4 つの座標系を `src/editorial/primitives/layout/Flow.tsx` の `css.raw`
定数（`CATALOGUE_HUB_GRID` / `INDEX` / `WATCH` / `EXHIBIT`）として **トラック語彙の
owner 側**に置き、ページは名前を選ぶだけにしました。C-4（ページは座標を作らない）は
満たしたままで、プリセット表を「4 つの別構成」に押し広げる必要もありません。

### この節で訂正した誤診（記録として残す）

途中、「`Grid columns={4}` は 1280 でも 2 トラックになる = Panda の静的抽出が
`COLUMN_TRACKS[columns]` を解決できていない」と報告しましたが、**これは誤り**でした。
確定 tree で測り直すと

- ビルド済みプレビュー（`scripts/tasks/bootstrap.mjs`）の `/design-system` 標本:
  `188px × 4` = **4 トラック**（クラスは `lg:grid-tc_repeat(4,_minmax(0,_1fr))`）
- 同じ dev サーバでも、編集直後の過渡状態を外して測り直すと **4 トラック**

で、抽出は正常でした。2 トラックという値は **編集直後の dev サーバが過渡的な
スタイルシートを返していた**タイミングの測定値です。教訓として、抽出 CSS に依存する
性質は **ビルド済み tree** で測る（本記録の数値は production-readonly の dev サーバで
取得した後、ビルド済みプレビューでも同じ値になることを確認済み）。

## 6. 再生成手順

```sh
pnpm run dev:production-data -- --port 15911 --strictPort   # 読み取り専用・実メディア
node .tmp/measure-1556.mjs http://localhost:15911            # 40 項目の assertion（全 PASS）
node scripts/capture-portfolio/views.mjs http://localhost:15911 \
  --out docs/verification/portfolio/views-1556-measurements.json
node scripts/check-ui/contract.mjs                           # 0 violation / 0 stale
```

`docs/` は画像を置かない方針なので、この記録は**数値のみ**で構成している。

## 7. ビルド済み tree での確認（同じ tree の `vite preview`）

抽出 CSS に依存する性質は dev サーバではなくビルドで測る、というのが§5の結論なので、
同じ tree を `pnpm run build` → `node scripts/tasks/bootstrap.mjs --port=3010` で配信して
同じ 12 条件を測り直しました。数値は seeded local D1（production-readonly ではない）なので
ページ高だけが違いますが、**構成（列数）と canvas と横溢れは一致**します。

| 幅 | view | canvas | 構成 | 横 overflow |
| --- | --- | --- | --- | --- |
| 1280 / 1440 | all | 1024 | 4 トラック | 0 |
| 1280 / 1440 | development | 1024 | 1（行内 12 トラック） | 0 |
| 1280 / 1440 | video | 1024 | 2 トラック | 0 |
| 1280 / 1440 | design | 1024 | 3 段（`columns`） | 0 |
| 390 | all | 358 | **2 トラック** | 0 |
| 390 | development / video / design | 358 | 1 トラック | 0 |

同時に `/design-system` の `Grid columns={4}` 標本が `188px × 4` = 4 トラックであることを
確認しています（§5 の誤診の訂正根拠）。
