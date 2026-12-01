# round12 — /activity VL review → data-encoding fixes

head at capture: B `1bfbf52a` / C `5a12adca` (A `143e996d` unchanged)

full-page VL review (mistral-large-4) of `/activity` ×3 found one real
data defect plus legibility gaps; deterministic DOM checks cleared the
rest (no h-overflow, no clipped text at 1280px — fullPage screenshot
artifacts).

## 修正

- **B `1bfbf52a`**: MEASURED CONTRIBUTIONS のバーが全件 100% 幅で
  描画されていた実バグ — Panda `css()` は runtime template の
  `width` を抽出できず class が無効化 → auto=100%。inline `style`
  へ移し、実測 100/60/48/30/26% の勾配を確認。
- **C `5a12adca`**: wing directory の MonthStrip を 1.25→1.5rem に
  拡大し JAN–DEC の月軸ラベル行を追加（VL「軸・目盛りなし・判読不能」
  指摘）。SOURCES strip に hairline 区切りを追加
  （「divider なしで繋がっている」指摘）。

## VL 判定の内訳（/activity full-page）

- A 5/6: クリップ系指摘は fullPage screenshot の artifact
  （DOM 実測 scrollWidth=1280・clip 要素なし）。凡例キャプションは
  既存（VL が fold 外を未認識）。データ帯は既に凡例付き。
- B 4/5: バー非符号化 = 実バグ → 修正。WORKS 右半分の余白は
  scattered-specimen grammar の意図的ネガティブスペース。
- C 4/6: strip 判読性・status strip 連結 = 実指摘 → 修正。
  sidebar 重複・余白帯は venue 構成の意図的要素。

## 追補2: /now + /stack VL review → 修正

- **B `26752f3b`**: /now focus roster が 3 列でカード ~130–190px、
  本文が1語ずつ改行 → `columns={2}`（実測 229px）。
- **A `b07602bb` / B `26752f3b` / C `e1de696d`**: focus card 題名に
  `wordBreak: auto-phrase`（日本語の語中改行を抑止）。
- **C `e1de696d`**: /now lobby の `L.00 / ENTRANCE` が VenueRoom
  doorPlate と重複 → インライン表記を除去。plaque の kicker を
  `text.muted` → `text.default`（可読性）。
- **A `d73d3828` / B `74067eb0` / C `1190c2f1`**: /stack の VL 指摘
  「アイコン+名称の羅列が主役（spec: 関係・使い方を視覚化）」に対し、
  各案の atlas/vitrine 直上に **REQ PATH — request lifecycle**
  ダイアグラムを追加。browser → Workers edge → Start·React SSR +
  Hono API → D1·R2 → response の実経路を各案文法で図式化
  （A: 罫線プレート / B: 破線 transect + square stakes /
  C: pill rooms）。

`*-stack-reqpath.webp` 3 点追加。
