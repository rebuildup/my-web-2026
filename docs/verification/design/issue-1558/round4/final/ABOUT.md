# Issue #1558 — 最終統合キャプチャ（re監査残件対応後）

PR #1600 の監査残件対応後（origin/1475v2 マージ + メタデータ整理のコミット）
**最終 SHA** での統合実スクショ。`../`（ラウンド4初回提出）と `../..`（ラウンド3）
の画像は監査対象として保持・上書きしていません。

- 撮影対象コミット（branch `1558`）: 「refactor(contact): minimize
  visitor-facing technical metadata (Issue #1558)」— 正規 pre-commit hook
  通過（bypass なし）でコミット。

## 変更点（残件対応）

- 構成は据え置き（監査「本文構成は暫定可・大幅再設計不要」に従う）。
- 裸 URL の除去: ページ面上の生 URL 表記を撤去（宛先は labeled
  action link の href に保持 — 単体テストも href アサーションに更新）。
- 技術メタデータの最小化: freshness 注記を短い JA 先頭 + 1 token の EN に
  圧縮、ユーザー向け語彙の "channel" を「連絡手段 / 経路」に統一。
- 連絡先の事実（fail-closed gate・用途・freshness 契約・安全な
  rel/target・空状態 2 種）はすべて維持。
- origin/1475v2 (8e2c0349f) をマージ — guard 適合の基盤 + #1594 の
  scaffold 移動（blocks/scaffold/）に追従。#1593 の共有通知面は無変更。

## Capture conditions

- ローカル D1 / R2（本番公開データ由来シード）+ `MY_WEB_2026_DATA_SOURCE=local`
  vite dev サーバー（port 4158）。
- 実ビューポート: PC 1280×900 / SP 390×844。
- 全キャプチャで `document.documentElement.scrollWidth <= clientWidth`
  を assert（PC 1280/1280、SP 390/390 — 横スクロールなし）。
- lazy img を eager 化の上、全 img `naturalWidth > 0` を検証してから撮影
  （/contact 1/1、Home 69/69 — マージ後の Home は画像数が変わっています）。
- 同意状態は全キャプチャ同一固定（`analytics-consent-deny` click 後 —
  パネル非表示を assert）。PC/SP フォント読込完了待ち（`fonts.ready`）。

## Files

- `after-pc1280.png` / `after-sp390.png` — 最終 SHA の /contact フルページ
- `after-*-top.png` / `after-*-end.png` — ページ上部・末尾の等倍
- `composite-pc1280.png` / `composite-sp390.png` — Before (origin/main
  e7a44e5b7・不変のため再撮影せず初回ラウンド4のものを流用) / After / Home
  を同幅縦置き（同スケール）
- `home-*.png` — 描画完了 Home 参照（最終 SHA・同一データ）
