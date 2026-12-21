# Issue #1560 — /tools デザイン検証スクリーンショット（ラウンド4 再提出）

撮影条件（全ショット共通）:
- ブランチ `1560` HEAD `dc7abf1a3` のビルド前 dev サーバー
  （`MY_WEB_2026_DATA_SOURCE=local`、ローカル D1/R2 は本番公開データ由来の
  シード 73 project / 160 media）。
- Playwright chromium、PC = 1280px / SP = 390px。同意バナーは全ショットで
  「同意する」をクリックして固定（バナー付きショットなし）。画像は全 img を
  強制 eager ロードし `naturalWidth > 0` を検証してから撮影
  （15/15 ok、Home 74/74 ok）。水平スクロールなし
  （scrollWidth = clientWidth）。
- ページ高さの実測: After PC 2,609px / SP 4,663px
  （旧ラウンド3比: Before PC 4,290px / SP 7,548px）。

## Files

- `before-tools-pc1280.png` / `before-tools-sp390.png` — `origin/main`
  (`e7a44e5b7`) の /tools。hero 脇の counts ボックス + 均一 2 カラムカード + 「01 —
  Available / 02 — Planned」の機械的番号構成。
- `after-tools-pc1280.png` / `after-tools-sp390.png` — ラウンド4 再提出の /tools。
  主役 = 各行の実画面サムネイル（固定 120×68 マーク）、補助 = 名前 + 細分タグ +
  一行の目的文。facet は 4 つの目的（つくる / 書く・学ぶ / 日常の作業 / 遊ぶ）
  ごとに全幅の白面 Panel、facet の縁は揃い、孤立カード・大型サムネイル反復なし。
- `composite-tools-pc1280.png` / `composite-tools-sp390.png` —
  Before(origin/main) / After(1560) / Home(/) を同一縮尺で並置。
- `home-pc1280.png` / `home-sp390.png` — Home 参照（視覚正本）。
- `state-row-hover-pc1280.png` — 代表的な操作状態: 行ホバー
  （タイトルの下線 + 行全体がリンク、矢印は行末に静置）。

## 構成記録（ラウンド4）

- **訪問目的**: 「目的のツールへ即座に到達すること」。冒頭に目的 facet
  （つくる / 書く・学ぶ / 日常の作業 / 遊ぶ）への chip ジャンプを置き、
  一クリックで facet に到達する。
- **主役/補助**: 主役は各行の実画面（`/tool-previews/*.webp` の実撮影、
  全 15 本分コミット済み）、補助は名前 + 細分タグ + 一行の目的文。行は
  全 facet で同一の行面（ボタン種別の切替えなし、白面 Panel は facet の
  情報境界としてのみ使用）。
- **リズム**: Home のビート（`paddingBlock` の半ビート × PageSection）+
  3 階層の余白（セクション間 / 見出し→行 / 行内）。全画面線なし。
- **機能・状態・全件到達の保護**: 各行は `/tools/<slug>` への whole-row
  リンクのまま。`host_disabled` は準備中セクション（非リンク行 + 準備中
  バッジ）で保護。ローカルシードは 準備中 0 本のため当該セクションは
  非表示（manifest 15 本すべて公開済み）。
