# Issue #1566 — Design Verification Screenshots

`/portfolio/$slug`（作品詳細ページ）の PC(1280px) / SP(390px)
Before / After / Home 並置スクショ。ブランチ `1566` コミット
`174c5eaf9` 撮影。

## Files

- `before-my-web-2026-*.png` — `main` の `/portfolio/my-web-2026`
  （改修前。旧フレーム: 01–07 の機械的番号 eyebrow、Links の sunken 帯 /
   Adjacent の raised 帯、テキストのみの隣接リンク、縦割り Split hero）
- `before-tokimeki-*.png` / `before-nulloto-*.png` — 同じく `main` の
  メディアなし作品 / 複数セクション作品の Before
- `after-my-web-2026-*.png` — `1566` の同ページ（代表カバーを主役の
  白い丸角 16/9 カードに、タイトル・概要・fact・リンク chip を
  キャプション群として下部に）
- `after-tokimeki-*.png` / `after-nulloto-*.png` — メディアなし作品
  （白い空フレームを立てず identity スタックのみ）/ 複数セクション作品
- `composite-my-web-2026-pc1280.png` / `composite-my-web-2026-sp390.png` —
  Before(main) / After(1566) / Home 並置
- `composite-tokimeki-pc1280.png` / `composite-nulloto-pc1280.png` —
  異なる作品種別の Before / After 並置
- `home-*.png` — Home 参照（同一 worktree で撮影。74 img すべて
  `naturalWidth > 0`）

## Capture conditions

`MY_WEB_2026_DATA_SOURCE=local` + 本番公開データ（rebuildup.dev 公開
index 由来: 73 project / 160 メディアオブジェクト）をシードしたローカル
D1 / R2。Before / After とも同一データ・同意条件。撮影スクリプトは全
img を強制 eager ロード + `naturalWidth > 0` 検証をパスしてから撮影
（After: my-web-2026 2/2, tokimeki 2/2, nulloto 3/3, Home 74/74 ok）。

## 検証の要点（ラウンド 3 設計ルール対応）

- 機械的番号連打（01 —, 02 — … 07）を撤去 — セクション識別は二言語
  見出し（SectionHeading）自体が担う
- tone sunken / raised の帯を撤去 — セクション分離は余白のみ（Home 準拠）
- 主役（大）= 代表カバーの白い丸角 16/9 カード（`/portfolio` index の
  カード枠の拡大）、補助（小）= 隣接作品カード — 視線ヒエラルキー
- 関連作品は index と同一の `ProjectCard`（サムネイル主役）で描画 —
  index（#1556）のデザイン言語と合成。メディアのない隣接作品は
  no-media フレームのまま（不実なサムネイルを作らない）
- 外部リンクは Home の related-link chip（`ControlLink variant="chip"`）
- 作品固有の Markdown 本文（#1473）・ADR-0019 の権利表示・構造化データ
  は保護（変更なし）
- 390px で水平スクロールなし・クリップなし（全 img `naturalWidth > 0`、
  Before/After とも全画面キャプチャで目視確認済み）
