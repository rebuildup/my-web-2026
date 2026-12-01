# Proposal D — Screening Room / 上映プログラム

## コンセプト
この案はサイトを「上映プログラム」として設計する。訪問者は作品を見る前に、時間・画面・上映順という映画館の構造で情報を受け取る。ソフトウェア開発、映像制作、グラフィックデザインが同じ作品群の中で役割を持つ。

## 世界観・空間
- 空間は上映スクリーンと映写室の二層。Hero は16:9のスクリーン、作品は「reel / cut」として時間コード付きで展示する。
- Portfolio は番組表とフィルム棚の合成。媒体ごとにアスペクト比と時間長を変え、詳細は「一本の上映」として連続再生される。
- Nav はチャンネル切替に近い短い呼称と、現在地を示す timecode を持つ。Breadcrumb は場面転換の chapter marker として扱う。

## 素材とキャラクター
- 実素材: `/github-profile/works/*.webp` の作品カバー、`/tool-previews/*.webp`、`/pets/melty/*.webp`、`/github-profile/skills/*.svg`、self-hosted Noto Sans JP / Zen Kaku Gothic New / JetBrains Mono。
- SiteMark は上映所のロゴとして identity を担い、Melty は映写室の案内役・場面転換の合図として使う。常時主役にはせず、作品の切替やスクロール進行で反応させる。
- 色は上映室の暗がりとフィルムの暖色を基調に、category 色は「分類」ではなく素材の provenance / media type を示す。Dark は常設上映、Light は昼間の試写室として別設計する。

## 操作と時間
- スクロールはシーン進行、ホバー/フォーカスはフレーム選択、タッチは上映順の移動として扱う。作品詳細では前後作品への「next reel / previous reel」を chapter marker として提供する。
- reduced-motion では時間コードと静止フレームで同じ情報を伝える。アニメーションは gate weave / fade / timecode のみで、文字量は削らない。

## ページ別の適用
- Home: hero は16:9上映スクリーン、Selected works は番組表、Current/Status は放映後の記録、Contact は出口案内。
- Portfolio: index は番組表＋フィルム棚、detail は上映詳細（メタデータ、担当、課題、成果、ソース）。
- About/Now/Stack/Activity/Tools/Keyboard/Dotfiles/Contact/Links/Commission/Design System: それぞれの情報を「場面」「チャプター」「セットリスト」「ブース」として再編し、共通の timecode / frame / chapter grammar を使う。
