# `/about` を Home のデザイン言語で再構成 — 旧案の記録

> 785782a2d2 までの事後評価です。見出しや列数による改善判定は撤回しました。現行の採否は [#1740 の比較条件](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098588065) に従い、Home から作例に到達し、本人の担当範囲と出典を確かめられるかを [#1737](https://github.com/rebuildup/my-web-2026/pull/1737) で再評価しています。

Issue #1555（親 #1551、v0.26.3 本番再監査）。owner 指摘は

> そもそも何も変わってない。独自のヘッダーが他のヘッダーと被る。
> …冒頭で人物・所属/学年・主要活動が分かり、能力/実績/経歴/制作物への
> 自然な全体構成。長文の自己解説、無意味な改行・セクション反復を撤去。

で、この記録は再構成後の**実描画**を測ったものである。

## 1. 構成の変更（7 章 → 3 章 + hero）

| | 変更前（v0.26.3 本番 / `4db768c54`） | 変更後（この tree） |
| --- | --- | --- |
| 章立て | 7 章（Identity / Throughlines / Skills / Selected work / History / Today / Active & parked） | hero + 3 章（Works / Skills / Record） |
| hero | テキストのみ。`Narrative` 索引が 7 つの章名を並べ直していた | 実作例の cover を 4 枚（cover が 2 枚なら 2 桁）+ 事実チップ + 名前 + 一文 + CTA 4 つ |
| 人物の再掲 | hero の直後に name / handle / role の `<dl>`（同じ 3 つ） | 撤去（hero が同じことを言っている） |
| 作品 | 4 つの `article` がテキストのみ（画像なし） | 16:9 の cover + 題 + 種別 · 年 + 2 行要約。PC 2 列 / SP 1 列 |
| 能力 | 4 グループの縦一列 | 2×2（PC）/ 1 列（SP） |
| 経歴と現在 | 別々の章（History / Today / Active & parked） | 同一 band の 2 列（PC）: 左 = 確認済み時系列、右 = いま / 進めている / 保留 / 予定 |
| 章見出しの説明文 | 5 章が「この章は何か」を 1 段落で説明 | 各章 1 文（読む人に向けた要約）に短縮 |

データは不変（`identity` / `interests` / `skills` / `experience` /
`career` / `current` / `future` / `externalHandles` のすべてを描画）。
`interests` は Works 章の「通底していること」strip に移した。

## 2. 実測（同じ tree、production-readonly データ）

| 幅 | ページ高（変更前 → 変更後） | 横 overflow | 章数 | 作品の実画像 | Works 列 | Skills 列 | Record 列 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1280 | 6,944 → **5,859** | 0 → 0 | 7 → **3** | 2/4（他 2 件は「プレビュー未登録」の面） | 2 | 2 | 2 |
| 1440 | 6,944 → **5,859** | 0 → 0 | 7 → **3** | 同上 | 2 | 2 | 2 |
| 390 | 9,109 → **8,227** | 0 → 0 | 7 → **3** | 同上 | 1 | 1 | 1 |

- hero の cover strip は `md` 以上でのみ表示（SP では人物が先に来る。4 枚の
  16:9 を縦積みすると最初の画面が作品で埋まり、人物が押し出されるため）。
- 作品 4 件のうち実 cover があるのは 2 件。残り 2 件は空の矩形ではなく
  「プレビュー未登録」の面 + 語で出る（`views.tsx` と同じ規則）。
- 横 overflow は 3 幅すべて 0、`main` のカラムは Home の座標（読み物 = 800 /
  作品 band = 1024）に従う。

再現:

```sh
pnpm run dev:production-data -- --port 15911 --strictPort
node .tmp/measure-about.mjs http://localhost:15911   # 19 checks（全 PASS）
```

## 3. 検証

- `pnpm run validate:fast` — 75/75
- `npx vitest run src/about` — 92 pass（6 files）
- `node scripts/check-ui/contract.mjs` — 0 violation / 0 stale / 0 duplicate
  （旧 `gridAllowlist` の `/about` 例外は、`<dl>` ごと消えたので撤去）
- ブラウザ（ビルド済みプレビュー、seeded local D1）:
  `tests/browser/pages/about.spec.ts` 10 pass / `nav.spec.ts` 15 pass

## 4. 章見出しの固定

`tests/browser/pages/about.spec.ts` は章の**数**を assert する（3）。
owner の指摘が「何も変わってない」だったので、散文の band が静かに
4 つ目として増えることは、その指摘の再発として落ちる。

## 5. 残っている作業（この単位の外）

- `interests` の文言は著者データのまま（要約ではなく現行文）。短くしたい場合は
  `src/about/profile/data.ts` の編集として別途判断が要る。
- 作品 4 件のうち 2 件は R2 に cover が未登録（データ側）。
- 人物写真は置いていない: このリポジトリは public な肖像画像を持っておらず、
  無いものを「らしく」埋めることはしない。
