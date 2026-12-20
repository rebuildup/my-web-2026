# Issue #1555 — Design Verification Screenshots

PC(1280px) / SP(390px) の Before / After / Home 並置スクショ。
再監査 (comment 7889332028) の再取得分。

## Files

- `before-about-*.png` — `main` の /about（改修前）
- `composite-about-pc1280.png` / `composite-about-sp390.png` — Before(main) / After(1555) / Home 並置
- `composite-about-career-*.png` — 経歴「詳しく見る」展開状態（既存監査条件）
- `home-*.png` — Home 参照

## Capture conditions

3 サーバーとも `MY_WEB_2026_DATA_SOURCE=local` + 本番公開データ
（rebuildup.dev 公開 index 由来: 74 project / カバー + Home 面の
157 メディアオブジェクト）をシードしたローカル D1 / R2 —
同一データ・同意条件。撮影スクリプトは全 img を強制 eager ロード +
`naturalWidth > 0` 検証をパスしてから撮影する（画像欠落は 0 件で
あることを各回出力）。PNG の文字切れ・異常折返しも目視点検済み。
