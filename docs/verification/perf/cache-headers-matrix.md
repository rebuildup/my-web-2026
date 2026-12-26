# Cache-Control / ETag / Vary 契約（Issue #484）

> **証跡 media の扱い**: Issue #1622（unit C）で `docs/verification/**` の committed 画像を撤去した。
> 本文が `*.webp` / `*.png` の path を指す箇所は当時の判断の記録であり、ファイルは存在しない。
> 判定は各 gate の終了コードと unit test が担保する。

> 正となる参照先はこのファイルと [`scripts/lib/runtime/policy.mjs`](../../../scripts/lib/runtime/policy.mjs)（宣言された表）である。
> 実装は3箇所に分かれているが、**表は1つ**であり、その表に対して検査が走る。
>
> **スコープ。** 本Issueが扱うのは「レスポンスのキャッシュヘッダー契約」**1要素だけ**である。
> スコア・Lighthouse・Core Web Vitals 予算・release gate・ダッシュボードは
> 意図的に追加していない（#384 / #385 / #386 / #493 の領域）。
> 本Issueが gate を作っていないことは、このドキュメントと
> `quality/profile.yaml` のコメントの双方で表明している。

## 1. なぜ契約化したのか（何を直したか）

本Issueの直前、キャッシュ方針は4箇所で決定され、それらを束ねるものは存在しなかった。

| 決定者 | 対象 | 値 | 検証 |
| --- | --- | --- | --- |
| `public/_headers` | fingerprinted asset | `public, max-age=31556952, immutable` | 読み手のみ（#291 で実測つき） |
| `src/server.ts` | SSR HTML | `no-cache`、`/admin*` は `no-store` | `tests/contract/cache/html-policy.test.ts` |
| `src/http/reactions/*` | R2 画像 | `public, max-age=31536000, immutable` | fixture 内のみ |
| （なし） | `/api/v1/*` の JSON | **方針なし** | なし |

問題は最後の行である。`/api/v1/reactions` は API key principal 単位の集計、
`/api/v1/access/hit` は毎回変わる live 値、`/api/v1/health` は liveness、
error envelope は要求パスを含む。いずれも per-user 応答である。
方針が無いことは「保存してよい」ことではなく、**ランタイム既定に委ねた**ことであり、
将来の edge cache ルールひとつで silent に裏返りうる。

参照したチェックリスト
（<https://zenn.dev/catnose99/articles/547cbf57e5ad28>）が明言するとおり、

- 「ユーザーによって内容が変わるレスポンスが CDN や KVS にキャッシュされていないこと」
- 「静的ファイルが CDN にキャッシュされていること」

の**両側**を、このリポジトリでは片側だけ実装し、暗黙の既定値に依存していた。

## 2. 宣言された行列

正となる表は [`scripts/lib/runtime/policy.mjs`](../../../scripts/lib/runtime/policy.mjs) の
`CACHE_POLICY_MATRIX`。以下はその抜粋であり、**この表が SoT** である
（このドキュメントを編集しても検査は変わらない。表を編集する）。

| id | クラス | 経路例 | `Cache-Control` | validator | `Vary` | 決定者 | 検査 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `immutable-build-asset` | fingerprinted ビルド資産 | `/assets/<name>-<hash>.js` | `public, max-age=31556952, immutable` | ETag（304） | `Accept-Encoding`（プラットフォーム付与・本リポジトリは宣言していない / §7-2） | Static Assets（`public/_headers`） | `scripts/cache/policy.test.mjs`（値の完全一致） |
| `mutable-static-asset` | URL が内容より長い静的資産 | `/share/**`, `/favicon.svg` | `public, max-age=0, must-revalidate`（プラットフォーム既定＝`_headers` に書かない） | ETag（304） | `Accept-Encoding`（同上 / §7-2） | Static Assets 既定 | `scripts/cache/policy.test.mjs`（**immutable にしていないことのみ**）／正確な値は `cache:headers:measure` のみ |
| `reaction-image` | R2 からストリームするリアクション画像 | `/api/v1/reaction-images/:id` | `public, max-age=31536000, immutable` | なし | なし | 外部 boundary の handler | `tests/contract/reactions/images.test.ts`（**Worker entry 経由のランタイム実測**）／`tests/contract/cache/policy-matrix.test.ts`（表 = ソース定数） |
| `personal-page` | 個人ページ（リクエストごとに描画） | `/`, `/about`, `/contact`, `/portfolio` | `no-cache`（caller 付きリクエストは `private, no-cache` / #460） | なし | なし（caller 付きは `Cookie, Authorization` / #460） | Worker entry（`src/server.ts`） | `tests/contract/cache/policy-matrix.test.ts` |
| `admin-page` | 管理画面（HTML / redirect） | `/admin*` | `no-store` | なし | `Cookie, Authorization`（`no-store` と同じ呼び出しで宣言 / #460） | Worker entry（`src/server.ts`） | 同上 |
| `api-json` | 外部 API JSON | `/api/v1/health`, `/api/v1/*` | `private, no-store` | なし | `Cookie, Authorization`（boundary isolation middleware が宣言 / #460） | 外部 boundary の isolation（`src/http/middleware/cache-policy.ts`）が `src/server.ts` の既定に上乗せ | `tests/contract/cache/policy-matrix.test.ts` / `tests/contract/cache/isolation.test.ts` |

**この表の対象範囲。** 表は本契約が所有する外部レスポンスクラスだけを列挙する。
次の 2 系統は**別の契約が決定する**ため意図的に含めていない（表の外にあること自体が「方針なし」を意味しない）:

- `/sitemap.xml` / `/robots.txt` — `src/http/seo/router.ts` が
  `public, max-age=300, must-revalidate` を宣言する。crawler の鮮度判断であり、
  asset と個人ページの分離とは別の決定である。
- `/_serverFn/*` — `src/server.ts` が `private, no-store` を宣言する（#460）。
  外部 HTTP ではなくアプリ内部の transport である。

これらを含めないことを「全クラスを網羅した」と読ませないよう、
行列の module docblock にも同じ境界を書いている。

表の `Vary` 列のうち**静的資産 2 行**は**観測されるべき値**であって
本リポジトリが宣言する値ではない（`varyNote` に明記）。
一方 `admin-page` / `api-json` / `personal-page`（caller 付き）の `Vary` は
本リポジトリが明示的に送出する宣言値である（#460 の契約）。
probe は資格情報なしで実行されるため `personal-page` は無認証の行を測定する。

**宣言した `Vary` は欠落も検査する。** `admin-page` / `api-json` は
`varyDeclared: true` を持ち、応答から `Cookie` / `Authorization` が
1 つでも欠ければその行は FAIL になる（静的資産の 2 行は
プラットフォーム観測値なので記録のみ）。あわせて、代表パスが
4xx/5xx を返した場合はヘッダーが正しくても測定成功に数えない
（`/admin` の 307 は 400 未満なので有効）。

`api-json` の行が `no-store` ではなく `private, no-store` である理由:
#460 が外部 boundary の**手前**に isolation middleware を登録し、
`public` かつ正の lifetime で明示 opt-in した応答
（現状は `GET /api/v1/reaction-images/:id` のみ）以外は
`private, no-store` に書き換えるからである。
本Issueが `src/server.ts` に足した `no-store` 既定はその**部分集合**であり、
両者は矛盾しない。「実際に送出される値」を SoT に書くのが本表の規則である。

### 2.1 受け入れ条件1（immutable 資産と個人ページは明示的に異なる）

これは「コメント」ではなく**実行可能な不変条件**として固定した。
`separationViolations()` が1件でも返れば、asset 行と他のいずれかの行が
同じ `Cache-Control` を共有している、つまり**どちらかが間違っている**。

- 誤った方向A: 個人ページが `immutable` になる → 訪問者ごとに違う HTML
  （ヒットカウンタ桁、その訪問者自身のリアクション）が凍結される。
- 誤った方向B: asset が `no-cache` になる → 訪問のたびに chunk ごとに
  再検証のラウンドトリップが発生する（#291 が直した当のもの）。

検査は静的側（`scripts/cache/policy.test.mjs`）と
Worker 実測側（`tests/contract/cache/policy-matrix.test.ts`）の
**両方**から同じ不変条件を突く。片側だけの検査では、
もう片側のコード変更に気づけない。

### 2.2 「古い更新」の扱い

`Cache-Control` だけでは契約として不完全である。**条件付きリクエストにどう答えるか**、
つまり「古い更新」をどう扱うかが契約の半分である。

- validator を持つクラスは `If-None-Match` に **304** で答える（測定対象）。
- validator を持たないクラスは `If-None-Match` を送らない。
  Worker 生成 HTML に ETag を**意図的に付けない**理由は、
  訪問者ごとに異なる body に対して「まだ正しいですか」と訊く validator は
  比較するものが存在しないからである（#291 の `no-cache` 設計と整合する）。

### 2.3 `Vary` について

#460 以降、`admin-page` と `api-json` は `Vary: Cookie, Authorization` を
**宣言して**送出する。保存させないことの中身は `no-store` / `private` であり、
`Vary` は `private` を知らない中間者（企業プロキシ、モバイル SDK の HTTP スタック、
「全部キャッシュ」する CDN ルール）に per-caller であることを見せるための信号である。

行列が FAIL として扱うのは **保存可能な応答**が user-specific な `Vary` を持つ場合だけである。

- `private` 付き、または `no-store` 付きの応答 → 共有キャッシュに保存されないので、
  `Vary` は記録であって違反ではない（`evaluateObservation` と
  `assessBrowserObservation` の**両方**が同じ規則を使う）。
- `private` 無しで保存可能な応答 → `Vary` は「別の訪問者の body を再生させない」ことを
  保証できないため FAIL。

## 3. 変更点（before / after）

| 対象 | before | after | 判定 |
| --- | --- | --- | --- |
| `/api/v1/*`（JSON。401 / 404 / 500 の envelope を含む） | `Cache-Control` 無し | `private, no-store`（`src/server.ts` の `applyExternalCachePolicy` が `no-store` を既定にし、#460 の boundary isolation が `private` を上乗せする） | **修正**。per-principal 応答が保存対象になりうる状態だった |
| `/api/v1/reaction-images/:id` | `public, max-age=31536000, immutable` | 同一（handler の宣言が既定に優先され、downgrade されない） | 維持。回帰テストを追加 |
| `/assets/*` | `public, max-age=31556952, immutable` | 同一（`_headers`） | 維持。行列との突合テストを追加 |
| `/share/**`, `/favicon.svg` | プラットフォーム既定（`max-age=0, must-revalidate`） | 同一（immutable にしないことを明示的に検査） | 維持。「immutable でない」ことが検査対象になった |
| SSR HTML / `/admin*` | `no-cache` / `no-store` | 同一 | 維持。行列の行との突合テストを追加 |

合格基準（**6つすべてが `rows` から算出される**。定数 `ok: true` は存在しない。
判定不能な基準は「PASS を表示するだけ」にすぎないため）:

1. 全行の `Cache-Control` が表の値と完全一致する（大小文字のみ無視）。
2. `separationViolations()` が空である（= immutable 資産の policy を他クラスが使わない）。
3. 表が `etag` と宣言したクラスは `If-None-Match` に **304** で答え、
   表が `none` と宣言したクラスは validator を持たない。
4. 保存可能な（`private` / `no-store` でなく `max-age>0`）応答が user-specific な `Vary` を持たない。
   `private` / `no-store` 付きの応答は共有キャッシュに保存されないため、
   その `Vary` は記録であり違反ではない（2.3 節）。
5. SKIPPED になった行は**その理由を必ず持っており**、無言で pass に数えられない。
6. fixture を要しないクラス（`reaction-image` 以外）は**すべて実際に測定された**。

なお基準 3 の「304 で答える」は行の verdict にも反映される
（表示用の文字列に留めない / `assessRow()`）。

**Chromium の観測も判定材料である。** ブラウザが Node の probe と別の
`Cache-Control` / validator を受け取った場合、2 つの観測者が別の配線を
読んでいる可能性があり、その食い違いこそ本ツールが報告すべき finding である。
そのため行の verdict に `assessBrowserObservation()` として畳み込む
（green 表示の横に矛盾する値を書くことはしない）。navigation error も同様。
**Chromium が `Cache-Control` を一切受け取らなかった場合も不一致として扱う。**
「比較する対象が無い」ことを「矛盾が無い」ことに読み替えると、
Node 側だけ正しい環境で `--verify` が exit 0 になってしまうため。

**1行も測定できなかった場合は 6 基準すべてが `NOT MEASURED`（`ok: false`）となり、
`--verify` も exit 1 になる。** `--base-url` の typo や preview 停止時は
全 probe が例外になり全行が SKIPPED になるため、「違反ゼロ」を根拠に
正常終了してはならないという判断である。
さらに「fixture 不要のクラスが1つも測定できていない」場合も `--verify` は exit 1 になる
（基準 6）。Worker の binding 不備で個人ページ / admin / API が 5xx になり、
静的資産だけ 200 という環境では `measured > 0` になるが、
Worker 側の主要契約は1行も検証できていないためである。

## 4. 再現条件の記録（ローカル / CI 共通）

測定結果に「どの条件でとったか」が無ければ再現できないため、
`scripts/cache/header-matrix.mjs` は**すべてのレポートに条件ブロックを同梱**する。
CI で走らせた場合も同じフィールドが出るので、ローカルと CI は同じ形式で比較できる。

| 条件 | フィールド | 値の出し方 |
| --- | --- | --- |
| source SHA | `sourceSha` / `workingTree` | 実行時の git HEAD（作業ツリーが dirty なら `dirty` と明記） |
| ブラウザ | `browser` | Playwright 同梱 Chromium（バージョン番号付き） |
| ネットワーク | `network` | ローカル preview への loopback。proxy なし・帯域制限なし・packet shaping なし |
| CPU | `cpu` | `os.cpus()` の model と core 数 |
| プラットフォーム / runtime | `platform` / `runtime` | OS release と arch、Node バージョン |
| 測定対象 | `baseUrl` | 例 `http://127.0.0.1:3000` |
| 時刻 | `measuredAt` | ISO-8601（UTC） |

**ビルドの同一性。** probe は既に存在する本番同等のpreview に対して走る。
記録された SHA と probe したビルドが同一であるためには、
`src/` `public/` `cloudflare.config.ts` `vite.config.ts` `migrations/` が
その SHA でビルドされている必要がある。
マージで base（`31ea9d8`）を取り込んだ `abb9997` の clean ツリーで
`pnpm run build:production` を実行し、そのまま測定した
（記録された SHA とビルドは同一）。その後に landed した変更は次のとおり:

- `93b1c50` の本ドキュメントと画像。
- 以降の base 再マージ: #446 / #596 の HSTS、#471 の SBOM gate、#457 の error redaction、
  webhook signature fixture、#572 の prod-smoke 整備、#582 の SEO head gate、
  #448 の CSP `frame-ancestors`（`src/server.ts` の `applyFrameAncestorsPolicy` と
  `public/_headers` の Static Assets 側）、
  および画像アップロード guard（`src/http/reactions/images.ts` の `uploadImage` / policy 領域）。
- さらに後の base 再マージ: #571（bundle budget）、#591（route quality）、
  #564（R2 media visibility / `src/http/reactions/images.ts` の読み取り境界）、
  #601 / #611（a11y state mark と viewport grid）。
- review follow-up: `src/server.ts#applyHtmlCachePolicy` への「既存 `Cache-Control` を
  上書きしない」早期 return の復元、計測ツールの合格基準 3〜6 の行からの導出、
  `reactions-images.test.ts` の Worker entry 経由化。

したがって `git diff abb9997 HEAD` はこれらのファイルで**空ではない**。
それでも本表の値が現在の head を記述しているのは、ヘッダーを決めるコードが
変わっていないためである。確認方法:

```
# 宣言値: 差分はあるが Cache-Control を含む行は 1 本も無い
git diff abb9997 HEAD -- public/_headers | grep -E 'Cache-Control|cache-control|max-age|immutable'
                                                       # 空（#448 は CSP のみ追加）
# 読み取り経路: 差分は uploadImage / ImagePolicyError 周辺のみ
git diff abb9997 HEAD -- src/http/reactions/images.ts
# SoT の cacheControl 値: 差分は comment / varyNote / varyDeclared のみ
git diff abb9997 HEAD -- scripts/lib/runtime/policy.mjs
```

`public/_headers` だけは **差分が空ではない**（#448 が `Content-Security-Policy:
frame-ancestors` を追加したため）。ただし `Cache-Control` / `max-age` /
`immutable` を含む行が 1 本も無いことは上の grep で確認できる。
`/assets/*` の宣言値 `public, max-age=31556952, immutable` は不変である。

- `REACTION_IMAGE_CACHE_CONTROL` は `public, max-age=31536000, immutable` のまま。
- `setCacheControl` / `applyExternalCachePolicy` / `applyHtmlCachePolicy` が書く値は不変。
  早期 return は**現在のどの SSR ルートも独自の `Cache-Control` を宣言していないため
  送出値を変えない**（docblock が約束していた不変条件の回復であり、挙動変更ではない）。
- #446 / #596 のマージは `applyTransportSecurityPolicy` を dispatch の後段に足し、
  HSTS 定数を module-private にしただけで、`Cache-Control` の値には触れていない
  （HSTS は別ヘッダー）。
- #448 / #449 / #455 / #564 のマージはいずれも `Cache-Control` の値に触れていない。
  #448 は dispatch に `applyFrameAncestorsPolicy` を、#449 は
  `applySecurityHeaders` を（いずれも CSP / セキュリティヘッダのみ）、#455 は
  CORS ヘッダを追加した。#564 は R2 の公開 namespace 判定を読み取り経路に足したが、
  `REACTION_IMAGE_CACHE_CONTROL` の値は変えていない。`public/_headers` は #448 以降
  差分があるが、`Cache-Control` / `max-age` / `immutable` を含む行の移動はない。

- 合成後の dispatch は次のとおりで、両方の Issue の挙動が共存する:

```ts
const response = matchesExternalBoundary(url.pathname)
  ? applyExternalCachePolicy(await externalBoundary.fetch(request, env, ctx))
  : applyHtmlCachePolicy(
      request,
      await settleSsrDocumentResponse(request, await handler.fetch(request)),
    );
const secured = applySecurityHeaders(request, response, toolRouteSecurityPolicy(url.pathname));
const framed = applyFrameAncestorsPolicy(request, secured);
return applyTransportSecurityPolicy(request, framed);
```

`applyHtmlCachePolicy` の早期 return を含め、送出値が変わる変更を入れた場合は
`pnpm run build:production` を再実行してから測り直す。

**指標（スコア）は出ない。** 速度・転送量・TTFB をこのツールは測らない。
Lighthouse 導入は #384、release gate 化は #385、Web Vitals 予算は #386 の担当であり、
ここで先行させると「今回の1要素だけを直す」という受け入れ条件3に反する。

### 4.1 使い方

```bash
# 1) 本番同等のビルドを作る（Cloudflare Build Output）
pnpm run build:production

# 2) ローカル D1 を migrate + seed して preview を起動（Playwright と同じ bootstrap）
node scripts/tasks/bootstrap.mjs --port=3000

# 3) 測定（別ターミナル）
pnpm run cache:headers:measure -- --base-url=http://127.0.0.1:3000
pnpm run cache:headers:measure -- --base-url=http://127.0.0.1:3000 \
  --verify --screenshot=docs/verification/perf/cache-headers-matrix.webp
```

- 出力: `.tmp/cache-headers/{matrix.json,matrix.md,report.html}`（gitignored）。
- `--verify` は違反があれば exit 1。**既定では gate ではない**。
  `validate:*` から呼ばれておらず、意図的に人手／任意の計測用である。
- `--no-browser` で Chromium 起動を省略し、HTTP 観測のみにできる。

## 5. 実測レポート（本Issueで採取した1回）

cache headers matrix

- スクリーンショットは上記の `--screenshot` が生成した `report.html` を WebP 化したもの。
  Issue が要求する `docs/verification/perf/cache-headers-matrix.png` と同じ場所に置いたが、
  **拡張子のみ `.webp`**。理由は 2 つで、どちらも本Issueの判断である:
  (1) PNG を commit するとリポジトリが肥大する（PNG は 968 KB / WebP は 183 KB）、
  (2) 既に PNG で保存する意味を持たない画像成果物である。
  （本リポジトリに「画像は WebP で行う」という成文の規範は**存在しない**。
  したがってこの選択は規範への準拠ではなく、上記の容量判断によるものである。）
- 生の数値は上記コマンドで再現でき、`.tmp/cache-headers/matrix.md` に出力される。
- レポート内の `source SHA` は**画像を commit する直前の HEAD** を指す。
  スクリーンショット自身を commit すると SHA が変わるため、記録と画像の間に
  1 commit のずれがある（これは避けられない連鎖であり、その旨を明記する）。
  現在の画像は SHA `abb9997`（base マージと #460 への reconciled を含むコード commit）の
  clean ツリーで採取した。ビルドもその SHA のツリーから `pnpm run build:production` で作成している。
- 現在の画像が示す測定結果: **9 measured / 0 failed / 1 skipped**、
  合格基準 1〜6 はすべて PASS で、基準 3〜6 は行から算出された値
  （例: 「7 dynamic rows carry no validator, 2 asset rows answered 304」、
  「5 classes measured」）。
- 否定対照: サーバーを落とした URL を測ると **exit 1**
  （`FAIL nothing was measured: no target of 10 produced a response …`）。
- 測定ポートは 3000 ではなく **3493** を使用した（レポートの `baseUrl` に記録されている）。同ホストで別の worktree の
  `vite preview` が 3000 を掴んでいると、`--base-url` は別ワークツリーの配線を
  測ってしまう（実際、`/api/v1/health` に `Cache-Control` が無い別のビルドを
  測定して FAIL となった）。ポートを明示的に空いているものを選ぶこと。

### 5.1 測定できなかったもの（隠さない）

- `reaction-image` 行: R2 に実在する画像が無く probe 対象 URL を持たない。
  ランタイム実測は D1/R2 fixture がある `tests/contract/reactions/images.test.ts` で、
  **Worker entry（`SELF.fetch`）経由**で行う。
  ルータを直接呼ぶと `src/server.ts` の `applyExternalCachePolicy` を通らないため、
  「既定が handler の宣言を downgrade しない」ことが検証にならない。
- `/` などの loader 依存ページはローカル D1 の seed 状態に依存するため、
  5xx になった行は **SKIPPED（理由つき）** として扱う。合格とは数えない。

## 6. `quality/profile.yaml` への影響

**gate の追加・変更はゼロ。** 意図的である。

| 観点 | 影響 |
| --- | --- |
| `gates.fast` / `gates.integration` / `gates.release` の component 一覧 | 変更なし |
| 追加された検査 | `node --test scripts/cache/policy.test.mjs` / `scripts/cache/header-matrix.test.mjs`（既存 `gates.fast` の `pnpm run test` に含まれるだけ） |
| 追加されたコマンド | `pnpm run cache:headers:measure`（**どの gate からも呼ばない**） |
| 新規の release gate / 必須 check | なし（#385 の領域） |
| 新規のスコア / artifact ダッシュボード | なし（#493 の領域） |

`change_risk_mapping` 側も変わらない。変更は `src/server.ts`（entrypoint）と
`public/_headers` 経由の静的資産であり、`entrypoint_change` は既に
`gate: integration` に分類される既存のままである。

## 7. 既知の制約・将来議題（owner 決定を要するもの）

1. **SSR HTML に ETag を付けない**のは現時点で意図的な選択である。
   body-hash ETag なら理論上は可能（body が違えば hash も違う）だが、
   Cloudflare の edge は Worker 応答を既定でキャッシュしないため、
   得られるのは再訪時の帯域節約だけで render コストは下がらない。
   304 応答による帯域削減量を実測で評価してから再検討する項目であり、
   本Issueでは「無い」ことを行列に固定するだけに留めた。
2. **`Vary: Accept-Encoding` を明示的に宣言すべきか**は未決。
   Cloudflare と preview は圧縮時に付与するが、本リポジトリは制御していない。
   宣言の追加は共有キャッシュのキー空間を変えるため、測定せずに追加しない。
   表の `vary` 列も「宣言値」ではなく「観測されるべき値」であり、
   静的資産 2 行には `varyNote` を付けてこの未決であることを SoT 側に明記している。
3. **`cache:headers:measure` を CI に載せるか**は本Issueのスコープ外。
   載せると「gate と可視化の混同」に近づくため、#493 と併せて owner が判断する。
4. **キャッシュ契約の SoT を `scripts/` に置くべきかは未決**（ADR レベル）。
   `scripts/lib/runtime/policy.mjs` はランタイム契約の SoT だが、`scripts/check/repo/architecture.mjs` は
   `src/` の外に対し owner を持たないため、`src/ → scripts/` の逆向き import を
   構造的に禁止できない。現時点では「`src/` からこのファイルを import しない」
   という散文上の注意のみが記録されている（ファイル冒頭にも明記）。
   移動するか、`AGENTS.md` §3 に `scripts/` の位置を明記するかは owner 決定。
