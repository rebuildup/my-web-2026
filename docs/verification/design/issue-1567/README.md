# Issue #1567 — Design Verification Screenshots

PC(1280px) / SP(390px) の Before / After / Home 並置スクショ。
`1567` ブランチ commit `05e8c23a9` 撮影。

## Files

- `before-activity-*.png` — `main` の /activity(改修前: 年 / 月見出し + 全行 hairline
  区切りのテキスト積み。「01 — Chronology」の番号打ちとフルブリード線を含む)
- `after-activity-*.png` — `1567` の /activity(再構成後)
- `composite-activity-pc1280.png` / `composite-activity-sp390.png` —
  Before(main) / After(1567) / Home 並置
- `home-*.png` — Home 参照(同一 worktree で撮影、74 枚の cover すべて
  `naturalWidth > 0` を確認)

## Capture conditions

`MY_WEB_2026_DATA_SOURCE=local` + 本番公開データ由来のローカル D1 / R2
(73 project / 160 media object)。撮影スクリプトは全 img を強制 eager
ロード + `naturalWidth > 0` 検証をパスしてから撮影。ローカルデータでは
タイムライン項目に cover 画像が付かないため(作品 1 件の cover が未解決)、
activity ページ自体は画像 0 枚(`images 0/0 ok`) — 画像欠落ではなく
データの正直な状態。同意バナーは撮影スクリプトが click 済み
(「解析の設定: 有効」チップは fixed 位置の同意ウィジェットで、Home の
スクショにも同じ位置に現れる。ページ構成の一部ではない)。

## 構成の記録(ラウンド 4 · 全体評価)

- **訪問目的 / 主役**: 「この人が最近何を公開したか、どこで見られるか」。
  主役は直近の活動 — 白い Panel 内の縦軸タイムラインで、最新 1 件を
  feature 行(大きいタイトル / accent ノード / accent 種別バッジ)、
  それより前をコンパクト行として同軸に並べる。
- **前後の関係**: Home と同じ sunken band のヒーロー(誠実さの規則 —
  記録された日付のみ、補間しない — をここで一度だけ述べる) →
  見出し → タイムライン Panel(出典の観測状態 + 種別内訳を Panel の
  コンテキスト行として軸の上に置く) → closing の白 Panel
  (「この活動について話す」+ contact ボタン = 次の操作)。
- **色面の役割**: 地 = Home と同じ off-white、面 = 白い丸角 Panel
  2 枚(タイムライン / closing の操作)のみ。ヒーロー帯は Home 同様の
  recessed band。項目ごとの白枠反復はしない(軸とノードで連続性を示す)。
- **リズム**: 軸上の年マーカー pill が長いアーカイブの閲覧動線。
  feature 行 / コンパクト行の 2 段スケール + 年 pill で、
  均一反復・番号打ち(「01 —」)・フルブリード線は撤去。
- **保護した事実**: 各項目の種別 / 出典 / 日付(periodLabel がある場合は
  そのまま表示、日付の補間なし)/ 詳細 URL、ソース別の観測状態
  (観測中 / 未接続 / 取得失敗)、空状態と取得失敗時の文言は
  そのまま保持。
