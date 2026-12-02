# Proposal J — SCREENING ROOM（試写室）

正本: `docs/visual/proposals-v2-blueprint-2026.md`（goal branch）。G/H/I の scoped skin は引き継がない。既存ページ構造を前提にせず、route composition を新規実装する。

## コンセプト

映像・インタラクティブ作品を「上映」する映画館/試写室。閲覧行為を上映進行として設計する。暗い劇場空間（シアターの闇）と映写光（暖色の投影光）の二層構造。装飾ではなく「場」と「時間」で構成する。

## 視覚言語

- **空間**: 画面全体が劇場。背景は深い暗色（ほぼ黒に近い紺/墨）。コンテンツは「スクリーン」に映るような明るい面として浮かぶ。Light/Dark 両対応: light では「昼間の試写室」（明るい壁・木の肘掛け）に反転。
- **色**: accent = 映写灯の暖色（琥珀系）。文字は高コントラスト。作品メディアの色を殺さない。
- **タイポ**: 見出しは力強いサンセリフ＋等幅の「上映時間/タイムコード」併記。タイムコード（00:00:00:00 風）は生成グラフィックとして各セクションに。
- **モーション**: scroll = 上映進行。セクション境界で「場面転換」（短い暗転/光のスイープ）。`prefers-reduced-motion` では即時切替。要素の parallax は控えめ（酔い防止）。

## 主要画面の構造（既存 DOM を再利用しない）

### Home `/`
- **Hero**: 劇場の「現在上映中」ボード。左に巨大な作品タイトル（選んだ作品のリード）、右にフィルム・パーフォレーション風の縦ストリップ（実際の portfolio cover をマスク/トリミングして連続配置）。下部に「次回上映」ティーザー。Melty = 映写技師として光源側に配置、ポーズで上映状態を示す。
- **Selected Works**: 上映スケジュール表ではなく「レパートリー」— cover を 35mm フィルムコマ風の縦長カードで横スクロール/グリッド。各カードにタイムコード風の番号。
- **Now/Status**: 「劇場の状態」として再構成 — 稼働状況を「本日の上映可否」ボード風に。
- **Contact**: 「出口/出口案内」— 映画館の出口サイン風のタイポグラフィ。

### Portfolio `/portfolio`
- index = 上映館のプログラム/ポスター壁。作品はポスターとして扱い、ホバー/フォーカスで「予告編」的な拡大。
- detail `/portfolio/$slug` = 上映作品の「劇場パンフレット」— cover をメインスクリーンとして大きく、メタデータは字幕/パンフレット欄、関連作品は「同時上映」。

### Tools `/tools`
- index = 「上映前の予告編集」的に tool preview をフィルムコマで。
- detail = 「上映作品」同様、プレビューをスクリーンとして大きく表示。

### About/Now/Stack/Activity/Keyboard/Links/Contact/Design-system
- 各 route も劇場の別エリア（ロビー/資料室/楽屋等）として統一世界観で再構成。コンテンツ・機能・リンク契約は維持。

## 素材加工（必須）

- `public/pets/melty/*.webp` を hero/各所に配置し、CSS/JS でポーズ切替（idle/look-*/waving/running）。
- portfolio cover・tool preview を「フィルムコマ」化: 既存画像に生成 SVG のパーフォレーション・スプロケット穴・タイムコードを合成した装飾レイヤを実装（画像自体は加工済み webp として `img/v2/j/` にも書き出す）。
- フィルム・スプロケット・光条・グレイン（SVG ノイズ）等の生成グラフィックを CSS/SVG で実装。
- 実映像があれば ffmpeg で代表フレーム抽出（`img/v2/j/frames/`）。

## 技術方針

- Panda CSS (`css()`) + `styled-system`。route composition は `src/routes/` と `src/home/`・`src/portfolio/` 等の owner 境界を守る。新規 scene component は owner ルールに従い適切な場所へ（表示専用なら `src/routes/<area>/` 配下も可）。
- 全リンク・ナビ・フォーム・reactions 等の機能契約を維持。a11y: skip link、focus-visible、aria、reduced-motion、light/dark。
- 既存テストが構造を前提にしている場合、契約（文言・リンク先・役割）を保つ範囲で DOM を再構成し、テストは契約レベルで更新。

## 検証

`pnpm build`（typecheck 含む）+ 可能なら `pnpm dev` で目視用キャプチャを `.tmp/` に出力。commit は英語メッセージ、push はしない。
