# round7 — Commission 実績の実作品化

heads: A `a3c6e06c` / B `bf2cac61` / C `b698cc0e`（`1266-proposal-*`）

## 変更

AC §4 は Commission の実績を「実際の制作物と結び付ける」ことを
要求するが、3案とも実績は散文 + `/portfolio` リンクのみだった。
各 route が公開 portfolio index（`/`・`/portfolio` と同じ
`listPortfolioProjects` server function、障害時は index リンクへ
縮退）を読み、cover 付き最大6作品を各案の文法で展示するように
した。`CommissionPage` は狭い `CommissionWork` prop のみ受け、
portfolio obligation を import しない。

| ファイル | 対象 |
|---|---|
| `a-commission-works.webp` | A SP.02 / REFERENCES（poster plate + stagger） |
| `a-commission-full.webp` | A /commission 全頁 |
| `b-commission-works.webp` | B SHT.03 / REFERENCES（ledger rows） |
| `b-commission-full.webp` | B /commission 全頁 |
| `c-commission-works.webp` | C C.04 Gallery（vitrine pieces） |
| `c-commission-full.webp` | C /commission 全頁 |

実データ6作品（ae-a8n / ae-devtools / herdr-plugins / herdr-t3 /
my-web-2026 / ty-plus）の cover が `/media/portfolio/...` から配信
され、各 plate は `/portfolio/<slug>` へリンクする。

検証: SSR HTML に6リンク・6 cover img、console error 0（3案）、
contact vitest 40/40 ×3、tsc/biome clean。desktop light、1440px、
@2x、2026-12-01 撮影。

## 追加: C floor plan の製図化（`dd90ec96`）

C の VenuePlan はこれまで room code のテキスト一覧だけで、
「the venue」が約束する建築図面を実際には描いていなかった。
SVG の平面図（corridor spine + 幅の異なる room 矩形 + 扉 gap +
active room の code-field accent 塗り）を追加。`aria-hidden` の
装飾で、セマンティック token 駆動のため dark mode / reduced
motion は追加対応不要。

| ファイル | 対象 |
|---|---|
| `c-floorplan-drawing.webp` | C `/` 左上の floor plan カード（SVG 平面図 + 一覧） |

## 追加: B transect gauge の計器化（`0f99f5a2`）

B の scroll-progress chrome は 2px の fill bar のみだった。
10% ごとの survey tick + mono パーセント readout を持つ実際の
計器に変更（同一 scrub、reduced-motion では静止の空計器）。

| ファイル | 対象 |
|---|---|
| `b-transect-gauge.webp` | B `/` 上端の transect gauge（scroll 53% 地点） |

## 追加: B spine の測量化（`2a145106`）

A・B で station rail / dots がピクセル同一だったため、B 側を
field-ledger の器具に差別化: spine を破線 transect に、
station mark を角ばった survey stake に変更（A は印刷の
hairline + 丸ドットのまま）。

| ファイル | 対象 |
|---|---|
| `b-survey-rail.webp` | B `/now` 左端 rail（破線 + stake station） |
| `a-registration-rail.webp` | A `/now` 左端 rail（registration mark） |

## 追加: A rail head の registration mark 化（`0ef6d71c`）

A の rail は B と同じ無地 accent dot だった。poster-plate の文法に
沿って印刷のレジストレーションマーク（版合わせ十字）に変更。
B の survey stake と対になる記号で、2つの spine が各々の
職能を名乗る。`aria-hidden` 装飾、console error 0。

## 追加: reduced-motion 証跡

`/commission` works 面の reduced-motion first-view を3案分収録
（`*-commission-works-rm.webp`）。console error 0。

## 追加: commission works への kind ラベル（A `a3c6e06c` / B `bf2cac61` / C `b698cc0e`）

各カードのメタ情報に portfolio facet の kind（開発 / 映像 / デザイン / その他）を
`FACET_LABEL_JA` 経由で付与。A は `[kindLabel, periodLabel]` join、
B は period 行に併記、C は DidacticLabel meta に併記（periodLabel 無しは `published` fallback）。
`*-commission-works.webp` / `*-commission-full.webp` を現行 head で再撮影。
