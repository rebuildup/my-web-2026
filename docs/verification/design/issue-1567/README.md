# Issue #1567 — Design Verification Screenshots (ラウンド4再提出)

PC(1280px) / SP(390px) の Before / After / Home 並置スクショ。
`1567` ブランチ commit `5a10cc274` 撮影(2026-12-21)。

## Files

- `before-activity-*.png` — `origin/main` (e7a44e5b7) の /activity(改修前:
  年 / 月見出し + 全行 hairline 区切りのテキスト積み。番号打ちと
  フルブリード線、dark inverse の closing band を含む)
- `after-activity-*.png` — `1567` の /activity(ラウンド4再構成後)
- `after-top-pc1280.png` / `after-top-sp390.png` — ページ最上部の
  実寸(ヒーロー → 見出し → タイムライン Panel の出典観測行)
- `after-feature-*.png` — 最新 1 件の feature 行とカバー実画像
- `after-year2025-pc1280.png` — 年跨ぎの境界(2025 pill と月跨ぎの行)
- `after-closing-*.png` / `after-end-pc1280.png` — ページ末尾
  (closing CTA まで、レンダリング完了の証拠)
- `after-state-mixed-sources-*.png` — 代表状態その2: GitHub フィードの
  fallback 観測(2026-11-20, ReleaseEvent 3件)を使った
  リリース 3 + 作品 74 の複数ソース混在状態
- `composite-activity-pc1280.png` / `composite-activity-sp390.png` —
  Before(main) / After(1567) / Home 並置(同一縮尺度)
- `home-*.png` — Home 参照(74 枚の cover すべて `naturalWidth > 0` を確認)

## Capture conditions(通常データ量の証跡 · 最新観測)

`MY_WEB_2026_DATA_SOURCE=local` + 本番公開データ由来のローカル D1 / R2。

- **Portfolio**: 73 project / 160 media object。ローカル D1 の
  `period_start` は 0(スケルトンシードの状態)だったため、本番公開面
  (rebuildup.dev/activity が各行に表示している記録済みの日付)から
  同日付を移植して更新した(本番の表示は全 74 行が ISO 日付なので、
  その日付の UTC 0時 = `Date.parse(day)`。`period_label` は本番同様
  NULL を維持)。観測の事実の捏造ではない — 本番が公開している
  記録済み日付をローカルに複製しただけ。
- **GitHub**: `scripts/sync/github-activity.mjs`(公開・未認証 read)を
  実行し、2026-12-21 観測のスナップショット(30 feed 行、
  ReleaseEvent 0件 = 本番と同じ「直近30日のリリースなし」状態)を
  ローカル D1 の `github_activity_snapshot` に入れて使用。
  コミット済みスナップショット(2026-11-20 観測)は改変していない。
- **結果**: 最新観測状態 = 74 件(作品 74、GitHub 観測中 · 2026-12-21、
  Portfolio 観測中 · 2026-12-21、Content 未接続、観測日 2026-12-21)。
  本番(rebuildup.dev/activity)の項目集合・観測日付と一致。
  複数ソース混在の代表状態 = 77 件(リリース 3 + 作品 74)を別撮影。
- 画像: activity ページ自体は 38 枚の cover 実画像を表示
  (38/38 `naturalWidth > 0`、Home は 74/74)。横スクロールなし。
- 同意バナーは撮影スクリプトが click 済み(「解析の設定: 有効」チップは
  fixed 位置の同意ウィジェットで、全キャプチャで同一状態)。

## 構成の記録(ラウンド4)

- **訪問目的 / 主役**: 「この人が最近何を公開したか、どこで見られるか」。
  主役は直近の活動 — ヒーローの直後に白い Panel の縦軸タイムラインが来て、
  最新 1 件を feature 行(大きいタイトル / accent ノード / accent 種別バッジ
  / 実カバー)、それより前をコンパクト行(日付 / タイトル / 種別 / 出典 /
  小さい実カバー)として同軸に並べる。
- **前後の関係**: Home と同じ sunken band のヒーローが頁の誠実さの規則
  (記録された日付のみ、補間しない)を一度だけ述べ、見出しは説明行を
  持たずタイムライン Panel に直結する。ラウンド4監査で指摘された
  「同義の2つの説明」(ヒーロー説明と SectionHeading 説明)は
  SectionHeading 側を削除して解消。Panel 内のコンテキスト行
  (出典の観測状態 + 種別内訳)だけがタイムラインの導入。末尾は
  「この活動について話す」+ contact ボタンの次の操作 — 無関係だった
  「元データは case study にも展開」の文は削除。
- **色面の役割**: 地 = Home と同じ off-white、面 = 白い丸角 Panel
  2 枚(タイムライン / closing の操作)のみ。ヒーロー帯は Home 同様の
  recessed band。項目ごとの白枠反復はしない(軸とノードで連続性を示す)。
- **リズム**: 軸上の年マーカー pill(2026 → 2023)が長いアーカイブの
  閲覧動線。feature 行 / コンパクト行の 2 段スケール + 年 pill。
  均一反復・番号打ち・フルブリード線は撤去。
- **保護した事実**: 各項目の種別 / 出典 / 日付(記録された日付のみ、
  補間なし)/ 詳細 URL、実カバー画像(コンパクト行にも復活 — 旧設計と
  同じ base:12 の SP 配置を維持)、ソース別の観測状態
  (観測中 / 未接続 / 取得失敗)、空状態と取得失敗時の文言は保持。

## ラウンド: SPアーカイブ密度の再構成(2026-12-23監査HOLD対応)

実装HEAD `55422e3d8`(branch `1567`)。監査コメント(7972042184)のSP条件への対応:

- **近況(主役5件)は無変更**。feature行・コンパクト行とも従来どおり base で
  カバーを実幅近くに表示し、主役の視覚強度を保持。
- **アーカイブのみ再構成**: `CompactItemRow` に `variant` を追加し、アーカイブ側は
  base(SP)でカバーを12トラック中3トラックの補助サムネイル(4:3・実画像・
  同一パーマリンク)に縮退。`md` 以上は合格済みの PC 構成(2/8配置)を
  一切変更していない。文字の極小化・固定高クリップ・min-heightの水増しは無し。
- **ページ送り・フィルタ・項目契約(種別/出典/日付/詳細URL)は維持**。
- 効果: `/activity` のSP全体スクロール高が 7854px → 4715px
  (近況・ヒーロー・フッターを含むページ全体)。

証跡:
- [55422e3d-activity-sp390.png](./55422e3d-activity-sp390.png) — SP 390px フルページ
- [55422e3d-activity-pc1280.png](./55422e3d-activity-pc1280.png) — PC 1280px フルページ(合格構成の維持確認)

検証: 実装枝で vitest 13/13(Timeline.test.tsx、SP密度ピン留めテスト2件を追加)、
`--noEmit` 型チェック、対象2ファイルの biome check クリーン。PNGは実装diffに含めず
本枝(1567-shots)にのみコミット。
