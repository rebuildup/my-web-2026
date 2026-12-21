# Issue #1558 — ラウンド4再提出用 Design Verification Screenshots

`/contact` の PC(1280px) / SP(390px) Before / After / Home 並置スクショ。
コミット `4474fbe2c`（branch `1558`）撮影。

ラウンド3監査（#1600 の直近コメント）の確認画像（`../` 直下の PNG）は
監査対象として保持し、上書きしていません。ラウンド4の証跡はこの
`round4/` に置きます。

## Files（ラウンド4）

- `before-pc1280.png` / `before-sp390.png` — `origin/main` (e7a44e5b7) の /contact
- `after-pc1280.png` / `after-sp390.png` — `1558` の /contact（`4474fbe2c`）
- `after-pc1280-top.png` / `after-pc1280-end.png` — After ページ上部・末尾の等倍
- `after-sp390-top.png` / `after-sp390-end.png` — 同 SP
- `composite-pc1280.png` / `composite-sp390.png` — Before / After / Home 並置
  （同一ビューポート幅の 3 枚を同幅で縦置き — 構成上同スケール）
- `home-pc1280.png` / `home-sp390.png` — Home 視覚参照（同一 worktree・同一
  データで撮影）

## Capture conditions

- ローカル D1 / R2（`.tmp/d1state`: 本番公開データ由来のシード —
  `wrangler d1 execute --local` で project 73 / media 160 / emoji catalog 16
  を照合済み）+ `MY_WEB_2026_DATA_SOURCE=local` の vite dev サーバー（port 4158）。
- 同意状態は全キャプチャで同一固定（`analytics-consent-deny` click 後の
  非表示パネル + 右下固定のトグル pill）。固定位置 pill は full-page 撮影の
  初回ビューポート位置に一度だけ現れる既知の撮影アーティファクトで、
  全 12 枚で同一条件・同一位置です（mid-page を壊しません）。
- 撮影スクリプトは lazy img を eager 化した後、全 img `naturalWidth > 0`
  検証をパス（/contact は画像を持たないため 1/1 ok、Home は 75/75 ok）。
- チャンネルデータは `src/contact/channels.json` の display-validity gate
  通過後の実データ（active 1 件: GitHub my-web-2026、最終確認 48 日前で
  要再検証）— 監査 due 通知 + 行注記の両状態が実データで見える。
- 空状態は `src/contact/page.test.tsx` が pin（`data-empty-reason` で
  「存在しない」と「確認不能」を区別、内部識別子の露出なし）。

## 目視チェック（提出前）

- 主役の連絡手段: After はヒーロー直後の第 1 コンテンツが白い丸角カードで、
  channel の表示名自体がアクションリンク。SP でも説明文より先にカードが現れる。
- 異常折返しなし（PC: URL は mono メタ 1 行、SP: `<wbr>` 区切りで折返し、
  `overflow-wrap: break-word` フォールバック維持）
- クリップなし・横スクロールなし・空白カバーなし
- 孤立した白い帯・同格の色箱なし（白カード 1 面 = 主役、監査通知と
  ほかの入り口は地に載る quiet な行）
