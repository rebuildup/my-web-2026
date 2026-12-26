# 文字 200%・画面 400% での再フローを検証する（Issue #400）

> **証跡 media の扱い**: Issue #1622（unit C）で `docs/verification/**` の committed 画像を撤去した。
> 本文が `*.webp` / `*.png` の path を指す箇所は当時の判断の記録であり、ファイルは存在しない。
> 判定は各 gate の終了コードと unit test が担保する。

> 判定の物差しは [WCAG 2.2](https://www.w3.org/TR/WCAG22/) の
> **SC 1.4.10 Reflow（レベル AA）** と **SC 1.4.4 Resize Text（レベル AA）**。
> 「長い語・長い URL・改行できない連続テキスト」を 320 CSS px（400% ズーム相当）
> と 200% テキストで描画したとき、水平スクロールを要求しないことを
> **静的検査（gate）** と **実測（Chromium）** の 2 段で固定する。

## 適用対象 / 対象外 / 基準

### 適用対象

| 対象 | 範囲 | 備考 |
| --- | --- | --- |
| `src/styles.css` の `:where(body)` ルール | 出荷する長文の折り返し下限（wrap floor） | `overflow-wrap` は継承するので 1 宣言が全テキスト面に届く |
| `src/**`（`.tsx` / `.ts` / `.css`） | **出荷コード**が `white-space: nowrap` / 320 px 超の固定幅を宣言していないか | rule `shipped-nowrap` / `shipped-fixed-width` |
| `scripts/fixtures/a11y-reflow/{pass,fail}/*.tsx` | 長文 / 言語拡張の再現用 fixture | `data-reflow-kind` を持つ specimen |
| 上記 fixture の描画 | Chromium での `scrollWidth > clientWidth` 実測 | capture が 100% と 200% の 2 stage で測る。**case 表は fixture ファイルから生成する**（二重定義なし） |
| 出荷 route `/` と `/portfolio/my-web-2026` | 320 CSS px で `documentElement.scrollWidth <= clientWidth`（100% stage）/ テキストが clipping されないこと（200% stage） | capture がローカル preview server で開く。**ここが「実画面」の側**。**100% と 200% の 2 stage を測る** |

### 対象外（理由も gate の出力に明記する）

| 対象外 | 理由 |
| --- | --- |
| 画像・グラデーション内の文字 | 背景画像との合成問題であり、テキストの折り返し契約ではない |
| flex / grid 子要素の `min-width: 0` | 面ごとの設計判断であり、継承する body の floor では決まらない（下記「既知の制約」） |
| `white-space: nowrap` を使う正当な UI（nav ラベル等） | 折り返し不要が意図された短いラベル。**理由と許容回数つきで `SHIPPED_DECLARATION_EXCLUSIONS` に宣言した宣言だけ**を除外する（下記「誤検知時の対処」） |
| `*.test.ts(x)` / `*.stories.tsx` / `src/routes/design-system/**` | 出荷页面ではない（テスト・preview ハーネス・内部ギャラリー）。除外の理由は gate の出力に件数つきで出る |
| `/` と `/portfolio/my-web-2026` 以外の route | 出荷 route の網羅は別 Issue の責務。本 Issue は Home と Article 形の代表 route を測る（下記「既知の制約」） |
| 実機（物理デバイス）のテキストのみズーム | 機械では再現できない。人は人が評価する |

### 基準

| 基準 | レベル | 該当箇所 | 判定 |
| --- | --- | --- | --- |
| SC 1.4.10 Reflow | AA | 320 CSS px で水平スクロールを要求しないこと | 静的検査（wrap floor / specimen の破断境界）+ Chromium 実測（出荷 route の **100% stage**） |
| SC 1.4.4 Resize Text | AA | 200% テキストで内容を失わないこと | Chromium 実測（出荷 route の **200% stage**）。**テキストを clipping する箱があれば失敗**。水平スクロールは「内容の消失」ではないため **記録する（failed にはしない）** |

## 規則一覧

| rule | 意味 | 判定 |
| --- | --- | --- |
| `reflow-wrap-floor-missing` | 出荷する `:where(body)` ルールに破断境界が無い | 違反（出荷コード） |
| `shipped-nowrap` | 出荷コードが `white-space: nowrap` / `pre` で折り返しを禁じている | 違反（出荷コード） |
| `shipped-fixed-width` | 出荷コードが 320 px を超える `width` / `min-width`（px）を固定している | 違反（出荷コード） |
| `reflow-specimen-without-break` | 改行不能な specimen に破断境界が無い | 違反（fixture） |
| `reflow-specimen-fixed-width` | specimen が 320 px を超える `width` / `min-width`（px）を固定している | 違反（fixture） |
| `reflow-specimen-nowrap` | 改行不能な specimen が `white-space: nowrap` で折り返しを禁じている | 違反（fixture） |

### レスポンシブオブジェクト（`minWidth: { base: …, md: … }`）の読み方

Panda CSS のレスポンシブオブジェクトは、**親プロパティ**の名前で判定する。

- `minWidth: { base: '640px', md: '0' }` は **budget（320 px）で適用される値**
  （`base`）で判定する。`base` の 640 px は `shipped-fixed-width` の違反で、
  `md` の `0` は違反ではない（`md` は 768 px 以上でしか適用されないので、
  320 px では適用されない）。
- 適用される値は **budget 以下で最大の breakpoint** の値。`base` は常に適用される
  （0 px として扱う）。
- breakpoint の px は **token 実装（`src/editorial/type/tokens.ts`）から読む**
  （`parseBreakpoints` / `readBreakpoints`）。gate の中に写し直さない。
  読めなかった場合、名前付き breakpoint の値は **判定不能として out-of-scope に出す**
  （黙って無視しない）。`base` は breakpoint 表が無くても適用される。
- **この gate が判定しない書き方**（黙って通さない。out-of-scope の節に出す）:
  配列値（`minWidth: ['640px']`）、入れ子条件（`minWidth: { base: { _hover: … } }`）、
  実行時に決まる値。
- **対象プロパティは `width` / `min-width` / `white-space` だけ。**
  他のプロパティ（色・余白・grid テンプレート）の responsive オブジェクトは
  本 gate の対象外であり、宣言として読まない（その内部だけを再帰的に探す）。
- **fixture は 1 宣言 1 値が契約。** fixture の inline style に responsive /
  配列値が来ると、ブラウザ側は CSS として描画できないため、
  `scripts/check/a11y/reflow.test.mjs` が fixture roster を検査して落とす。

「破断境界」の定義は gate の **1 か所**（`BREAK_DECLARATIONS`）にまとめてあり、
gate・fixture・ブラウザハーネスが同じ語彙を読む:

- `overflow-wrap: anywhere`
- `overflow-wrap: break-word`
- `word-break: break-word`
- `word-break: break-all`

出荷する下限は `src/styles.css` の `:where(body)` が
`overflow-wrap: break-word` を宣言して満たしている（Issue #400 の表示側修正）。
`break-word` は「その行からはみ出す語だけ」を折るので、通常の散文は変わらない。

## fixture

`scripts/fixtures/a11y-reflow/` に、gate が **実際に読む** fixture を置いている。
各ファイルは `data-reflow-kind` で specimen の種類（`long-word` / `long-url` /
`unbroken-run` / `pseudo-locale`）を宣言する。

| ディレクトリ | ファイル | 期待される結果 |
| --- | --- | --- |
| `pass/` | `01-long-word.tsx` | 違反 0（長い語 + `overflow-wrap: anywhere`） |
| `pass/` | `02-long-url.tsx` | 違反 0（長い URL + `overflow-wrap: break-word`） |
| `pass/` | `03-pseudo-locale.tsx` | 違反 0（言語拡張語 + `overflow-wrap: anywhere`） |
| `fail/` | `01-without-break.tsx` | `reflow-specimen-without-break` |
| `fail/` | `02-fixed-width.tsx` | `reflow-specimen-fixed-width` |
| `fail/` | `03-nowrap.tsx` | `reflow-specimen-nowrap` |

`pass/` が違反を出せば `fixture-pass-violation`、specimen を 1 つも持たなければ
`fixture-pass-no-specimen`、`fail/` が期待した rule を出さなければ
`fixture-fail-not-detected` として **gate 自体が失敗する**。
テスト（`scripts/check/a11y/reflow.test.mjs`）はさらに、fixture ディレクトリの一覧と
期待表が**完全一致**すること（1 個落としても気付けないテストにしない）を assert する。

fixture は `pnpm run typecheck` の対象でもある（`tsconfig.json` の include に
`scripts/fixtures/a11y-reflow/**/*.tsx` を含む）。gate と capture は
fixture を **ソースとして** 読むので、構文が壊れた fixture を谁的かが
気づかないまま放置すると、CI は緑のまま capture だけが落ちる。型検査が
その穴を閉じる。

**ブラウザ側の specimen 定義はここ 1 つです。** capture は
`scripts/fixtures/a11y-reflow/**.tsx` を読み、`data-reflow-specimen`（ID）・
`data-reflow-kind`（種類）・`style`（対策）・描画テキストを抽出して
case 表を作る（`deriveSpecimenCases`）。ブラウザ側に同じ 6 個を手書きしても
いないので、静的側とブラウザ側が別の宣言を判定してしまうずれは起きない。
`pass/` は「収まる」、`fail/` は「はみ出す」が期待値で、
capture の case 表と fixture roster の一致は
`scripts/check/a11y/reflow.test.mjs` が assert する。

## 機械検査と人間の評価の区別

### 機械検査（`pnpm run a11y:reflow:check` / `pnpm run a11y:reflow:check`）

| 検査 | 内容 | 判定方法 |
| --- | --- | --- |
| `reflow-wrap-floor-missing` | 出荷する `:where(body)` に破断境界がある | コメント除去後の CSS 走査（`scripts/check/a11y/reflow.mjs`） |
| `shipped-nowrap` | 出荷コード（`src/**`）が `white-space: nowrap` / `pre` を宣言していない | 同上（`src/**` の .tsx / .ts / .css を走査） |
| `shipped-fixed-width` | 出荷コードが 320 px 超の `width` / `min-width`（`px` / `rem`）を宣言していない | 同上 |
| 出荷宣言の除外 | 除外エントリが宣言した許容回数 (`occurrences`) の範囲内でだけ宣言が除外される。許容回数を使い切ると同値宣言は違反に戻る | 同上（除外は回数単位。gate の出力に使用数 / 許容数が出る） |
| `reflow-specimen-without-break` | 改行不能な specimen に破断境界がある | 同上 |
| `reflow-specimen-fixed-width` | specimen が 320 px 超の固定幅を持たない | 同上 |
| `reflow-specimen-nowrap` | 改行不能な specimen が折り返しを禁じていない | 同上 |
| fixture の再現 | `pass/` は違反 0 かつ specimen を持つ、`fail/` は期待した rule | 同上（gate 自身が行う） |
| ブラウザ側の観測 | 各 specimen の `scrollWidth > clientWidth`（100% / 200% の 2 stage、320 px frame） | Chromium 実測（capture） |
| **出荷 route の観測（100% stage）** | `/` と `/portfolio/my-web-2026` を 320 CSS px で開き、`documentElement.scrollWidth <= documentClientWidth` | Chromium 実測（capture）。1 route でも横スクロールすれば capture は exit 1、成果物は書かない |
| **出荷 route の観測（200% stage）** | 同じ 2 route を 200% テキストで開き、**テキストを clipping する箱が無い**こと | Chromium 実測（capture）。clipping があれば exit 1。水平スクロールは記録して failed にはしない（下記「既知の制約」） |
| **測る対象の同一性** | 測定対象の origin が **このリポジトリの build** を配信している | capture が build 出力のファイル 1 本の **バイト列** で照合する。違えば **専用の空きポート**に preview を起動し直してそちらを測る |
| **成果物の予算** | 生成物は **予算以内**でだけ差し替える | capture は一時パスへ書き、予算判定を通ってから差し替える。超過時は一時ファイルも追跡対象も残さない |

capture は **negative control** を内蔵する。`pass/` の specimen が
はみ出せば失敗し、`fail/` の specimen がはみ出さなくなったら
（= 欠陥を再現しなくなったら）失敗する。片方だけ緑にはできない。
出荷 route の測定も同じ契約で、**測れなかったら失敗**（空の測定は緑にしない）。

### 測る対象の同一性（origin の識別）

capture は「応答がある＝自分の preview」ではない。**ポートが塞がっている場合も
「全部 200 を返す別の SPA」も通ってしまうため、判定は **バイト列**で行う。

- 測る直前に、**このリポジトリの build 出力**（`.cloudflare/output/v0/workers/
  default/assets`）からファイル 1 本を選び、その URL パスと **バイト列**を控える
  （`buildAssetProbe`）。ファイル名は build ごとに変わるので、
  別の build は別の名前・別のバイト列になる。
- origin がそのバイト列を返せば **自分の build** と確定する（`originServesBuild`）。
- 返さなければ **capture 専用の空きポート**（`findFreePort`）に preview を
  起動し直して、そちらを測る（`startPreviewServer`）。起動した preview も
  同じ照合を通すので、**測る対象が自分の preview であることは必ず確認される**。
- どちらの経路でも、**foreign な origin を測ることはない**。

### 人間の評価（機械では判定しない）

- 折れた URL / 識別子が読み手にとって依然として正しく読めるか
- `overflow-wrap: anywhere` が「ひとまとまりで読みたい語」を割っていないか
- ハイフネーション辞書を使った方が自然に折れる言語があるか
- 320 px / 200% テキストでの読み心地
- 実機（物理デバイス）でのブラウザズーム / テキストのみズーム

これらの項目は gate の出力でも「not machine-checked」として明示され、検証画像内にも
同じ文言が印字される。

## スクリーンショット

`docs/verification/a11y/reflow.webp`（Issue #400 が指定する
`reflow-400-percent.png` の WebP 版。**PNG はリポジトリに置いていない** —
capture script が `.png` を拒否する規約のため）。

- 生成: `pnpm run a11y:reflow:check`（**先に `pnpm run build`** が必要。
  出荷 route をローカル preview server で開くため、build が無ければ測定できない）
- 測定環境: **Chromium**（`chromium.launch()`。バージョンは capture の
  レポート JSON `browser.version` に記録し、検証画像の上部バンドにも印字する）、
  **出荷 route の viewport は 320×720 CSS px**（SC 1.4.10 の予算）、
  **ハーネスページの viewport は 1600×1000 CSS px**、
  **deviceScaleFactor は 1**（`isMobile: false`）。拡大率ではなく viewport
  自体を 320 CSS px に固定して測っている
- **出荷 route は 100% と 200% テキストの 2 stage を測る。**
  200% は fixture と同じ方式（`textScaleCss`）で適用する。fixture は
  stage 要素の `font-size`、出荷 route は **root 要素の `font-size`** を 2 倍する
  （rem 基準のサイズも一緒に成長する、ブラウザのテキストのみズームと同じ挙動）。
- 方式: loopback の一時 HTTP サーバに生成したハーネスを置き、Chromium で描画して撮影。
  同じ Chromium で、出荷 route を 320 CSS px の viewport で開いて幅を測る
- 左（上）: 320 px frame の 100% 描画、右（下）: 同じ frame の 200% テキスト描画
- 各 specimen は 320 px frame の中に描画し、`pass/` は収まり、
  `fail/` ははみ出す（frame が clip する）
- 上部バンド: 機械検査の結果（gate 違反数・base floor・走査した出荷ファイル数・
  各 box の実測・**出荷 route ごとの document 幅（100% / 200% の 2 stage）**・
  **記録された観測**）、人間評価項目、WCAG 対応
- 失敗条件: 観測が契約と矛盾した場合（fixture の実測、出荷 route の横スクロール
  （100% stage）、**テキストの clipping（どの stage でも）**）、
  **成果物を書かずに exit 1**
- **成果物の差し替え**: capture は一時パス（`.tmp/…/artefact.webp`）へ書き、
  **予算（300 kB）を判定してから**追跡対象のパスへ差し替える。予算超過で
  失敗したときは **一時ファイルも追跡対象も残らない**（以前の有効な成果物も
  失われない）。
- **`--width` はハーネス本体の幅にも効く**: 生成 HTML の `body` 幅と
  ヘッダーの幅が指定幅になる。ヘッダーの行は幅に合わせて折り返す
  （切れた行は「足りない証拠」になるため）。

## 誤検知が起きたときの対処

機械検査は **宣言** だけを判定する。誤検知が起きた場合は、次の順で対処する。

1. **その specimen は本当に改行不能か。** 短いラベルを `data-reflow-kind` で
   specimen と宣言していれば、宣言側を直す（specimen の種類が違う）。
2. **破断境界が本当に必要か。** 単一トークンを意図的に切らずに済む設計
   （`<wbr>` を挿す、列幅を広げる）なら、fixture の CSS を直す。
   出荷面で局所的な対処（`overflow-wrap: anywhere` / `min-width: 0`）を
   足す場合も、変更は **既存 surface の CSS に閉じる**。
3. **固定幅が意図的か。** 320 px を超える固定幅が必要な UI は、
   折り返しではなく「横スクロール可能な名前付き領域」として別の契約
   （`a11y:table:code:check` の scroll container）に属する。
4. **出荷コードの `white-space: nowrap` / 固定幅が意図的なら、除外を宣言する。**
   `scripts/check/a11y/reflow.mjs` の `SHIPPED_DECLARATION_EXCLUSIONS` に
   **1 件 = (file, declaration, reason, occurrences)** を書く。理由はコードの中に残す
   （理由をコードに書かないと、次の編集者が理由を知らずに緩める）。
   除外は **宣言単位かつ回数単位** である。`occurrences` はその除外が
   **許容する宣言の出現回数**で、既定は **1**（省略しても緩くならない）。
   照合は (file, property, value) で行うが、許容回数は 1 宣言ごとに消費され、
   **使い切ったらそれ以降の同値宣言は違反として残る**。
   したがって「同じファイルに別の `nowrap` を足しても、許容回数を使い切って
   いればそれは違反のまま残る」。
   現在の除外は次の 7 件（`occurrences` = 許容回数）:

   | file | declaration | 許容回数 | 理由の要約 |
   | --- | --- | --- | --- |
   | `src/editorial/blocks/table.tsx` | `white-space: nowrap` | 2 | テーブル見出しセルは「ひとまとまり」の語。列見出しセルと行見出しセルの **2 箇所** だけ。表は名前付き scroll container の中にあり、その契約は `a11y:table:code:check` が持つ |
   | `src/editorial/menu/PublicNav.tsx` | `white-space: nowrap` | 1 | nav ラベルは単位（Issue #300）。行ごとには移れるが、語を割らない |
   | `src/editorial/menu/Breadcrumbs.styles.ts` | `white-space: nowrap` | 1 | 意図的に省略するタイトル（`overflow: hidden` + `text-overflow: ellipsis`） |
   | `src/keyboard/components/KeyboardDiagram.tsx` | `white-space: nowrap` | 1 | キーキャップのラベルは 1 つの短いトークン |
   | `src/keyboard/components/KeyboardPage.tsx` | `white-space: nowrap` | 1 | キー表のラベルは 1 つの短いトークン |
   | `src/keyboard/components/KeyboardDiagram.tsx` | `min-width: 710px` | 1 | 図のキャンバスは意図的に広い。名前付き `ScrollRegion` の中でスクロールする契約がある |
   | `src/keyboard/components/KeyboardPage.tsx` | `min-width: 40rem` | 1 | キー表は意図的に広い。名前付き `ScrollRegion`（`tableWrapStyle`）の中でスクロールする契約がある |

   gate の出力には **使用数と許容数** が出るので、緑でも穴の広さが読める
   （例: `src/editorial/blocks/table.tsx (white-space: nowrap ×2 / allowed 2)`）。

5. **レスポンシブオブジェクト（`{ base, md }`）で引っかかったら。**
   判定されるのは **320 px で適用される値**（`base`）だけである。
   `md` 以降の値は 320 px では適用されないので該当しない。
   `base` の値が本当に 320 px を超えるなら、
   その面は `min-width: 0` を持つなどして予算内に収める（下記 1 番目の制約）。
6. いずれも該当しない場合は **owner へ判断を仰ぐ**。

## 既知の制約 / 未対応範囲

- **flex / grid 子要素の `min-width: 0` は本 gate の対象外。**
  継承する body の `overflow-wrap` は、flex / grid の min-content サイズを
  下げない。広い単一トークンを flex 子に置く面は、その面が
  `min-width: 0`（または `overflow-wrap: anywhere`）を持つかという
  ローカルの設計判断であり、本 Issue の floor では決まらない。
- **gate は「宣言」を、出荷コードの走査として判定する。**
  走査するのは `src/**` の `.tsx` / `.ts` / `.css` で、
  判定するのは `white-space: nowrap` / `pre` と 320 px 超の `width` / `min-width`
  （`px` と `rem`。`rem` は CSS の初期値 **16 px** で換算する。`html { font-size }` を
  設定している面では換算値が変わるため、この 16 px は gate の前提であって実測ではない）。
  値は比較の前に正規化する（前後の空白除去 → `!important` 除去 → 小文字化）ので、
  CSS 形式と JSX 形式で判定は変わらない。`em` / `ch` などフォント依存の単位は
  **換算せず、判定不能として out-of-scope の節に出す**（黙って無視しない）。
  `flex` / `grid` の `min-width: auto`、`position: absolute` の要素、
  実行時に決まる幅などは **この gate は見ていない**。
- **除外の許容回数は、人が宣言した数字である。**
  gate は `SHIPPED_DECLARATION_EXCLUSIONS` の `occurrences`（既定 1）を
  **そのまま信頼する**。値を大きくすれば除外の穴は広がるが、gate 自身はその
  数字の妥当性を検証しない（宣言の根拠はコードと reason に残すのが責任）。
  したがって「除外した分だけ安全」という保証はない。ただし
  **緑でも除外行が必ず出力される**（使用数 / 許容数つき）ので、
  穴の広がりは読む人が検出できる。
- **「実画面」を測るのは capture の 出荷 route 測定で、対象は 2 route だけ。**
  測るのは `/`（Home）と `/portfolio/my-web-2026`（Article 形の長文ページ）で、
  指標は `documentElement.scrollWidth <= documentElement.clientWidth`
  （320 CSS px の viewport）。**他の route は測っていない**し、
  要素単位の溢れ（ボックスの内側で文字がはみ出す状態）は診断情報として
  記録するだけで判定には使わない。他 route の網羅は別 Issue の責務。
- **200% テキストで Home は横スクロールする（記録している、failed にはしていない）。**
  capture が 200% stage で実測した値は **`/` が document 578 px / client 320 px**
  （`/portfolio/my-web-2026` は 320 / 320 で収まる）。これは
  **SC 1.4.4 の失敗ではない**（1.4.4 が禁じるのは「内容の消失」であって
  「スクロール」ではないため）。ただし Issue #400 の受け入れ範囲にある目標
  （「テキスト拡大時に Home/Article が横スクロールしない」）には届いていない。
  原因は CJK の phrase 改行（`word-break: auto-phrase`）と
  flex / grid 子要素の `min-width: auto` の組み合わせで、
  修正は各面の `min-width: 0` ではなく**面の設計判断**（下記 1 番目の制約）に
  属する。capture はこの事実を **測った値として記録する**（ヘッダーと
  レポート JSON に残る）。**失敗扱いに変えるかどうかは owner の判断**。
- **capture は「測れなかったら失敗する」。**
  ローカル preview server が用意できなければ capture は exit 2（判定不能）で終了し、
  成果物は書かない（測っていないことを緑に見せない）。
- **出荷 route の browser 測定（`pnpm run a11y:reflow:check`）は CI では走らない。**
  CI が常時判定するのは静的走査（`pnpm run a11y:reflow:check`）だけで、capture は
  成果物生成の人手手順であった（`.github/workflows/` に capture job は無く、
  その capture entry point は Issue #1621 で撤去した）。したがって **宣言で表せない欠陥（flex / grid 子の `min-content`
  由来）は CI では検出されない**。この事実は PR 本文の「残存リスク」と同じ粒度で
  記録する。capture を CI に載せるかは owner の判断が要る
  （fast gate は offline・read-only の契約であり、`browser/` に Playwright spec を
  置くのは別 PR の責務）— 本 Issue では CI に接続しない。
- **fixture の描画は「合成ハーネス」の中での測定である。**
  出荷页面の測定は上記の出荷 route 測定であり、fixture の測定とは別の話である。
  どちらも「合格の代用の画像」ではない。
- **200% テキストは capture の stage で再現する。**
  実機のテキストのみズームは機械では再現できない。
- **レスポンシブオブジェクトの判定は「budget で適用される値」だけ。**
  `minWidth: { base: '640px', md: '0' }` の **md** の値は 320 px では
  適用されないので判定対象外であり、これは「穴」ではなく仕様である
  （SC 1.4.10 の予算は 320 px）。一方で **breakpoint が読めない値**、
  **配列値**、**入れ子条件**は判定不能として out-of-scope の節に出す。
- **capture が測る origin は照合で確定する。**
  build 出力がない（`pnpm run build` 前）環境では照合の基準が無く、
  capture は自分の preview を起動してそれを照合する。照合に失敗した origin は
  **測らない**。
