# Proposal H — Signal Deck / 番組デッキ

## コンセプト
この案はサイトを「放送・計測のデッキ」として設計する。訪問者は作品を番組、ページを segment、作品詳細を一本の program として受け取る。ソフトウェア開発・映像制作・グラフィックデザインは、同じ master control から送出される異なる channel の仕事として整理される。

## 世界観・空間
- 空間は control room。Hero は master monitor と program guide の二層で、左に copy/readout、右に monitor/rail を置く。
- Portfolio は番組表とチャンネルリスト。媒体ごとに channel / timecode 的なリズムを持たせ、詳細は「放送済み program の記録」として開く。
- Nav は ON AIR 表示と timecode を持つ常駐デッキ。現在地は signal green の下線で示す。

## 素材とキャラクター
- 実素材: `/github-profile/works/*.webp`、`/tool-previews/*.webp`、`/pets/melty/*.webp`、self-hosted fonts。
- SiteMark は放送局の ID として機能し、Melty は番組アシスタント／場面転換の合図として使う。常時主役にはせず、作品や操作の切替で反応する位置に置く。
- 作品画像は monitor feed として saturate/contrast を強め、bezel・corner tick・scanline で「画面に映った実素材」として見せる。

## 色・組版・グリッド
- Dark は常設の control room、Light は昼間の試験放送室。基調は cool neutral の console 色で、signal green を live/accent、amber を caution/meta、alert を強い状態に使う。
- 見出しは Zen Kaku Gothic New、eyebrow/label/meta は JetBrains Mono。罫線は hairline と signal rule、角は基本的に 0 で機器の hard edge を保つ。
- 12 列グリッドは維持するが、hero copy に signal 左罫、media/plate に corner tick を与え、「固定された計測グリッド」の中で構図を作る。

## 操作と時間
- スクロールは番組の進行として扱い、copy/readout と monitor/plate が逆方向にわずかにずれる。画面下の progress bar が全体の放送時間を示す。
- ホバー/フォーカスは channel select に相当し、monitor bezel と signal focus が反応する。scanline は hero の ambient motion で、reduced-motion では停止する。
- 途中停止・逆スクロール・再訪でも program guide の静止構図が成立し、情報と操作は同じ。

## ページ別の適用
- Home: hero は master control、Selected works は program guide、Current/Status は放送ログ。
- Portfolio: index は channel guide、detail は program record（媒体・担当・課題・成果・ソース）。
- About/Now/Stack/Activity/Tools/Keyboard/Dotfiles/Contact/Links/Commission/Design System: 各面を「放送資料」「set list」「機材表」「受付デスク」に読み替え、共通の monitor / channel / timecode grammar を使う。
