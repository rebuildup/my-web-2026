# Proposal L — WORKSHOP FLOOR（作業場の床）

正本: `docs/visual/proposals-v2-blueprint-2026.md`（goal branch）。G/H/I の scoped skin は引き継がない。既存ページ構造を前提にせず、route composition を新規実装する。

## コンセプト

制作者の「机の上/作業台」に作品・工具・メモが物理的に広がるワークショップ。閲覧=手に取って見る行為。平面スクロールではなく、傾斜した床面（isometric/tilted plane）をカメラが滑走する空間体験。

## 視覚言語

- **空間**: hero は作業台の俯瞰（tilted plane）。床は木目/カットマット/方眼の生成テクスチャ。要素は「置かれた物」として影・テープ・ピンで固定感を出す。Light/Dark: light=昼の作業場、dark=夜の作業場（デスクライトの暖色プール）。
- **色**: 木・紙・金属の実素材色 + 工具の識別色（ドライバー赤/ペンチ青等）。accent=デスクライトの暖色。
- **タイポ**: 物の「ラベル」（テープに書かれた名前、タグ、付箋）としてタイポを物理化。見出しは太い sans、ラベルは mono/手書き。
- **モーション**: scroll = カメラが床を滑走。要素が手前に「持ち上がる」parallax（translateZ/scale）。ホバー/フォーカス = 「手に取る」（持ち上げ+傾き+影が深くなる）。`prefers-reduced-motion` では持ち上げのみ（移動なし）。

## 主要画面の構造（既存 DOM を再利用しない）

### Home `/`
- **Hero**: 「今日の仕事台」ジオラマ — 作業台上にリード作品・tool preview・メモ・Melty（常駐者）が物理配置。スクロールで台の奥→手前へ視点移動。
- **Works**: 「棚/壁に掛けた作品」— cover を額縁/クリップボード/テープ留めで展示。棚の段違い配置。
- **Now/Status**: 「工具箱/計測器」として再構成 — 稼働状況を作業計測のメーター/ランプで。
- **Contact**: 「来客カウンター/受付」— カウンター越しの対面感。

### Portfolio `/portfolio`
- index = 作業場の「作品棚+壁」— ジャンル別の棚/コルクボードにピン留め。
- detail = 「作品を手に取る」— cover を大きな作業台の中央に、周囲にメモ/工程/使用工具。

### Tools `/tools`
- index = 「工具箱の中身」— tool preview を工具のように分類配置。
- detail = 「この工具を使う」— プレビューを作業台に固定して大きく。

### About/Now/Stack/Activity/Keyboard/Links/Contact/Design-system
- 各 route を作業場の別エリア（棚/工具箱/掲示板/来客カウンター/資料棚）として統一空間で再構成。機能・リンク契約は維持。

## 素材加工（必須）

- `public/pets/melty/*.webp` を常駐者として配置。ポーズで「作業中/見回り/休憩」を表現。棚から出てくる演出。
- cover/tool preview を「紙片/写真/工具」として切り抜き、影・テープ・ピン留めの合成 SVG/CSS を `img/v2/l/` に書き出す。
- 作業台テクスチャ（木目/カットマット/方眼）・棚・工具影・テープ/ピン/クリップ等の生成グラフィック（SVG/CSS）。
- 実映像があれば ffmpeg でフレーム抽出（`img/v2/l/frames/`）。

## 技術方針

- Panda CSS + `styled-system`。owner 境界遵守。新規 scene component は適切な owner/`src/routes/` 配下へ。
- 機能契約・a11y・reduced-motion・light/dark を維持。parallax は `prefers-reduced-motion` と mobile で無効化。

## 検証

`pnpm build` + `.tmp/` へキャプチャ。英語コミット、push しない。
