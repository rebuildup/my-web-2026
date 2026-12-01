# Web Vitals 観測 — Issue #1266 AC-07 性能証跡

計測: Playwright Chromium、desktop 1440×900 / light / dsf1、
consent denied (seeded)、**dev server**（`pnpm dev`、未バンドル）。
LCP = largest-contentful-paint、CLS = layout-shift 累積
（hadRecentInput 除外）、ページ途中までスクロール後に採取。
本番 build/preview での再計測は採用案決定時に推奨
（dev server の module graph・font CSS は本番と異なる）。

## 結果サマリ（生データ: vitals-{a,b,c}.json）

| route | A poster-plate | B field-ledger | C the-venue |
|---|---|---|---|
| / | LCP 1700 / CLS .191 | LCP 392 / CLS .026 | LCP 1060 / CLS .299 |
| /portfolio | 780 / .0002 | 192 / .267 | 356 / .0003 |
| /portfolio/aulymo-v03 | 324 / .190 | 156 / .299 | 392 / .319 |
| /about | 6984 / .184 | 588 / ~0 | 756 / .0001 |
| /activity | 192 / .190 | 296 / .001 | 500 / .0001 |
| /contact | 144 / .001 | 144 / .0005 | 236 / .0008 |

## 観測と残リスク

- **CLS の主要因は webfont swap**: A `/` の shift source を
  DOM 実測すると Explore グリッド内のテキストカード
  （facet 色面 LI）が font 読み込みで 187→209px に成長し、
  以下の全コンテンツを ~105px 押し下げた（impact ~0.09×2）。
  size-adjusted fallback（Issue #386 の指標調整済み
  Hiragino 面）は導入済みだが、CJK の auto-phrase 改行と
  Zen Kaku Gothic New 実寸の残差で 1 行分の reflow が残る。
  同じ typography 基盤を共有するため 3 案に共通の残リスク。
  `font-display: optional` 化や woff2 preload は別途判断。
- **portfolio detail の CLS .19–.32** は media（R2 画像 /
  YouTube facade）の decode 時の再配置が主因と推定。
  `PortfolioMedia` は width/height を行データから取るが、
  lazy decode と facade 置換で残差がある。実測で要追跡。
- **A /about LCP 6984ms** は dev server の cold compile
  （初回アクセス）の影響が大きい。warm 再計測では改善する
  見込みだが、本番での確認が必要。
- LCP 自体は dev 環境のため絶対値は参考値。案間の相対比較
  （同一データ・同一計測系）では B が最も軽い傾向。
