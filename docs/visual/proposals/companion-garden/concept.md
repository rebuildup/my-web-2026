# Proposal I — Companion Garden / どうぶつえん

## コンセプト
この案はサイトを「キャラクターと一緒に歩く庭」として設計する。訪問者は作品を seed packet / polaroid / terrarium として受け取り、Melty が案内役として空間をつなぐ。ソフトウェア開発・映像制作・グラフィックデザインは、同じ庭で育つ異なる種類の「育ちもの」として関係づけられる。

## 世界観・空間
- 空間は昼の庭と field notes。Hero は空・太陽・草のにじみと、実作を収めた seed packet の二層。
- Portfolio は garden bed / pressed specimen。作品は角丸の pot や写真立てとして展示し、詳細は「育てた記録」として開く。
- Nav は小道の標識に近い丸みのあるリンク。現在地は coral の小さな実/花で示す。

## 素材とキャラクター
- 実素材: `/github-profile/works/*.webp`、`/tool-previews/*.webp`、`/pets/melty/*.webp`、self-hosted fonts。
- SiteMark は庭の門柱・標識として identity を担う。Melty はこの案の主役級の案内役で、Home/About を中心に「作品を前にしたコンパニオン」として振る舞う。重複表示や操作妨害は避ける。
- 作品画像は土の落ち影と柔らかい角丸で「庭に置かれた実物」として見せ、彩度を少しだけ持ち上げる。tool preview は pressed flower / specimen tag として扱う。

## 色・組版・グリッド
- Light は晴れた庭、Dark は夜の温室。基調は sky / grass / leaf の自然色で、coral を action、sun を warmth、skyblue を distant sky に使う。
- 見出しは Zen Kaku Gothic New、eyebrow/meta は JetBrains Mono。罫線は dashed path と soft rule、角は大きめの radius で「手作りの標識」を作る。
- 12 列グリッドは維持するが、hero の rail/index/aside を dashed container にし、番号を丸い seed marker に変える。

## 操作と時間
- スクロールは小道を歩く行為として扱い、空の blob・seed packet・漂う dot がゆるやかに連動する。逆スクロール・途中停止でも庭の静止構図が成立する。
- ホバー/フォーカスは花を摘む/札を読む操作に相当し、card が浮き coral の focus ring が出る。reduced-motion では drift を止め、同じ情報を静止した field note で提供する。
- 文字量は削らず、視覚的な主役は画像・色面・キャラクター・余白の関係が担う。

## ページ別の適用
- Home: hero は meadow + seed packet evidence、Selected works は garden bed、Current/Status は庭の観察日誌。
- Portfolio: index は garden bed、detail は specimen sheet（媒体・担当・課題・成果・ソース）。
- About/Now/Stack/Activity/Tools/Keyboard/Dotfiles/Contact/Links/Commission/Design System: 各面を「人物紹介」「今日の庭」「道具箱」「受付の案内板」に読み替え、共通の meadow / packet / field-note grammar を使う。
