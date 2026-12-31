# #1813 公開面の比較

対象は v0.26.6 (`9af32c8f8`)、本番 v0.26.10 (`87e3300b0`)、PR #1814 (`3db61149e`)。凍結成果物の公開判定とは別の、チケット単位の比較である。

|幅|旧版の再現|本番|修正版|
|---|---|---|---|
|390|[旧](old/390-home.webp)|[本番](prod/390-home.webp)|[修正](verified/390-home.webp)|
|820|[旧](old/820-home.webp)|[本番](prod/820-home.webp)|[修正](verified/820-home.webp)|
|1280|[旧](old/1280-home.webp)|[本番](prod/1280-home.webp)|[修正](verified/1280-home.webp)|

[旧配備後画像](https://github.com/rebuildup/my-web-2026/tree/d7db67b17/docs/verification/release-0-26-6-postdeploy)の本人リンクの区別と文字の表示境界を参照した。旧版の公開作品・ツール一覧・反応の上限は復元しない。

- [反応の照合](reactions.json)：5面×3幅で同じ集計を使用。SSR応答の集計と初期ボタンのタイトル・表示件数を照合した。Homeは旧版と本番で9種中8種、修正版で9種。欠けていた `three` は1件。820・1280では追加ボタンも同じ行に収まる。
- [遷移記録](verified/links.json)：3幅で外部へのナビゲーション要求78件をクリック後に捕捉し、外部応答は代替した。Heroとフッターの本人Xはそれぞれ `361do_sleep` と `361do_design` に直達する。共有先の引数は閲覧中のURL。外部サービスでの投稿や到達後の表示は対象外。作品選択は中央のリンクとキャプションを照合した。
- 離脱中の名前：[旧](old/1280-home-profile-3-197.webp)・[本番](prod/1280-home-profile-4-176.webp)・[修正](verified/1280-home-profile-3-234.webp)。各ディレクトリの連番WebPは離脱直後からの描画、`motion.json` は経過ミリ秒と各要素の縦移動量・横倍率を記録する。修正版では反復後に7対象が静止値に戻った。旧版のフッターはセレクター不一致で連続画像なし。
- 320px・文字200%：[プライバシー](prod/320-privacy-zoom.webp)は横超過101px、[作品詳細](prod/320-portfolio-reel-2025-zoom.webp)は62px。[一覧と見出し](verified/320-privacy-zoom.webp)・[隣接作品リンク](verified/320-portfolio-reel-2025-zoom.webp)を折り返し、いずれも0pxになった。

旧版・修正版はWindows上のヘッドレスChromiumと隔離D1を使用した。検証用ドライバーだけにWindowsパス処理と子プロセス変数の限定許可を適用した。旧版はアプリ本体をビルド後、旧ツール2件のBun要件で全体ビルドが停止した。旧版の全体ビルド合格を示すものではない。反応以外のライブ情報・作品素材・カウンターの値は統一していない。横スクロール領域の選択判定には全ページ画像ではなく、操作時のビューポート画像と座標を用いる。
