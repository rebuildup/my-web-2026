# `/tools` を「一目で見つけて、すぐ開く」一覧へ再構成 — 旧案の記録

> a01b2013a7 の事後評価です。ここでの合格判定は撤回しました。画像を押してから実物の入力と出力、一覧への復帰を [#1737](https://github.com/rebuildup/my-web-2026/pull/1737) で再検査しています。

Issue #1560（親 #1551、v0.26.3 本番再監査）。owner 指摘は

> ツールカードが独立しておらず、説明が冗長、コンテンツ幅が狭く一覧の利用目的を満たさない。
> 主目的はツールを一目で見つけ、すぐ開くこと。

で、この記録は再構成後の**実描画**を測ったものである。

## 1. 何を変えたか

| 項目 | 変更前（本番 `4db768c54`） | 変更後（この tree） |
| --- | --- | --- |
| 導入 | 長い段落（「各ツールは独立した repository で開発し、同じ origin から配信」）+ CATALOGUE サイドバー（Available / In preparation の 2 数値） | 1 行（`Tools · 15 個` / 見出し / 一文）。同じ origin・repository の説明とサイドバーは削除 |
| コンテンツ幅 | 読み物の 800px 段（2 列） | #1657 の wide 1024（PC）。ツール一覧は索引面なので読み物の段に載せない |
| 1 枚 | 境界なし・画像 + 大見出し + 説明 + 「開く」CTA + open-in-new グリフ | **独立したカード**（Panel: 実スクリーン + 名称 + 2 行の用途 + カテゴリ語）。「開く」ラベルとグリフは撤去（カード全体がリンク） |
| カード間 | 余白のみ | 面 + hairline + radius、`gap` で分離（PC 24px / SP 12px） |
| 準備中 | 「準備中」バッジ付きの非リンク行 | 専用帯の**破線カード**（面は `bg.subtle`、リンクなし、押せそうに見えない） |
| 主ランドマーク | なし（axe best-practice `landmark-one-main` / `region`） | `<main id="main">` を追加。axe 違反 0（1280 / 390） |

データ・機能は不変: `listToolIndexEntries()` の available / planned、ツール個別ルートと iframe 契約、`[data-tool-slug]` / `[data-tool-state]` / `[data-tool-badge="coming-soon"]` のフックはそのまま。

## 2. 実測（production データ、同じ tree）

| 幅 | ページ高 | 横 overflow | 列 | カード幅 | 最初の viewport で見えるツール | 実スクリーン |
| --- | --- | --- | --- | --- | --- | --- |
| 1280 | 4,478 → **2,381** | 0 | 2 → **3** | 382 → 325 | 2 → **6** | 15/15 |
| 1440 | 4,478 → **2,381** | 0 | 2 → **3** | 382 → 325 | 2 → **6** | 15/15 |
| 390 | 7,800 → **3,104** | 0 | 2 → 2（PC の 3 列を潰さない） | 167 | 1 → **6** | 15/15 |

- カード境界は実測で `background: rgb(255,255,255)` / `border: 1px` / `radius: 16px`。
  hover で `border-color: rgb(201,201,194) → rgb(116,116,125)`（`border.subtle` → `border.strong`）。
- SP のカード間 gutter は 12px（PC 24px）。167px のトラックでも名称と用途 2 行が入る。
- ツール名は 2 行クランプ。`Sequential PNG Preview` のような長い名称を 1 行省略しない。

再現:

```sh
pnpm run dev:production-data -- --port 15911 --strictPort
node .tmp/measure-tools.mjs http://localhost:15911   # 18 checks（全 PASS）
```

## 3. 契約との整合

- **C-5（list-primitive-required）**: 箱付き `<li>` は禁止で、「§4.4 のカードに相当する
  ものは Grid + Panel で描く」。ツールタイルは INTERACTION（カード全体がリンク）と
  CLASSIFICATION（スクリーン + カテゴリ語）の両方に当たるため `Panel` を使う。
  `<li>` は無装飾のまま（list 意味論と `[data-tool-slug]` フックを保つ）。
- **C-6（control-primitives-required）**: カードの面・境界・radius は `<li>` 側の
  `Panel` が持ち、`<a>` はレイアウトのみ。CTA を消したので hand-rolled な
  control も消えた。
- 旧 `sectionAllowlist` の `/tools` 例外（プレビュー面の `bg.subtle`）は、
  Panel の中に入って C-3 の対象外になったため撤去（例外が何も免除していない
  状態は gate が stale として落とす）。
- `node scripts/check-ui/contract.mjs` — **0 violation / 0 stale / 0 duplicate**。

## 4. 検証

- `pnpm run validate:fast` — 75/75
- `npx vitest run src/tools` — 163 pass
- ブラウザ: `tests/browser/tools/index.spec.ts` 5 pass / 1 skipped（manifest に
  `host_disabled` が無いための設計上の skip）
- axe-core（wcag2a/2aa/21a/21aa/22aa + best-practice）: 1280 / 390 とも **違反 0**

## 5. 残っている作業（この単位の外）

- 準備中ツールは現在 0 件。破線カードの帯はコード上残してあり、manifest に
  `host_disabled` が現れれば描画される（`registry.test.ts` の合成 manifest が契約を保持）。
- ツールのスクリーンは `scripts/capture/design/previews.mjs` の既存撮影のまま。
  撮り直しが必要な場合も本 issue のスコープ外。
