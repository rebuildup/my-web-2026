# direction 比較ハーネスの記録（0.8.1 / Issue #764)

作成: 2026-11-02 / design workstream
位置づけ: **製品の surface ではない。** owner が A / B / C を画面上で判断するための比較ハーネスで、
判断が終わったらハーネスごと捨てる。ここに残すのは「何を、どの条件で、何が出たか」の記録であって、
実装ではない。実装は `docs/verification/design/` のこの記録を根拠に、別 Issue / 別 PR で行う。

## 1. 何を決めるためのハーネスか

- direction（A: INK / SIGNAL、B: MONOCHROME / SIGNAL、C: SHARPENED CURRENT）の選択。
- B が選ばれた後、**モノクロの明度階層**が実用に耐えるか。
- 色を 1 色に収斂させずに済むか。**コンテンツが色を持つ**とき、1 画面に何色まで同居できるか。

owner の判定は 2026-11-02 に B（MONOCHROME / SIGNAL）。ただし「このままでは使えない」。
色は「候補から 1 色を選ぶ」話ではなく、黄色しか使えない状況にしないこと、という訂正が付いた。

## 2. 再現手順

```sh
# worktree .764 / branch 764（base release-0-8-1）
pnpm dev -- --port 3300 --strictPort
```

| 目的 | URL |
| --- | --- |
| 比較ボード | `http://localhost:3300/compare?path=/&theme=dark` |
| モノクロ階層（節 1） | `http://localhost:3300/compare?path=/&theme=dark#scale` |
| 色の体系（節 2） | `http://localhost:3300/compare?path=/&theme=dark#colour` |
| 方向別の実画面 | `http://localhost:3300/?direction=a&theme=dark`（a / b / c × dark / light） |

方向別の実画面は、head の parser-blocking script が
`/preview-assets/dir-{a,b,c}-{dark,light}.css` を link するだけの仕組みで、hydration には触れない。
CSS はハーネス側の生成器（`script/generate-preview-css.mjs`、`pnpm run preview:css`）で作り、
`public/preview-assets/` に置いていた（5.2 MB。大半は self-host した Material Symbols の woff2）。
これらのスクリプトと生成物はハーネスと一緒に消えるので、この記録には含めない。

## 3. 節 1 — モノクロ階層（B）

11 役割を、その面の上に本文・補助文字・hairline・強い罫線を載せた状態で描いた。hex の表は出していない。

役割: ページ地 / 沈んだ面 / 上がった面 / 押せる面 / hairline / 強い罫線 / 補助文字 / 副次文字 /
本文 / 反転地 / 無効。

- light と dark は反転ではない。それぞれの地から独立に組んだ。
- 面の分離は塗りの差だけで、装飾 border は使っていない（owner 判定: border は残せない）。
- `bg.control`（押せる面）は「地から一段上の塗り」としてだけ現れる。

実装（ハーネス内）: `src/preview/scale-b.mjs`（値）、`src/preview/specimens.tsx`（描画）。

## 4. 節 2 — 色の体系

3 案。どれも**同じ題材**（同じ 3 作品・同じ 3 状態・同じ操作）で描くので、差は色の載り方だけになる。
数値は描画後の DOM（`[data-coloured]` の `getBoundingClientRect()` 合計 ÷ 標本面積）から測る。

| 案 | 系統数 | 同時に色を持つ色相 | 彩色面積（実測） | 状態 | 操作 |
| --- | --- | --- | --- | --- | --- |
| I — 少数高彩度 | 4 | 4 | 2.4% | 無彩色ピル | 紫 1 系統 |
| II — 多数中彩度 | 7 | 7 | 3.7% | 状態ごとに系統 | 紫 1 系統 |
| III — コンテンツ分類固定 | 3 | 3 | 2.7% | 分類の色を借りる | 墨（色を足さない） |

全案に共通の運用規則:

- 色は slug / 分類から決定的に導く（乱数で振らない）。
- 長文・大きな面の塗りには色を置かない。色は 1 行・1 語・1 ピルまで。
- 操作の系統は 1 つに固定する。散らすのは内容側だけ。
- 地は無彩色。彩色面積は 1 画面 5% 前後を上限とし、実測して超えたら色を減らす。

実装（ハーネス内）: `src/preview/colour-systems.mjs`、`src/preview/colour-specimens.tsx`。

## 5. 同意帯（解析停止の表示）

実アプリの同意通知は `position: fixed; bottom: 12px` のカード。ハーネスでは標本 iframe が
それぞれ自分の viewport に対して固定するため、ボード上に複数浮いていた。

- 標本 iframe 側: `onLoad` 後に `contentDocument` から `[data-testid="analytics-consent"]` を除去
  （`MutationObserver` で再出現も除去）。**ハーネス側だけの変更**で、`src/routes/**` /
  `src/editorial/**` の実装には触れていない。
- ボード側: 1 個だけを viewport 下端に固定し、全幅帯として描く（border / radius / shadow なし、
  内容列は 960px 中央）。

DNT と GPC を有効にした Playwright での実測（ハーネス branch 上で実行。全 iframe の文書も走査）:

| viewport | トップ文書 | iframe 6 文書 | bottom / innerHeight | スクロール後 |
| --- | --- | --- | --- | --- |
| 1440×900 | 1 | 0 | 900 / 900 | 743（不変） |
| 390×844 | 1 | 0 | 844 / 844 | 640（不変） |

## 6. ゲートを通すために何をしたか

ハーネスを載せると、リポジトリの契約が「新しい published route」として正しく反応する。緩めず、
その route を**分類する**方向で通した（すべてこのブランチ限りで、閉じれば消える）。

| ゲート | 反応 | 対応 |
| --- | --- | --- |
| `log:redaction:check` | `src/preview/generate-css.mjs` が `console` に触れていた | 生成器を `script/generate-preview-css.mjs` へ移した（`script/**` は logger を経由しない規約）。`pnpm run preview:css` |
| `seo:status:check` | `/compare` が未分類 | `harness-compare-noindex` 行（200 / noindex / sitemap 対象外）+ workerd の proof テスト。`/compare` の head に `robots: noindex, nofollow` |
| `routes:quality:check` | `/compare` が manifest に無い | `quality/audit/route-coverage.json` に 6 family すべて `excluded` + 理由 |
| `bundle:budget:check` | `/compare` の cap が無い | 実測して cap を追加（下記） |
| `html:standards:check` | `/compare` が manifest に無い | `quality/rules/html-standards.json` に `mode: "render"` で宣言（board も標本 iframe も実文書のため） |
| `seo-head` policy（`test`） | `/compare` に description / canonical が無く、noindex が未宣言 | head に description と絶対 canonical を追加し、noindex を `script/seoHeadContract.mjs#INDEX_EXCLUSIONS` に記録 |
| `test` → `check-asset-licenses` | `public/preview-assets/**` が権利記録に無い | 生成 CSS は `repository-generated`、woff2 は `unknown-provenance` として `quality/signoff//assetLicenseInventory.json` に記録。どちらも `unpublished`（ハーネスは配備しない）。フォントの権利は判断せず未確認のまま残した |

新規の owner ディレクトリ（`src/preview/**`）は**作らない**方針で閉じた。`src/preview/**` は
比較ハーネスの一時実装で、AGENTS.md §3 の obligation を持たない。製品に入れるのは、選ばれた
direction の token と primitive の変更だけで、`src/preview/**` は持ち込まない。

## 7. 閉じ方

1. 判断が済んだら PR #798 は **close**（merge しない）。この記録は release ブランチへ
   ドキュメントとして切り出す（ハーネスは含めない）。
2. 実装は別 Issue / 別 PR（base は次の release ブランチ）。触るファイル・案ごとの差分・検証は
   その Issue に書く。
3. モノクロ階層の値と色の体系は、実装 PR で `src/editorial/palette/tokens.ts` /
   `semantic-tokens.ts` に落とす。ハーネスの inline style は引き継がない。

## 8. 2026-11-04 の所有者判断と着地

所有者の発言（この記録を書いたセッション内）:

> OK アクセントカラートークンのみ承認する。モノクロのトークンがないため、
> このまま全面適用はできない。モノクロのトークンをカラーに載せる必要がある

決定として読める内容は 3 点:

1. **アクセント色（分類の 3 系統）だけを承認する。** ほかの色は承認されていない。
2. **モノクロの token 階層が無いので、このまま全面適用はできない。** 全面適用は
   未承認であり、この PR の範囲外。
3. **モノクロの token を色に載せる。** 色面の文字色は色ではなく、モノクロ階層の
   墨（`mono.ink.onColour`）で決まる。

着地したもの（この PR、`release-0-8-1` 上の未 merge 差分）:

- `src/editorial/palette/tokens.ts#colors.mono` — 明 / 暗を独立に設計した 15 値。
- `src/editorial/palette/semantic-tokens.ts#colors.mono.*` — surface 6 / line 2 / ink 7。
  `mono.ink.onColour` / `onColourInverse` は「色面に載る墨」の役割。
- `src/editorial/palette/semantic-tokens.ts#colors.accent.field.{design,code,writing}` —
  承認された accessor。両 appearance とも 500 段。
- `script/checkA11yContrast.mjs` — モノクロ階層 14 対と色面 6 対を追加。
  `mono.line.hairline` は `border.subtle` と同じ理由で matrix から除外し、除外理由を
  出力に明記する。
- `/design-system` の `01 — Color` — 色面の標本、モノクロ階層の梯子、色面に墨を
  載せた状態、全 token 台帳。

着地していないもの（この PR の時点では）: `bg.*` / `text.*` / `border.*` の
全面張り替え。所有者の承認が無かったため、`223eec39` では明示的に範囲外として残した。

## 9. 2026-11-04 の全面適用（Issue #887）

所有者の追加判断:

> OK デザインシステムはこれで確定し、並列ワーカーを駆動してサイト全体のデザインに適合させる

これを受けて、`223eec39` が範囲外としていた全面適用を Issue #887 で行う。
固定した順序は次のとおり。

1. `13f60653` — `bg.*` / `text.*` / `border.*` を `mono.*` の射影にする。
   操作（`bg.accent` / `bg.inverse`）は墨、`text.accent` も墨とし、リンクは
   常時の下線で示す。`accent.positive|negative|warning` は色ではなく
   `mono.ink.text` への**暫定エイリアス**に落とし、状態の hue を一度に閉じる。
2. 4 つの並列ワーカー（`887-a` Home / `887-b` Portfolio・About・Projects /
   `887-c` 共通 chrome・Contact / `887-d` Admin・Tools・Keyboard・Legal・
   External API・Design system）が obligation ごとに適合させる。
3. 状態エイリアスの削除、`src/editorial/palette/colors.md` と本記録の更新、公開 route の
   実測。

判断の変わらない点: 色は分類だけが持つ（`accent.category.*` / `accent.field.*`）、
操作は墨、状態は形と語、彩色面積は 1 画面 5% 前後。


**この記録は所有者の発言を転記したもので、所有者確認の代行ではない。**

