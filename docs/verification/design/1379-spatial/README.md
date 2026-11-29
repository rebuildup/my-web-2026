# Issue #1379 — Spatial Directions 比較 README

#1373 の 4 キー・ビジュアル方向を受け、**ページ全体を通した空間構成**として再設計した 2 方向。
各方向は `home.html` + `portfolio.html`（通しの静止画コンポジション）+ `storyboard.html` +
`motion/m1–m5`（HTML モーションスタディ + webm/gif）で構成される。

詳細な美術指導は `docs/visual/spatial-direction-2026.md` を参照。

## 成果物一覧

| Direction | Home composition | Portfolio composition | Storyboard | Motion |
|---|---|---|---|---|
| **field-ledger**（dark） | `field-ledger/home-composition.png` 1440×5914 | `field-ledger/portfolio-composition.png` 1440×9202 | `field-ledger/storyboard.png` | `field-ledger/motion/m1–m5.{html,webm,gif}` |
| **poster-plate**（light） | `poster-plate/home-composition.png` 1440×5795 | `poster-plate/portfolio-composition.png` 1440×7862 | `poster-plate/storyboard.png` | `poster-plate/motion/m1–m5.{html,webm,gif}` |

共有素材: `../1373-keyvisuals/_assets/`（covers / tool-previews / melty / fonts / ornaments / sitemark）
派生素材: `_assets/*-strip.webp`（Melty スプライト 10 種 — 再パック 5 + 新規合成 5、レシピは `poses.md`）

## 比較表

| 軸 | field-ledger | poster-plate |
|---|---|---|
| **ground** | charcoal dark。cyan field がセクションを横断 | paper light。facet 色は「色票チップ」に限定 |
| **spine** | S.00–S.05 station、№ が左端を下る | H.00–H.05 / P.00–P.06、同じ spine 文法 |
| **境界の表現** | 次節の色が前節を斜めに食う bleed（clip-path） | プレートが境界をまたぐ crop（回転 + 重なり） |
| **目録の文法** | № + facet mono 行、hairline 帳簿 | № + facet 色チップ + specimen ラベル |
| **dark の使い方** | 全面 dark が基調 | closing のみ dark gallery room に落とし込む |
| **Melty の役割** | フィールドを横断する「案内人」 | プレートの脇で「見ている/振る」脇役 |
| **モーションの主役** | field bleed と Melty traverse | poster register（marks/sun/ticker）と ledger reveal |
| **web 実現性** | 高い（CSS gradient + clip-path + steps()） | 高い（同上 + 回転 transform） |
| **editorial 整合** | dark ground は新規性。semantic tokens に charcoal あり | paper ground + mono は既存言語とほぼ一致 |

## 推奨（暫定）

- **採用候補は poster-plate**。paper ground は editorial の原則と一致し、
  「dark は closing の一場だけ」という緩急が #1373 の比較でも支持された。
  field-ledger は「dark 版の対抗馬」として、facet 色を大胆に使いたい場合の選択肢。
- 両方向とも spine + bleed/crop + Melty 動線の**通しの文法は共通**なので、
  実装時は ground（light/dark）と facet 色の運用だけを差し替えられる設計になっている。

## 却下した組み合わせ（記録）

- **sprite-field × dark-gallery**: dark×dark で地続きになりすぎ、facet 色の「入口」意味が薄い。
- **publish-poster × ledger-plates**: paper×paper で home/portfolio の表情差が出ない。
- **nav バー常設**: 両方向とも spine に置き換え（VL 批評 round 1–2 の「連続性を切る」指摘）。
- 詳細は `docs/visual/spatial-direction-2026.md` §7。

## 再現方法

```bash
cd docs/verification/design/1379-spatial
node tools/capture.mjs shots     # 4 ページの full-page PNG 再撮影
node tools/capture.mjs checks    # overflow / off-canvas / text clip（現状すべて 0）
node tools/capture.mjs video field-ledger/motion/m2-field-bleed.html out.webm 8
# playwright は /Users/rebui/work/my-web-2026-1266v3/node_modules のものを参照
# （capture.mjs 内の import パスを環境に合わせて調整）
```

storyboard.png / composition.png は `?static=1`（reveal アニメ停止）で撮影。
frames/・frames-port/ は live スクロールの途中状態コマ。
