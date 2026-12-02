# Proposal E — Control Surface / 計測盤

## コンセプト
この案はサイトを「計測盤」として設計する。訪問者は作品を見る前に、状態・経路・根拠という信号を読む。ソフトウェア開発、映像制作、グラフィックデザインは同じ作品群の異なるチャンネルとして扱う。

## 世界観・空間
- 空間は console / telemetry panel。Hero は status readout として組み、作品は instrument cluster のように数値・状態・根拠を持つ。
- Portfolio は telemetry archive。媒体ごとに channel / band / signal として分類し、詳細は log entry として連続する。
- Nav は channel selector。現在地は active channel として二重に示し、Breadcrumb は telemetry path として扱う。

## 素材とキャラクター
- 実素材: `/github-profile/works/*.webp`、`/tool-previews/*.webp`、`/pets/melty/*.webp`、`/github-profile/skills/*.svg`、self-hosted Noto Sans JP / Zen Kaku Gothic New / JetBrains Mono。
- SiteMark は console の identity plate、Melty は telemetry mascot として状態変化の合図に使う。常時主役にはせず、hover / focus / route change で反応させる。
- 色は計測盤の cool neutral と signal cyan を基調に、category 色は channel / provenance を示す。Dark は夜間 ops、Light は昼間の計測室として別設計する。

## 操作と時間
- スクロールは signal scan、ホバー/フォーカスは channel lock、タッチは selector move として扱う。作品詳細では前後作品への telemetry log を提供する。
- reduced-motion では scanline と static readout で同じ情報を伝える。アニメーションは status pulse / scan / lock のみで、文字量は削らない。

## ページ別の適用
- Home: hero は status readout、Selected works は channel cluster、Current/Status は telemetry dashboard、Contact は signal request。
- Portfolio: index は telemetry archive、detail は log entry（metric、channel、課題、成果、source）。
- About/Now/Stack/Activity/Tools/Keyboard/Dotfiles/Contact/Links/Commission/Design System: それぞれの情報を「channel」「band」「signal」「log」として再編し、共通の readout / scanline / lock grammar を使う。
