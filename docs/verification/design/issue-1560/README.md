# Issue #1560 — /tools デザイン検証スクリーンショット

PC（1280px）/ SP（390px）の Before / After / Home 並置スクショ。
コミット `5300be718`（branch `1560`）撮影。

## Files

- `before-tools-*.png` — `main` の /tools（改修前。「01 — Available / 02 — Planned」の
  機械的番号連打 + 均一 2 カラムカード反復 + hero 脇の counts ボックスの構成）
- `after-tools-*.png` — `1560` の /tools（After 単体）
- `composite-tools-pc1280.png` / `composite-tools-sp390.png` —
  Before(main) / After(1560) / Home を同一縮尺で並置
- `home-*.png` — Home 参照（視覚正本）

## 構成意図（round 4 全体構成の記録）

- **訪問目的**: 「目的のツールへ即座に到達すること」。主役は実画面
  （`/tool-previews/*.webp` の実撮影）を持つツールカード。
- **操作のsplit**: ページの切り口は「何をしたいか」（つくる / 書く・学ぶ /
  日常の作業 / 遊ぶ）。`TOOL_TAGS` のページローカル分類を到達用に再グループ化し、
  細分タグはカード上に残して facet ステップとエントリステップで答える問いを分けた。
- **主役大 + 補助小**: featured facet は実画面を主役にした全面カードリンク
  （Home のカードベース: 平面 `bg.surface` + radius md + 共有 control 遷移）、
  compact facet は白い Panel の上のアイコン主役行。全面カード → 半幅パネル →
  全面カードのリズムで、機械的な番号連打・均一反復・フルブリード線なし。
- **色面の役割**: 地色は Home の ground、白面は facet ごとの情報のまとまりの境界と
  してのみ使う。hero の箱は置かず、ヘッダはテキスト + モノノートの件数
  （公開 15 本 ・ 準備中 0 本）。

## Capture conditions

3 サーバーとも `MY_WEB_2026_DATA_SOURCE=local` + 本番公開データ由来の
ローカル D1 / R2 シード（73 project / 160 media）で同一データ・同意条件。
撮影スクリプトは全 img を強制 eager ロード + `naturalWidth > 0` 検証をパス
（Before: tools 15/15 ok、After: tools 7/7 ok — compact facet はアイコン主役行で
img を描かないため 7 枚、Home: 74/74 ok）。
