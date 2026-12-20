# Issue #1555 — Design Verification Screenshots

PC(1280px) / SP(390px) の Before / After / Home 並置スクショ。
ラウンド 3 監査 (comment 7885122154) の再取得分。

## Files

- `before-about-*.png` — `main` の /about（改修前）
- `composite-about-pc1280.png` / `composite-about-sp390.png` — Before(main) / After(1555) / Home 並置
- `composite-home-*.png` / `home-*.png` — Home 参照

## Capture conditions（監査要件: 同一条件・実画像）

3 サーバーすべて `MY_WEB_2026_DATA_SOURCE=local` のローカル D1 モード。
ローカル D1 には本番公開データ（rebuildup.dev の公開 index から取得した
74 project + 41 実カバー）をシードし、ローカル R2 (miniflare) に実
オブジェクト (content-type 付き) を格納 — Before / After / Home が
**同一のデータ条件・同意条件**で実サムネイルを描画する。
