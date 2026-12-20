# Issue #1555 — Design Verification Screenshots

PC(1280px) / SP(390px) の Before / After / Home 並置スクショ。
ラウンド 3（図式・レイアウト構成思考）反映後の再取得分。

## Files

- `before-about-pc1280.png` / `before-about-sp390.png` — `main` の /about（改修前）
- `composite-about-pc1280.png` / `composite-about-sp390.png` — Before(main) / After(1555) / Home 並置
- `composite-home-pc1280.png` / `composite-home-sp390.png` — Home 単体参照
- `home-pc1280.png` / `home-sp390.png` — Home 参照の素スクショ

## Capture conditions

モック D1（`MY_WEB_2026_DATA_SOURCE=mock`）+ ローカル dev server。
コンカレントにキャプチャしたため、カバー画像の URL がローカル R2 に無い
プロジェクトは placeholder frame（実装の仕様どおり、URL 無しメディアは
「no media」フレームを描く）で表示される。
