# round11 VL review — post-rebalance home first-views

model: mistral/mistral-large-4 (dotfiles-omp-mistral profile; requesty
gemma-4-31b-it hung on free-tier, pixtral previously used)

captures: `../../round11/{a,b,c}-home-fv.webp` @ heads
A `143e996d` / B `6eb4cfa9` / C `6b79d9c6` (home surfaces unchanged by
the mobile-overflow commits — captures remain valid)

## scores

| 案 | score | 前回 (round10/11) |
|---|---|---|
| A poster-plate | 7/10 | 6.5/10 |
| B field-ledger | 8/10 | 4–6/10 |
| C the-venue | 7/10 | 5–6.5/10 |

## flag verdicts

### A
- 右端 card / 下端 tabs の bleed → 意図的（poster collage grammar）
- marquee 左端 clip → ticker の連続表現として意図的
- 「解析の設定」pill × marquee → Issue #495 必須 consent UI（全案共通）
- 「EST. 2024 —」の窮屈さ → marginalia 語法、許容

### B
- 縦書き headline が fold 下端で glyph 切れ → fold 境界の意図的 crop
  （text は継続を示唆する設計）— 許容
- 「63」counter 半 clip → transect gauge の端読み、計器 idiom
- sidebar 低コントラスト → specimen mockup の縮小再現、意図的
- consent pill × dashed rail → 上記同様
- 「/」装飾・cyan 二重強調 → field-ledger の記号語法

### C
- centerpiece card 下端が黒 bar で slice → venue stage bar idiom
- FLOOR PLAN ラベル微小 → 前 round で増補済み、vitrine 計器として許容
- 「PIECE 01」左端切れ → DOM 実測で該当要素なし（l>=421）→ 誤検出
- breadcrumb pill の中央揃え → lobby 語法
- watermark glyph → 5% opacity 意図的
- ghost mascot → 仕様必須キャラクター

新規の実欠陥なし。スコアは全案で改善または維持。
