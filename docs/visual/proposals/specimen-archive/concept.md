# Proposal G — Specimen Archive / 標本アーカイブ

## コンセプト
この案はサイトを「作業標本の収蔵庫」として設計する。訪問者は作品をバナーやカードの束としてではなく、採集番号・ラベル・標本プレート・目録罫線を持つ一つの記録として読む。ソフトウェア開発・映像制作・グラフィックデザインは、同じ棚に収められた別種の標本として関係づけられる。

## 世界観・空間
- 空間は紙の収蔵室。Hero は accession label（採集票）と標本プレートの二層で、左に来歴・右に実作の evidence を置く。
- Portfolio は catalog drawer / specimen tray。作品は「番号つきの箱」として分類され、詳細は一つの標本シートとして開く。
- Nav は収蔵室の棚札に近い小さな mono ラベル。現在地は朱の accession mark で示す。

## 素材とキャラクター
- 実素材: `/github-profile/works/*.webp` の作品カバー、`/tool-previews/*.webp`、`/pets/melty/*.webp`、self-hosted Noto Sans JP / Zen Kaku Gothic New / JetBrains Mono。
- SiteMark は収蔵印・蔵書票として identity を担う。Melty は収蔵室の案内役であり、常時主役にはせず Home/About の端で「標本を前にした作業者」として振る舞う。
- 作品画像には sepia/低彩度の archive grade をかけ、朱・藍・黄土の catalog 色と紙面の罫線で「観察用の複製」として統一する。

## 色・組版・グリッド
- Light は閲覧室の紙、Dark は夜間の収蔵庫。地色は warm paper / warm ink で、accent は vermilion（朱）、補助に indigo / ochre。
- 見出しは Zen Kaku Gothic New を基調に、eyebrow / accession label / meta は JetBrains Mono。罫線は 1px hairline と 3px の catalog rule を使い分ける。
- 12 列グリッドは維持するが、hero の右 rail・index・aside に border と番号を与え、「目録の縦列」として再解釈する。

## 操作と時間
- スクロールは棚を辿る行為として扱い、標本プレートと目録番号がわずかに持ち上がる。逆スクロール・途中停止でも静止構図が成立する。
- ホバー/フォーカスは標本の取り出しに相当し、plate が浮き、朱の focus ring が出る。reduced-motion では全ての移動を止め、同じ情報を静止した収蔵票で提供する。
- Light/Dark は「昼の閲覧室 / 夜の収蔵庫」として別の温度を持つが、情報構造と操作は同一。

## ページ別の適用
- Home: hero は accession label + 標本 evidence、Selected works は catalog rows、Current/Status は収蔵庫の貸出台帳。
- Portfolio: index は catalog drawer、detail は標本シート（媒体・担当・課題・成果・ソース）。
- About/Now/Stack/Activity/Tools/Keyboard/Dotfiles/Contact/Links/Commission/Design System: 各面を「来歴」「観察記録」「棚」「閲覧カード」「受付」に読み替え、共通の accession / plate / ledger grammar を使う。
