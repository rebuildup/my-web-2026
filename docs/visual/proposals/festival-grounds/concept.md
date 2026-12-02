# Proposal F — Festival Grounds / 祭り場

## コンセプト
この案はサイトを「祭り場」として設計する。訪問者は作品を見る前に、屋台・ステージ・案内所という公共空間の構造で情報を受け取る。ソフトウェア開発、映像制作、グラフィックデザインは同じ祭りの中の出し物として並ぶ。

## 世界観・空間
- 空間は festival ground と booth/stage。Hero はポスター看板、作品は屋台・展示ブースとして並べる。
- Portfolio は出店マップとプログラムの合成。媒体ごとに booth type を変え、詳細は一つの出店ページとして連続する。
- Nav は案内所の看板。現在地は旗・色で示し、Breadcrumb は祭りの道順として扱う。

## 素材とキャラクター
- 実素材: `/github-profile/works/*.webp` の作品カバー、`/tool-previews/*.webp`、`/pets/melty/*.webp`、`/github-profile/skills/*.svg`、self-hosted Noto Sans JP / Zen Kaku Gothic New / JetBrains Mono。
- SiteMark は祭りの幟・ロゴ、Melty は案内役・屋台の案内係として使う。常時主役にはせず、作品の切替や祭りの進行で反応させる。
- 色は昼の祭りの紙・木・提灯の暖色を基調に、category 色は出店・作品の種類を示す。Dark は夜祭、Light は昼祭として別設計する。

## 操作と時間
- スクロールは会場を歩く進行、ホバー/フォーカスは屋台を覗く、タッチは出店間の移動として扱う。作品詳細では前後作品への「次の屋台 / 前の屋台」を提供する。
- reduced-motion では静止した提灯と案内板で同じ情報を伝える。アニメーションは提灯の揺れ / flag wave / booth reveal のみで、文字量は削らない。

## ページ別の適用
- Home: hero は祭りの看板、Selected works は出店一覧、Current/Status は運営記録、Contact は案内所。
- Portfolio: index は出店マップ＋プログラム、detail は出店詳細（店主、出し物、価格ではなく課題・成果・ソース）。
- About/Now/Stack/Activity/Tools/Keyboard/Dotfiles/Contact/Links/Commission/Design System: それぞれの情報を「屋台」「ステージ」「案内所」「運営記録」として再編し、共通の flag / booth / lantern grammar を使う。
