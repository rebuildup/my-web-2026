# 作品を選び、使った後に同じ場所から探し続ける

## Goal

初めて訪れた人が、制作物を名前・用途・画像から見分け、実物や公開先に進み、その前後の作品をまた比べられるかを調べました。目的ごとに結果を分けます。表紙と共有先は [実物との照合](COVERS.md)、ヘッダーからの回遊は [通し操作](JOURNEY.md)、公開範囲の判断は [#1737](https://github.com/rebuildup/my-web-2026/pull/1737) にまとめています。未統合・未配備です。

## Proof

[目的別の条件](https://github.com/rebuildup/my-web-2026/issues/1556#issuecomment-8098534748)・[全体評価](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098588065)・[判定条件の補足](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098719961)。初期の本番・#1658・引継ぎ案は事後監査です。mac 単独で、順番と版名を伏せた画像を先に読み、後から対応表・観測値・実装と突き合わせました。既知の構成は推定でき、独立した他者による試験や利用者の所要時間の測定は行っていません。

### 先に確認する画面

名前・機能・種類で選ぶ一覧を採用候補に残し、説明が先頭を占める元案を棄却します。一覧の開発から ac-test を選べても、戻った画面で作品が消える回があります。これを解消するまで経路は不合格です。PC・SP の初回、本番、調整後を同じ公開画像の応答で確認できます。判定は端末ごとに行い、クリックで原寸を表示します。

| 幅 | 本番 | 画面外の画像取得を調整した合成 |
| --- | --- | --- |
| 390 | [<img src="gallery/fixed-live/all-390-first.png" alt="本番の先頭 390" width="183">](gallery/fixed-live/all-390-first.png) | [<img src="gallery/fixed-after/all-390-first.png" alt="合成の先頭 390" width="183">](gallery/fixed-after/all-390-first.png) |
| 1280 | [<img src="gallery/fixed-live/all-1280-first.png" alt="本番の先頭 1280" width="402">](gallery/fixed-live/all-1280-first.png) | [<img src="gallery/fixed-after/all-1280-first.png" alt="合成の先頭 1280" width="402">](gallery/fixed-after/all-1280-first.png) |

### 版ごとの到達点

- [2025 の入口](https://github.com/rebuildup/my-web-2025/blob/ed1b9dff8d1e2c8df33dd747a0f5cdae3d7d00c2/src/app/portfolio/page.tsx) は各ギャラリーを選ぶ画面。All は全件で、左右交互の開発は12件ずつ。旧「映像とデザイン」と新しいデザイン単独の分類件数は直接比較できません。旧実装に基づく評価で、当時の配信と同条件の操作・表示は未確認です。
- 公開中 [87445e846f](https://github.com/rebuildup/my-web-2026/commit/87445e846f666e0f57e0bd334a3810e255800136) と release [1d49e8068b](https://github.com/rebuildup/my-web-2026/commit/1d49e8068b9e3c65d3824c0d7cf55d17a4057377) は注目と通常一覧を分けて読みます。#1658 を経て、PC では同意前に通常作品の題名・画像・分類を一組として読める枠が3から0に落ちました。幅が揃ったという旧評価は撤回。注目の3件は別に集計します。[当時の原画像](INDEX.md)。
- #1667 の元案 [6b38164ade](https://github.com/rebuildup/my-web-2026/commit/6b38164adef746ac94f48cff8bd27bd76aa01203) は、4つの説明が先頭を占めるため、390では同意前に1件も選べません。PCで読める件数が増えてもこの案を棄却。#1660 [9c96efadc2](https://github.com/rebuildup/my-web-2026/commit/9c96efadc2ebd73aa560ed7e473cfc848198a0fa) を親として、操作・表示・検査を同じ #1667 で修正しました。
- 直前の合成 tree c599e455198f0ea6fc604625e16e8fd47468ab5b と途中の合成 tree c4431bfd3d3dc325edc1b84042a8df17697cda79 は比較用。#1667 [6e9d6e9ed7](https://github.com/rebuildup/my-web-2026/commit/6e9d6e9ed768e4e76ecf53de0924ed6a271525b2) は音声操作・用途・読み込み順を直す前の版です。
- #1667 [74e4fb3e18](https://github.com/rebuildup/my-web-2026/commit/74e4fb3e183d31cbfc0dc4b2d955060a233244af)、#1610 [59d97edb6a](https://github.com/rebuildup/my-web-2026/commit/59d97edb6a69c29fd6ec8bdf37aefaffafc9e1e7)。この2件を一時合成した tree cdd7076b655fe6930c233aef67f05d4c0e1ced5b には #1744、#1660 と #1743 の実装を含めました。#1743 の生成レポートは他の修正と衝突するので、実装だけを重ね、確定後に再生成します。
- 遅い画像の検査で見つかった失敗を #1667 [12da7ab707](https://github.com/rebuildup/my-web-2026/commit/12da7ab707d00ff6fc4669854c657217337864dd) で修正。上の組み合わせで #1667 を差し替えた tree は 6b7514c39bc0cf238b2fd1e5d23d74e4a543ca44。

### Home と一覧の関係

Home の作品枠は1作品の題・絵・行き先を大きく結んでおり、初見で実画面の動きや構成を掴みやすい。一覧を同じ視線の運びで縦に繰り返すより、最初に「制作物」と検索、見方、該当作品を順に置き、用途別に実画面と行動を近づけました。下の「全体」はスクロール後に撮影。先頭の判定には用いません。

| 幅 | Home・先頭と全体 | 本番 | 直前の合成 | 元案 | 修正途中 | 今回の合成・取得調整前 |
| --- | --- | --- | --- | --- | --- | --- |
| 390 | [先頭](gallery/home/390-first.png) · [全体](gallery/home/390-full.png) | [同意前](gallery/production/all-390-first.png) · [拒否後](gallery/production/all-390-after.png) · [全体](gallery/production/all-390-full.png) | [同意前](gallery/before/all-390-first.png) · [拒否後](gallery/before/all-390-after.png) · [全体](gallery/before/all-390-full.png) | [同意前](gallery/proposal/all-390-first.png) · [拒否後](gallery/proposal/all-390-after.png) · [全体](gallery/proposal/all-390-full.png) | [同意前](gallery/transient/all-390-first.png) | [同意前](gallery/initial/all-390-first.png) · [拒否後](gallery/initial/all-390-after.png) · [全体](gallery/initial/all-390-full.png) |
| 1280 | [先頭](gallery/home/1280-first.png) · [全体](gallery/home/1280-full.png) | [同意前](gallery/production/all-1280-first.png) · [拒否後](gallery/production/all-1280-after.png) · [全体](gallery/production/all-1280-full.png) | [同意前](gallery/before/all-1280-first.png) · [拒否後](gallery/before/all-1280-after.png) · [全体](gallery/before/all-1280-full.png) | [同意前](gallery/proposal/all-1280-first.png) · [拒否後](gallery/proposal/all-1280-after.png) · [全体](gallery/proposal/all-1280-full.png) | [同意前](gallery/transient/all-1280-first.png) | [同意前](gallery/initial/all-1280-first.png) · [拒否後](gallery/initial/all-1280-after.png) · [全体](gallery/initial/all-1280-full.png) |

390 の上端を見ると、元案は案内の間に余白が分散し、実物は同意帯の下に端だけが見えました。修正途中の一回は、先頭の ty-plus が横に一筋だけ描画され、題名があっても作例を判別できません。黒い画面の herdr-t3 やコードの並ぶ自動化ツールは絵だけでも区別しにくい。ロゴや写真で補える作品と同列に数えると読みやすさを過大評価します。

1280 では本番の注目作品は操作画面を大きく見られる一方、下段の比較対象を読むには同意帯との距離が足りません。修正後の一覧でも、小さな文字を精読するには開発か詳細に進む必要があります。注目の大きさを失う点を明示し、鑑賞よりも探索を重視した一覧として扱います。

### H 入口と A 作品の照合

同意前 / 拒否後、高さ900、等倍。公開中の詳細と照合した題名全文、対応する種類、確認した絵の読み込み完了、遮蔽のない表示と正しい詳細URLがすべて成立した候補を一意の slug で計数。画像なし・端だけ・重複したリンクは除外。初回の実測は通信と描画の影響を含みます。前後2度の観測がある場合は両方で揃った作品を残し、次の表は訪問時に候補になった数の参考値にとどめます。印象・発見率・理解度を示す数ではありません。

| 範囲 | 390 | 834 | 1280 | 1440 |
| --- | --- | --- | --- | --- |
| 本番・すべて | 3 / 3 | 1 / 1 | 6 / 6 | 6 / 6 |
| 直前の合成・すべて | 2 / 3 | 1 / 1 | 3 / 3 | 3 / 3 |
| 元案・すべて | 0 / 1 | 3 / 5 | 8 / 8 | 8 / 8 |
| 途中の合成・すべて | 6 / 6 | 6 / 9 | 8 / 12 | 8 / 12 |
| 途中の合成・開発 | 1 / 1 | 1 / 1 | 2 / 2 | 1 / 2 |
| 途中の合成・映像 | 1 / 2 | 2 / 3 | 2 / 2 | 2 / 2 |
| 途中の合成・デザイン | 1 / 1 | 2 / 2 | 3 / 3 | 3 / 3 |
| 読み込みの遅い回・すべて | 4 / 4 | 5 / 9 | 4 / 10 | 3 / 9 |
| 読み込みの遅い回・開発 | 0 / 1 | 0 / 1 | 1 / 2 | 0 / 1 |
| 読み込みの遅い回・映像 | 1 / 2 | 2 / 3 | 2 / 2 | 1 / 1 |
| 読み込みの遅い回・デザイン | 1 / 1 | 2 / 2 | 2 / 3 | 2 / 2 |
| 取得調整前の合成・すべて | 6 / 6 | 4 / 5 | 5 / 9 | 5 / 11 |
| 取得調整前の合成・開発 | 1 / 1 | 0 / 0 | 1 / 1 | 1 / 1 |
| 取得調整前の合成・映像 | 1 / 2 | 2 / 3 | 2 / 2 | 2 / 2 |
| 取得調整前の合成・デザイン | 1 / 1 | 2 / 2 | 3 / 3 | 2 / 2 |

Home の Portfolio から一覧へは1回、先頭の4つの見方は追加の縦移動なしで選択できます。一覧で名前や分類から探して作品の題・画像を選ぶと1回で詳細へ。ページ数と現在位置は一覧末尾の矢印と数字にまとめています。全74件なら24件ずつで最終ページへは3回。元の12件ずつでは6回で、先に進む回数が減る代わりに1ページを縦に読む距離は増えます。

### 見逃しの再検査と、同じ実物を使った比較

公開中の DEVELOP を Develop と大文字小文字まで一致させた検査は、本番で読める作品を0としました。逆に「動画と詳細」や説明中の言葉を種別とみなす条件は、複数の種類が揃わなくても通します。題名と画像の押下先が違う場合も、同じ枠にあるだけでは検出できません。以下は全分類を独立した語として探し、題と絵のリンクが一致し、撮影の直前と直後の両方で絵が届ききったものだけを残しました。分類の大文字・小文字は区別しません。

通信条件を分けるため、先に取得した各公開 URL の同じ画像ファイルと、公開中の実装と差分のないフォントをローカルで返しました。対応する画像以外を補っていません。ネットワーク速度や初回表示時間の実測には使いません。画面外の先読みは1回目の撮影直前までに要求を観測した異なる作品画像の数と、その応答ファイルのバイト数の合計です。同意後の「全体」は下へ動かしてから撮りました。

| 比較と幅 | 成立数・同意前 / 拒否後 | 要求数 / バイト | うち画面下に復号済み | 同意前の作品 | 原画像 |
| --- | --- | --- | --- | --- | --- |
| 本番・すべて 390 | 3 / 3 | 14 / 9,865,995 | 10 | ty-plus、my-web-2026、herdr-t3 | [同意前](gallery/fixed-live/all-390-first.png) · [拒否後](gallery/fixed-live/all-390-after.png) · [全体](gallery/fixed-live/all-390-full.png) |
| 本番・すべて 834 | 1 / 1 | 14 / 9,865,995 | 12 | ty-plus | [同意前](gallery/fixed-live/all-834-first.png) |
| 本番・すべて 1280 | 6 / 6 | 14 / 9,865,995 | 6 | ty-plus、my-web-2026、herdr-t3、ae-a8n、herdr-plugins、ae-devtools | [同意前](gallery/fixed-live/all-1280-first.png) · [拒否後](gallery/fixed-live/all-1280-after.png) · [全体](gallery/fixed-live/all-1280-full.png) |
| 本番・すべて 1440 | 6 / 6 | 14 / 9,865,995 | 6 | ty-plus、my-web-2026、herdr-t3、ae-a8n、herdr-plugins、ae-devtools | [同意前](gallery/fixed-live/all-1440-first.png) |
| 調整前・すべて 390 | 6 / 6 | 22 / 11,863,640 | 15 | ty-plus、my-web-2026、herdr-t3、ae-a8n、herdr-plugins、ae-devtools | [同意前](gallery/fixed-before/all-390-first.png) · [拒否後](gallery/fixed-before/all-390-after.png) |
| 調整前・すべて 834 | 6 / 9 | 22 / 11,863,640 | 11 | ty-plus、my-web-2026、herdr-t3、ae-a8n、herdr-plugins、ae-devtools | [同意前](gallery/fixed-before/all-834-first.png) |
| 調整前・すべて 1280 | 8 / 12 | 22 / 11,863,640 | 11 | ty-plus、my-web-2026、herdr-t3、ae-a8n、herdr-plugins、ae-devtools、flashbeat-v02、ae-test | [同意前](gallery/fixed-before/all-1280-first.png) · [拒否後](gallery/fixed-before/all-1280-after.png) |
| 調整前・すべて 1440 | 8 / 12 | 22 / 11,863,640 | 11 | ty-plus、my-web-2026、herdr-t3、ae-a8n、herdr-plugins、ae-devtools、flashbeat-v02、ae-test | [同意前](gallery/fixed-before/all-1440-first.png) |
| 調整前・開発 390 | 1 / 1 | 8 / 7,352,396 | 6 | ty-plus | [同意前](gallery/fixed-before/development-390-first.png) |
| 調整前・開発 834 | 1 / 1 | 6 / 4,501,060 | 4 | ty-plus | [同意前](gallery/fixed-before/development-834-first.png) |
| 調整前・開発 1280 | 2 / 2 | 10 / 8,538,720 | 7 | ty-plus、my-web-2026 | [同意前](gallery/fixed-before/development-1280-first.png) |
| 調整前・開発 1440 | 2 / 2 | 10 / 8,538,720 | 7 | ty-plus、my-web-2026 | [同意前](gallery/fixed-before/development-1440-first.png) |
| 調整前・映像 390 | 1 / 2 | 4 / 3,631,313 | 3 | foldlayers | [同意前](gallery/fixed-before/video-390-first.png) |
| 調整前・映像 834 | 3 / 3 | 4 / 3,631,313 | 2 | foldlayers、seishun、bansankai | [同意前](gallery/fixed-before/video-834-first.png) |
| 調整前・映像 1280 | 2 / 2 | 4 / 3,631,313 | 2 | foldlayers、seishun | [同意前](gallery/fixed-before/video-1280-first.png) |
| 調整前・映像 1440 | 2 / 2 | 4 / 3,631,313 | 2 | foldlayers、seishun | [同意前](gallery/fixed-before/video-1440-first.png) |
| 調整前・デザイン 390 | 1 / 1 | 9 / 6,469,246 | 7 | icon-tegaki-anime | [同意前](gallery/fixed-before/design-390-first.png) |
| 調整前・デザイン 834 | 2 / 2 | 10 / 6,886,603 | 7 | icon-tegaki-anime、cclub-brochure-2025 | [同意前](gallery/fixed-before/design-834-first.png) |
| 調整前・デザイン 1280 | 3 / 3 | 10 / 6,886,603 | 5 | icon-tegaki-anime、kosen-fes2025-ending、tegaki-anime | [同意前](gallery/fixed-before/design-1280-first.png) |
| 調整前・デザイン 1440 | 3 / 3 | 10 / 6,886,603 | 5 | icon-tegaki-anime、kosen-fes2025-ending、tegaki-anime | [同意前](gallery/fixed-before/design-1440-first.png) |
| 調整後・すべて 390 | 6 / 6 | 10 / 8,538,720 | 3 | ty-plus、my-web-2026、herdr-t3、ae-a8n、herdr-plugins、ae-devtools | [読込中](gallery/fixed-after/all-390-early.png) · [同意前](gallery/fixed-after/all-390-first.png) · [拒否後](gallery/fixed-after/all-390-after.png) · [全体](gallery/fixed-after/all-390-full.png) |
| 調整後・すべて 834 | 6 / 9 | 14 / 9,584,083 | 3 | ty-plus、my-web-2026、herdr-t3、ae-a8n、herdr-plugins、ae-devtools | [同意前](gallery/fixed-after/all-834-first.png) |
| 調整後・すべて 1280 | 8 / 12 | 15 / 9,604,835 | 4 | ty-plus、my-web-2026、herdr-t3、ae-a8n、herdr-plugins、ae-devtools、flashbeat-v02、ae-test | [読込中](gallery/fixed-after/all-1280-early.png) · [同意前](gallery/fixed-after/all-1280-first.png) · [拒否後](gallery/fixed-after/all-1280-after.png) · [全体](gallery/fixed-after/all-1280-full.png) |
| 調整後・すべて 1440 | 8 / 12 | 15 / 9,604,835 | 4 | ty-plus、my-web-2026、herdr-t3、ae-a8n、herdr-plugins、ae-devtools、flashbeat-v02、ae-test | [同意前](gallery/fixed-after/all-1440-first.png) |
| 調整後・開発 390 | 1 / 1 | 2 / 2,297,539 | 0 | ty-plus | [読込中](gallery/fixed-after/development-390-early.png) · [同意前](gallery/fixed-after/development-390-first.png) · [拒否後](gallery/fixed-after/development-390-after.png) · [全体](gallery/fixed-after/development-390-full.png) |
| 調整後・開発 834 | 1 / 1 | 2 / 2,297,539 | 0 | ty-plus | [同意前](gallery/fixed-after/development-834-first.png) |
| 調整後・開発 1280 | 2 / 2 | 3 / 3,479,171 | 0 | ty-plus、my-web-2026 | [読込中](gallery/fixed-after/development-1280-early.png) · [同意前](gallery/fixed-after/development-1280-first.png) · [拒否後](gallery/fixed-after/development-1280-after.png) · [全体](gallery/fixed-after/development-1280-full.png) |
| 調整後・開発 1440 | 2 / 2 | 3 / 3,479,171 | 0 | ty-plus、my-web-2026 | [同意前](gallery/fixed-after/development-1440-first.png) |
| 調整後・映像 390 | 1 / 2 | 3 / 3,340,610 | 2 | foldlayers | [読込中](gallery/fixed-after/video-390-early.png) · [同意前](gallery/fixed-after/video-390-first.png) · [拒否後](gallery/fixed-after/video-390-after.png) · [全体](gallery/fixed-after/video-390-full.png) |
| 調整後・映像 834 | 3 / 3 | 3 / 3,340,610 | 1 | foldlayers、seishun、bansankai | [同意前](gallery/fixed-after/video-834-first.png) |
| 調整後・映像 1280 | 2 / 2 | 3 / 3,340,610 | 1 | foldlayers、seishun | [読込中](gallery/fixed-after/video-1280-early.png) · [同意前](gallery/fixed-after/video-1280-first.png) · [拒否後](gallery/fixed-after/video-1280-after.png) · [全体](gallery/fixed-after/video-1280-full.png) |
| 調整後・映像 1440 | 2 / 2 | 3 / 3,340,610 | 1 | foldlayers、seishun | [同意前](gallery/fixed-after/video-1440-first.png) |
| 調整後・デザイン 390 | 1 / 1 | 4 / 281,898 | 2 | icon-tegaki-anime | [読込中](gallery/fixed-after/design-390-early.png) · [同意前](gallery/fixed-after/design-390-first.png) · [拒否後](gallery/fixed-after/design-390-after.png) · [全体](gallery/fixed-after/design-390-full.png) |
| 調整後・デザイン 834 | 2 / 2 | 6 / 1,024,177 | 3 | icon-tegaki-anime、cclub-brochure-2025 | [同意前](gallery/fixed-after/design-834-first.png) |
| 調整後・デザイン 1280 | 3 / 3 | 9 / 6,469,246 | 4 | icon-tegaki-anime、kosen-fes2025-ending、tegaki-anime | [読込中](gallery/fixed-after/design-1280-early.png) · [同意前](gallery/fixed-after/design-1280-first.png) · [拒否後](gallery/fixed-after/design-1280-after.png) · [全体](gallery/fixed-after/design-1280-full.png) |
| 調整後・デザイン 1440 | 3 / 3 | 9 / 6,469,246 | 4 | icon-tegaki-anime、kosen-fes2025-ending、tegaki-anime | [同意前](gallery/fixed-after/design-1440-first.png) |

「すべて」の初期表示で全24作品のうち画像22点が要求された元の観測では、11,863,640 バイトを要求し、うち画面下に15点（390）、11点（1280）。同一画像で比べると、調整後の先頭は390で10点・8,538,720バイト、1280で15点・9,604,835バイト。題・画像・分類が揃った数は調整の前後で390が6件、1280が8件。遅い回ではPCの ty-plus の画面下部と FlashBeat の文字が欠け、画像の自然幅が既に得られていても作例を確認できませんでした。834の開発では my-web-2026 の画像に一度500が返りました。公開中の障害とは断定していません。

遠い作品の画像は寸法を確保し、近づいた時かキーで選んだ時にだけ読み始め、一度得た絵は移動しても残します。先頭と、寸法不明で代替できない枠は従来通り。最初の絵そのものを小さく圧縮する変更は含みません。JavaScript 無効でも元画像は HTML に残ります。スクリプト有効で初期化そのものが失敗すると、遠い絵が出ず、常に残る題から詳細に進む制約があります。

PC では一覧の下段まで題・画像・分類が揃う場合でも、似た端末を絵だけで区別するのは困難。作品ごとに、プリセット管理、端末の拡張機能、AE操作の自動化などの目的を題の直下に置きました。390 では先頭3段の題と用途が同意帯より上に収まります。一方、絵の文字の読み取りには詳細への移動が必要で、本番の注目枠のような大きさでは見られません。

### D 開発・V 映像・G デザインを選ぶ

| 見方と幅 | 引継ぎ案 | 一時合成・画像応答を固定しない回 |
| --- | --- | --- |
| すべて 390 | [同意前](gallery/original/all-390-first.png) · [拒否後](gallery/original/all-390-after.png) · [全体](gallery/original/all-390-full.png) | [読込中](gallery/initial/all-390-early.png) · [同意前](gallery/initial/all-390-first.png) · [拒否後](gallery/initial/all-390-after.png) · [全体](gallery/initial/all-390-full.png) |
| すべて 834 | [同意前](gallery/original/all-834-first.png) | [同意前](gallery/initial/all-834-first.png) |
| すべて 1280 | [同意前](gallery/original/all-1280-first.png) · [拒否後](gallery/original/all-1280-after.png) · [全体](gallery/original/all-1280-full.png) | [読込中](gallery/initial/all-1280-early.png) · [同意前](gallery/initial/all-1280-first.png) · [拒否後](gallery/initial/all-1280-after.png) · [全体](gallery/initial/all-1280-full.png) |
| すべて 1440 | [同意前](gallery/original/all-1440-first.png) | [同意前](gallery/initial/all-1440-first.png) |
| 開発 390 | [同意前](gallery/original/development-390-first.png) · [拒否後](gallery/original/development-390-after.png) · [全体](gallery/original/development-390-full.png) | [同意前](gallery/initial/development-390-first.png) |
| 開発 834 | [同意前](gallery/original/development-834-first.png) | [同意前](gallery/initial/development-834-first.png) |
| 開発 1280 | [同意前](gallery/original/development-1280-first.png) · [拒否後](gallery/original/development-1280-after.png) · [全体](gallery/original/development-1280-full.png) | [同意前](gallery/initial/development-1280-first.png) |
| 開発 1440 | [同意前](gallery/original/development-1440-first.png) | [同意前](gallery/initial/development-1440-first.png) |
| 映像 390 | [同意前](gallery/original/video-390-first.png) · [拒否後](gallery/original/video-390-after.png) · [全体](gallery/original/video-390-full.png) | [同意前](gallery/initial/video-390-first.png) |
| 映像 834 | [同意前](gallery/original/video-834-first.png) | [同意前](gallery/initial/video-834-first.png) |
| 映像 1280 | [同意前](gallery/original/video-1280-first.png) · [拒否後](gallery/original/video-1280-after.png) · [全体](gallery/original/video-1280-full.png) | [同意前](gallery/initial/video-1280-first.png) |
| 映像 1440 | [同意前](gallery/original/video-1440-first.png) | [同意前](gallery/initial/video-1440-first.png) |
| デザイン 390 | [同意前](gallery/original/design-390-first.png) · [拒否後](gallery/original/design-390-after.png) · [全体](gallery/original/design-390-full.png) | [同意前](gallery/initial/design-390-first.png) |
| デザイン 834 | [同意前](gallery/original/design-834-first.png) | [同意前](gallery/initial/design-834-first.png) |
| デザイン 1280 | [同意前](gallery/original/design-1280-first.png) · [拒否後](gallery/original/design-1280-after.png) · [全体](gallery/original/design-1280-full.png) | [同意前](gallery/initial/design-1280-first.png) |
| デザイン 1440 | [同意前](gallery/original/design-1440-first.png) | [同意前](gallery/initial/design-1440-first.png) |

- D　開発は37作品。絵と題の両方から開けるため62リンクで、25作品を二重に数える検査は採用しません。PCは実装内容と関連技術を大きな絵の横、390は順に置き、ac-test の動作例から同じ名前の [GitHub](https://github.com/rebuildup/ac-test) へ一覧から1回で進めます。技術不明・非公開のリンクを補完していません。
- V　映像29件のうち20件は表紙がなく、サムネイル鑑賞の要件は未達。作品名と説明で選べても同一視しません。REEL 2025 は説明を枠内に収め、次の作品の絵と切り分けました。Alice は見方の変更、次ページ、作品の選択で詳細に進み、埋込先は syScwjPw57U。外部への要求を止めた状態で確認したのは接続先までです。自動的に iframe を作る既存経路の扱い、必要な選択と実再生を未判定のまま残します。
- G　デザイン17件（うち表紙なし4件）。2025 は映像と同じ画面のため、ここでの17件との増減を評価しません。縦1920×2160の「青と白のデザイン」と横1920×1080の「デザイン練習 #001」は端を切らずに一覧から1回で詳細へ。複数分類かつ表紙のない Aulymo_v03 はタイトルから開きます。

全ページを通したリンクの対応は、公開された詳細74件を起点に逆引きしました。すべて74、開発37、映像29、デザイン17で、それぞれ公開作品の抜け、異なる題の遷移先、分類外の混入は検出せず。分類は相互に重複します。実操作した範囲は次表です。

### R 選んだ作品から元の候補へ

実際の一覧のボタン、絵、題を選択。操作数は /portfolio の先頭で同意を拒否した後から作品詳細まで。キー、タップ、ページ切替を含み、スクロールや外部サイトでの操作を含めません。移動距離は選択したページ内での縦位置、復帰はその作品上端の画面内の高さです。選択をやり直すための所要時間は未計測。

| 作品・幅 | 見方・詳細を開くまで | 選択時の縦位置 | 調整前・画面上の高さ | 調整後・画面上の高さ | 同じ URL の再訪 |
| --- | --- | --- | --- | --- | --- |
| ac-test 390 | すべて・1回 | 706 | 399 → 399 [選択前](gallery/travel/initial/all-ac-test-390-pick.png) · [詳細](gallery/travel/initial/all-ac-test-390-detail.png) · [配布先](gallery/travel/initial/all-ac-test-390-source.png) · [戻った後](gallery/travel/initial/all-ac-test-390-back.png) | 399 → 399 [選択前](gallery/travel/queued/all-ac-test-390-pick.png) · [詳細](gallery/travel/queued/all-ac-test-390-detail.png) · [配布先](gallery/travel/queued/all-ac-test-390-source.png) · [戻った後](gallery/travel/queued/all-ac-test-390-back.png) | 先頭 |
| ac-test 390 | 開発・2回 | 5096 | 373 → 373 [選択前](gallery/travel/initial/development-ac-test-390-pick.png) · [詳細](gallery/travel/initial/development-ac-test-390-detail.png) · [配布先](gallery/travel/initial/development-ac-test-390-source.png) · [戻った後](gallery/travel/initial/development-ac-test-390-back.png) | 失敗 [選択前](gallery/travel/queued/development-ac-test-390-pick.png) · [詳細](gallery/travel/queued/development-ac-test-390-detail.png) · [配布先](gallery/travel/queued/development-ac-test-390-source.png) · [戻った後](gallery/travel/queued/development-ac-test-390-back.png) · [失敗](gallery/travel/queued/development-ac-test-390-error.png) | 未確認 |
| alice 390 | 映像・3回 | 2289 | 390 → 390 [選択前](gallery/travel/initial/video-alice-390-pick.png) · [詳細](gallery/travel/initial/video-alice-390-detail.png) · [映像枠](gallery/travel/initial/video-alice-390-player.png) · [戻った後](gallery/travel/initial/video-alice-390-back.png) | 390 → 390 [選択前](gallery/travel/queued/video-alice-390-pick.png) · [詳細](gallery/travel/queued/video-alice-390-detail.png) · [映像枠](gallery/travel/queued/video-alice-390-player.png) · [戻った後](gallery/travel/queued/video-alice-390-back.png) | 同じ作品あり |
| blue-white-design 390 | デザイン・3回 | 403 | 446 → 446 [選択前](gallery/travel/initial/design-blue-white-design-390-pick.png) · [詳細](gallery/travel/initial/design-blue-white-design-390-detail.png) · [戻った後](gallery/travel/initial/design-blue-white-design-390-back.png) | 446 → 446 [選択前](gallery/travel/queued/design-blue-white-design-390-pick.png) · [詳細](gallery/travel/queued/design-blue-white-design-390-detail.png) · [戻った後](gallery/travel/queued/design-blue-white-design-390-back.png) | 同じ作品あり |
| design-001 390 | デザイン・3回 | 0 | 259 → 259 [選択前](gallery/travel/initial/design-design-001-390-pick.png) · [詳細](gallery/travel/initial/design-design-001-390-detail.png) · [戻った後](gallery/travel/initial/design-design-001-390-back.png) | 259 → 259 [選択前](gallery/travel/queued/design-design-001-390-pick.png) · [詳細](gallery/travel/queued/design-design-001-390-detail.png) · [戻った後](gallery/travel/queued/design-design-001-390-back.png) | 同じ作品あり |
| aulymo-v03 390 | すべて・3回 | 0 | 446 → 446 [選択前](gallery/travel/initial/all-aulymo-v03-390-pick.png) · [詳細](gallery/travel/initial/all-aulymo-v03-390-detail.png) · [戻った後](gallery/travel/initial/all-aulymo-v03-390-back.png) | 446 → 446 [選択前](gallery/travel/queued/all-aulymo-v03-390-pick.png) · [詳細](gallery/travel/queued/all-aulymo-v03-390-detail.png) · [戻った後](gallery/travel/queued/all-aulymo-v03-390-back.png) | 同じ作品あり |
| ac-test 1280 | すべて・1回 | 0 | 687 → 687 [選択前](gallery/travel/initial/all-ac-test-1280-pick.png) · [詳細](gallery/travel/initial/all-ac-test-1280-detail.png) · [配布先](gallery/travel/initial/all-ac-test-1280-source.png) · [戻った後](gallery/travel/initial/all-ac-test-1280-back.png) | 687 → 687 [選択前](gallery/travel/queued/all-ac-test-1280-pick.png) · [詳細](gallery/travel/queued/all-ac-test-1280-detail.png) · [配布先](gallery/travel/queued/all-ac-test-1280-source.png) · [戻った後](gallery/travel/queued/all-ac-test-1280-back.png) | 先頭 |
| ac-test 1280 | 開発・2回 | 4046 | 311 → 311 [選択前](gallery/travel/initial/development-ac-test-1280-pick.png) · [詳細](gallery/travel/initial/development-ac-test-1280-detail.png) · [配布先](gallery/travel/initial/development-ac-test-1280-source.png) · [戻った後](gallery/travel/initial/development-ac-test-1280-back.png) | 311 → 311 [選択前](gallery/travel/queued/development-ac-test-1280-pick.png) · [詳細](gallery/travel/queued/development-ac-test-1280-detail.png) · [配布先](gallery/travel/queued/development-ac-test-1280-source.png) · [戻った後](gallery/travel/queued/development-ac-test-1280-back.png) | 同じ作品あり |
| alice 1280 | 映像・3回 | 1346 | 失敗 [選択前](gallery/travel/initial/video-alice-1280-pick.png) · [詳細](gallery/travel/initial/video-alice-1280-detail.png) · [映像枠](gallery/travel/initial/video-alice-1280-player.png) · [戻った後](gallery/travel/initial/video-alice-1280-back.png) | 404 → 404 [選択前](gallery/travel/queued/video-alice-1280-pick.png) · [詳細](gallery/travel/queued/video-alice-1280-detail.png) · [映像枠](gallery/travel/queued/video-alice-1280-player.png) · [戻った後](gallery/travel/queued/video-alice-1280-back.png) | 同じ作品あり |
| blue-white-design 1280 | デザイン・3回 | 0 | 262 → 262 [選択前](gallery/travel/initial/design-blue-white-design-1280-pick.png) · [詳細](gallery/travel/initial/design-blue-white-design-1280-detail.png) · [戻った後](gallery/travel/initial/design-blue-white-design-1280-back.png) | 262 → 262 [選択前](gallery/travel/queued/design-blue-white-design-1280-pick.png) · [詳細](gallery/travel/queued/design-blue-white-design-1280-detail.png) · [戻った後](gallery/travel/queued/design-blue-white-design-1280-back.png) | 未成立 |
| design-001 1280 | デザイン・3回 | 0 | 262 → 262 [選択前](gallery/travel/initial/design-design-001-1280-pick.png) · [詳細](gallery/travel/initial/design-design-001-1280-detail.png) · [戻った後](gallery/travel/initial/design-design-001-1280-back.png) | 262 → 262 [選択前](gallery/travel/queued/design-design-001-1280-pick.png) · [詳細](gallery/travel/queued/design-design-001-1280-detail.png) · [戻った後](gallery/travel/queued/design-design-001-1280-back.png) | 同じ作品あり |
| aulymo-v03 1280 | すべて・3回 | 0 | 262 → 262 [選択前](gallery/travel/initial/all-aulymo-v03-1280-pick.png) · [詳細](gallery/travel/initial/all-aulymo-v03-1280-detail.png) · [戻った後](gallery/travel/initial/all-aulymo-v03-1280-back.png) | 262 → 262 [選択前](gallery/travel/queued/all-aulymo-v03-1280-pick.png) · [詳細](gallery/travel/queued/all-aulymo-v03-1280-detail.png) · [戻った後](gallery/travel/queued/all-aulymo-v03-1280-back.png) | 同じ作品あり |

この対照では調整前は読み取り専用の画像経路、調整後は同じ実物の応答を固定しています。移動の成功率や優劣の比較ではありません。開発で同じ作品が2回出る場合、画像と題が同じ詳細への別のリンクです。直接の再訪で青と白のデザインを見つけられなかった回もあり、復帰と再訪は区別しました。

#### 本文が消えた反例

390 の開発で ac-test から戻った直後、見方・URL・縦位置5096・ヘッダーは正しくても、作品部分が503の案内に変わりました。調整前にも1280の映像で Alice の復帰先が失われました。失敗時の元の通信原因は断定できません。そこで一覧と反応の取得とは別に、固定のデータ利用案内だけを失敗させました。次の非本番試験では通信の失敗をそれぞれ一つだけ入れ、本番書き込みや障害注入はしていません。

| 同一経路・390 | 一覧 / 案内 / 反応 | 実画面 |
| --- | --- | --- |
| 正常 | 200 / 200 / 200 | [選択前](gallery/travel/warmOld/development-ac-test-390-pick.png) · [詳細](gallery/travel/warmOld/development-ac-test-390-detail.png) · [配布先](gallery/travel/warmOld/development-ac-test-390-source.png) · [戻った後](gallery/travel/warmOld/development-ac-test-390-back.png) |
| 案内だけ停止 | 200 / 503 / 200 | [選択前](gallery/travel/noticeOld/development-ac-test-390-pick.png) · [詳細](gallery/travel/noticeOld/development-ac-test-390-detail.png) · [配布先](gallery/travel/noticeOld/development-ac-test-390-source.png) · [戻った後](gallery/travel/noticeOld/development-ac-test-390-back.png) · [失敗](gallery/travel/noticeOld/development-ac-test-390-error.png) |
| 一覧だけ停止 | 503 / 200 / 200 | [選択前](gallery/travel/loadOld/development-ac-test-390-pick.png) · [詳細](gallery/travel/loadOld/development-ac-test-390-detail.png) · [配布先](gallery/travel/loadOld/development-ac-test-390-source.png) · [戻った後](gallery/travel/loadOld/development-ac-test-390-back.png) · [失敗](gallery/travel/loadOld/development-ac-test-390-error.png) |

どちらも作品を開き直せないため棄却。後続の再試験は [#1737](https://github.com/rebuildup/my-web-2026/pull/1737) の冒頭で照合します。画面の表示確認に加え、次も同じ作品を押せるか、題と画像と戻り位置が維持されたかを確認しています。

#### 末尾の作品が動く反例

| ローカル配信ビルド | 幅 | 反応取得 | 選択時 → 復帰中 → 確定後 | 画像 |
| --- | --- | --- | --- | --- |
| 調整前 | 1280 | 遅延から回復 | 77 → 234 → 77 | [選択時](gallery/last/limitOld/1280-slow-pick.png) · [復帰直後](gallery/last/limitOld/1280-slow-arrive.png) · [確定後](gallery/last/limitOld/1280-slow-back.png) |
| 調整前 | 1280 | 失敗 | 77 → 234 → 190 | [選択時](gallery/last/limitOld/1280-hold-pick.png) · [復帰直後](gallery/last/limitOld/1280-hold-arrive.png) · [確定後](gallery/last/limitOld/1280-hold-back.png) |
| 調整前 | 390 | 遅延から回復 | 123 → 290 → 149 | [選択時](gallery/last/limitOld/390-slow-pick.png) · [復帰直後](gallery/last/limitOld/390-slow-arrive.png) · [確定後](gallery/last/limitOld/390-slow-back.png) |
| 調整前 | 390 | 失敗 | 123 → 290 → 246 | [選択時](gallery/last/limitOld/390-hold-pick.png) · [復帰直後](gallery/last/limitOld/390-hold-arrive.png) · [確定後](gallery/last/limitOld/390-hold-back.png) |
| 調整後 | 1280 | 遅延から回復 | 77 → 77 → 77 | [選択時](gallery/last/limitNew/1280-slow-pick.png) · [復帰直後](gallery/last/limitNew/1280-slow-arrive.png) · [確定後](gallery/last/limitNew/1280-slow-back.png) |
| 調整後 | 1280 | 失敗 | 77 → 77 → 77 | [選択時](gallery/last/limitNew/1280-hold-pick.png) · [復帰直後](gallery/last/limitNew/1280-hold-arrive.png) · [確定後](gallery/last/limitNew/1280-hold-back.png) |
| 調整後 | 390 | 遅延から回復 | 123 → 123 → 123 | [選択時](gallery/last/limitNew/390-slow-pick.png) · [復帰直後](gallery/last/limitNew/390-slow-arrive.png) · [確定後](gallery/last/limitNew/390-slow-back.png) |
| 調整後 | 390 | 失敗 | 123 → 123 → 123 | [選択時](gallery/last/limitNew/390-hold-pick.png) · [復帰直後](gallery/last/limitNew/390-hold-arrive.png) · [確定後](gallery/last/limitNew/390-hold-back.png) |

最後の「プロポーズ」の題を選んで戻ると、反応の高さが落ち着く前に末尾の復帰位置がずれ、失敗の後は画面内の違う場所に残りました。末尾での通知領域を予約して再測定。選択して戻るテストでも復帰直後と確定後の両方を見ます。公開中の観測とは区別しています。

#### 直接のリンクと検索

| 条件と幅 | 引継ぎ時 | 修正途中の確認 |
| --- | --- | --- |
| 不正な検索条件 390 | 500 · [画面](gallery/urls/filtersRaw/malformed-390.png) | 200 · [画面](gallery/urls/filtersFinal/malformed-390.png) |
| 不正な検索条件 1280 | 500 · [画面](gallery/urls/filtersRaw/malformed-1280.png) | 200 · [画面](gallery/urls/filtersFinal/malformed-1280.png) |
| 複数指定 390 | 500 · [画面](gallery/urls/filtersRaw/multiple-390.png) | 200 · [画面](gallery/urls/filtersFinal/multiple-390.png) |
| 複数指定 1280 | 500 · [画面](gallery/urls/filtersRaw/multiple-1280.png) | 200 · [画面](gallery/urls/filtersFinal/multiple-1280.png) |
| 絞り込みの維持 390 | 200 · [画面](gallery/urls/filtersRaw/carry-390.png) · [操作後](gallery/urls/filtersRaw/carry-result-390.png) | 200 · [画面](gallery/urls/filtersFinal/carry-390.png) · [操作後](gallery/urls/filtersFinal/carry-result-390.png) |
| 絞り込みの維持 1280 | 200 · [画面](gallery/urls/filtersRaw/carry-1280.png) · [操作後](gallery/urls/filtersRaw/carry-result-1280.png) | 200 · [画面](gallery/urls/filtersFinal/carry-1280.png) · [操作後](gallery/urls/filtersFinal/carry-result-1280.png) |
| 旧リンク 390 | 200 · [画面](gallery/urls/filtersRaw/legacy-390.png) | 200 · [画面](gallery/urls/filtersFinal/legacy-390.png) |
| 旧リンク 1280 | 200 · [画面](gallery/urls/filtersRaw/legacy-1280.png) | 200 · [画面](gallery/urls/filtersFinal/legacy-1280.png) |
| 該当なし 390 | 200 · [画面](gallery/urls/filtersRaw/none-390.png) | 200 · [画面](gallery/urls/filtersFinal/none-390.png) |
| 該当なし 1280 | 200 · [画面](gallery/urls/filtersRaw/none-1280.png) | 200 · [画面](gallery/urls/filtersFinal/none-1280.png) |
| 名前指定 390 | 200 · [画面](gallery/urls/filtersRaw/name-390.png) | 200 · [画面](gallery/urls/filtersFinal/name-390.png) |
| 名前指定 1280 | 200 · [画面](gallery/urls/filtersRaw/name-1280.png) | 200 · [画面](gallery/urls/filtersFinal/name-1280.png) |
| 入力 390 | 200 · [画面](gallery/urls/filtersRaw/field-390.png) | 200 · [画面](gallery/urls/filtersFinal/field-390.png) · [操作後](gallery/urls/filtersFinal/field-result-390.png) |
| 入力 1280 | 200 · [画面](gallery/urls/filtersRaw/field-1280.png) | 200 · [画面](gallery/urls/filtersFinal/field-1280.png) · [操作後](gallery/urls/filtersFinal/field-result-1280.png) |

不正・重複した値の一部は500でした。view=missing&page=1000 と view=video%26design を別々に2回読み、以前は500、修正後は正規の検索条件を持つ一覧へ307。AULYMO v0.3 では aulymo-v03 だけを確認。詳細や履歴から戻っても同じ検索文字と見方が残るよう検査しました。

### 検査の限界と残件

- [検査が差し戻した例](https://github.com/rebuildup/my-web-2026/actions/runs/52037027613)。表示名と件数の間に別の言葉が入り、見た通りの名前で読み上げ操作をできない見方4件と空の value 属性。修正後は [HTML・操作・アクセシビリティの CI](https://github.com/rebuildup/my-web-2026/actions/runs/52040015440) が通過しました。実際の音声入力ソフトやスクリーンリーダーでの読み心地は未確認です。
- 一時的な画像エラーでそのままになるケースを再現。最初の失敗で1回だけ同じ画像を再要求し、2回失敗した時は題のリンクと枠を維持します。画面外の対象が即座に要求されていた例を加え、配信ビルドでタッチ・キー移動、スクリプトの有効と無効、同じ作品への再移動を検査。時間切れがあった履歴テストはページ全体の load だけに依存せず、画像とリンク、位置、実際に押せる範囲も確認するように変更。関連16件を通過。
- 取得待ちがなくなる保証はありません。画面外の読み込み削減で先頭の原画ファイルの大きさは変わりません。画像のない作品、映像の選び方、詳細の説明と行動、初期化自体が壊れた場合、外部の再生・入手、確定した組合せと実際の配備後を未完のまま残します。
