# Issue #1558 — Design Verification Screenshots

`/contact` の PC(1280px) / SP(390px) Before / After / Home 並置スクショ。
コミット `6b49e1f7d`（branch `1558`）撮影。

## Files

- `before-pc1280.png` / `before-sp390.png` — `origin/main` (e7a44e5b7) の /contact
- `after-pc1280.png` / `after-sp390.png` — `1558` の /contact
- `composite-pc1280.png` / `composite-sp390.png` — Before / After / Home 並置
- `home-pc1280.png` / `home-sp390.png` — Home 視覚参照（同一 worktree で撮影）

## Capture conditions

- ローカル D1 / R2（本番公開データ由来のシード: project 73 / media 160、
  `wrangler d1 execute --local` で件数照合済み）+
  `MY_WEB_2026_DATA_SOURCE=local` の vite dev サーバー（port 4158）。
- 撮影スクリプトは同意バナー click 後・全 img eager + `naturalWidth > 0`
  検証をパス（/contact は画像を持たないため 0/0 ok、Home は 74/74 ok）。
- チャンネルデータは `src/contact/channels.json` の display-validity gate
  通過後の実データ（active 1 件: GitHub my-web-2026、最終確認 48 日前で
  要再検証注記つき）— 監査 due 通知 + 行注記の両状態が実データで見える。

## 視認済みチェック（提出前の目視）

- 異常折返しなし（PC: URL 1 行、SP: `<wbr>` 区切りで折返し、
  `overflow-wrap: break-word` フォールバック維持）
- Before にあったラベル列とリンク列の左右反転（in-flow な sr-only
  アンカーがグリッドの第 1 セルを占有していた欠陥）を解消 —
  アンカーをグリッド外に移動
- 白い丸角 Panel（主役大）+ hero 右列の「連絡の前に」Panel（補助小）+
  subtle トーンの監査通知 — 均一反復・機械的番号・フルブリード線なし
- クリップなし・横スクロールなし・空白カバーなし
