# 題名・表紙・共有先が同じ実物を指すか

## Goal

作品を見分けて、詳細を開き、他の人に同じ作品を紹介できること。題名が正しくても絵が別の作品なら棄却します。動く作品は止まった状態でも識別でき、見たい人が動かせること。[一覧からの動線](GALLERY.md) と [公開判断](https://github.com/rebuildup/my-web-2026/pull/1737) も参照。

## Proof

[目的別の条件](https://github.com/rebuildup/my-web-2026/issues/1556#issuecomment-8098534748)・[全体評価](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098588065)・[判定条件の補足](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098719961)。過去の選定は事後監査。作品の実物、公開中の詳細、画像の内容、共有カードの HTML を別々に照合。素材・説明の更新と、データ修復の可否は分けて判定します。

- 本番 [87445e846f](https://github.com/rebuildup/my-web-2026/commit/87445e846f666e0f57e0bd334a3810e255800136)。#1610 は [1d49e8068b](https://github.com/rebuildup/my-web-2026/commit/1d49e8068b9e3c65d3824c0d7cf55d17a4057377) から独立。表紙と操作を [dc2dd4012f](https://github.com/rebuildup/my-web-2026/commit/dc2dd4012f150e89606fc20a09621a167aa06054)、別画像の説明を [ac4c87bf48](https://github.com/rebuildup/my-web-2026/commit/ac4c87bf4897e1753b2bf5f17d9fa2b794713619)、更新できる列を [59d97edb6a](https://github.com/rebuildup/my-web-2026/commit/59d97edb6a69c29fd6ec8bdf37aefaffafc9e1e7) で修正。全て公開前です。
- 公開中の詳細74件を同じ slug で読み直しました。#1610 の配信相当ビルドをローカルで起動し、本番は読み取り専用。ローカル限定の画像配信設定では URL の判定に差が出るので、共有用の再検査は公開中のメディア基点を指定。詳細の実画像と og:image が同じものを指すかを、一覧の件数から独立して確認しました。SNS 側のクロールやキャッシュの更新は未確認です。
- 画面は390×900 と1280×900。先頭と実物の周囲、長い画面は末尾、アニメは再生と停止も確認。mac 単独で版名と順を伏せて確認後、入力と実装に照らしました。既知の構成は推定可能です。人による発見率は測定していません。

| 本番の NullOto | 本番の祭りの作品 | 修正した NullOto |
| --- | --- | --- |
| [<img src="covers/production/nulloto-390-first.png" alt="production/nulloto" width="210">](covers/production/nulloto-390-first.png) | [<img src="covers/production/kosen-fes2025-ending-390-first.png" alt="production/kosen-fes2025-ending" width="210">](covers/production/kosen-fes2025-ending-390-first.png) | [<img src="covers/latest/nulloto-390-first.png" alt="latest/nulloto" width="210">](covers/latest/nulloto-390-first.png) |

### 画像の URL が違っても取り違えた例

NullOto の公開画像に「宇部高専祭」の文字と集合写真。エンディング作品と別のキーでも、復号すると同じ絵でした。URL 重複検査も HTTP 200 の検査もこの取り違えを通します。選定元の紹介資料から、題名と応募番号が読める先頭を採用し、祭の作品は変更していません。PCでは見出しの右、SPでは下の画像で同じ名前を追えます。これは紹介資料の表紙であり、アプリの操作画面までは読めません。

| 端末幅 | 本番の NullOto | 祭りの実物 | 修正した NullOto |
| --- | --- | --- | --- |
| 390 | [先頭](covers/production/nulloto-390-first.png) · [実物](covers/production/nulloto-390-art.png) · [全体](covers/production/nulloto-390-page.png) | [先頭](covers/production/kosen-fes2025-ending-390-first.png) | [先頭](covers/latest/nulloto-390-first.png) · [実物](covers/latest/nulloto-390-art.png) · [全体](covers/latest/nulloto-390-page.png) |
| 1280 | [先頭](covers/production/nulloto-1280-first.png) · [実物](covers/production/nulloto-1280-art.png) · [全体](covers/production/nulloto-1280-page.png) | [先頭](covers/production/kosen-fes2025-ending-1280-first.png) | [先頭](covers/latest/nulloto-1280-first.png) · [実物](covers/latest/nulloto-1280-art.png) · [全体](covers/latest/nulloto-1280-page.png) |

「焔」は暗い導入から人物と「歌」の文字が読める場面へ変更。表紙と映像の間には読み込み待ちに見える空白があり、映像開始の判断は別途 #1586 で検査します。ac-test は公開案の4つの区画が読める画面を維持。初案で参照した取得不能の画像と細長いバッジはどちらも棄却。権利・公開判断が確認できない画像は補作しません。

### 動かす前に見えるものと、実際の再生

アイコンは一色の黄から始まるため、先頭の1コマだけで紹介するとキャラクターが消えます。手描き2件は絵の下のボタンで動きの開始と停止を操作。初回にアニメ本体を読み込まず、同じ作品の静止画を表示。操作の後に同じ場所から止められ、JS 無効時にも元の GIF へ進めます。静止画だけに差し替えて元を失う案を除外。青と白の手描き作品の「Link」だけでは行先の判断はできないので、この変更で詳細全体を合格にしていません。

| 作品と幅 | 本番 | 表紙・再生の修正 | 最新の再確認 |
| --- | --- | --- | --- |
| [アイコン 手書きアニメーション](https://rebuildup.dev/portfolio/icon-tegaki-anime) 390 | [先頭](covers/production/icon-tegaki-anime-390-first.png) · [実物](covers/production/icon-tegaki-anime-390-art.png) · [全体](covers/production/icon-tegaki-anime-390-page.png) | [先頭](covers/revision/icon-tegaki-anime-390-first.png) · [実物](covers/revision/icon-tegaki-anime-390-art.png) · [全体](covers/revision/icon-tegaki-anime-390-page.png) · [再生後](covers/revision/icon-tegaki-anime-390-played.png) · [停止後](covers/revision/icon-tegaki-anime-390-still.png) | [先頭](covers/latest/icon-tegaki-anime-390-first.png) · [実物](covers/latest/icon-tegaki-anime-390-art.png) · [全体](covers/latest/icon-tegaki-anime-390-page.png) · [再生後](covers/latest/icon-tegaki-anime-390-played.png) · [停止後](covers/latest/icon-tegaki-anime-390-still.png) |
| [アイコン 手書きアニメーション](https://rebuildup.dev/portfolio/icon-tegaki-anime) 1280 | [先頭](covers/production/icon-tegaki-anime-1280-first.png) · [実物](covers/production/icon-tegaki-anime-1280-art.png) · [全体](covers/production/icon-tegaki-anime-1280-page.png) | [先頭](covers/revision/icon-tegaki-anime-1280-first.png) · [実物](covers/revision/icon-tegaki-anime-1280-art.png) · [全体](covers/revision/icon-tegaki-anime-1280-page.png) · [再生後](covers/revision/icon-tegaki-anime-1280-played.png) · [停止後](covers/revision/icon-tegaki-anime-1280-still.png) | [先頭](covers/latest/icon-tegaki-anime-1280-first.png) · [実物](covers/latest/icon-tegaki-anime-1280-art.png) · [全体](covers/latest/icon-tegaki-anime-1280-page.png) · [再生後](covers/latest/icon-tegaki-anime-1280-played.png) · [停止後](covers/latest/icon-tegaki-anime-1280-still.png) |
| [手書きアニメーション](https://rebuildup.dev/portfolio/tegaki-anime) 390 | [先頭](covers/production/tegaki-anime-390-first.png) | [先頭](covers/revision/tegaki-anime-390-first.png) · [再生後](covers/revision/tegaki-anime-390-played.png) · [停止後](covers/revision/tegaki-anime-390-still.png) | [先頭](covers/latest/tegaki-anime-390-first.png) · [再生後](covers/latest/tegaki-anime-390-played.png) · [停止後](covers/latest/tegaki-anime-390-still.png) |
| [手書きアニメーション](https://rebuildup.dev/portfolio/tegaki-anime) 1280 | [先頭](covers/production/tegaki-anime-1280-first.png) | [先頭](covers/revision/tegaki-anime-1280-first.png) · [再生後](covers/revision/tegaki-anime-1280-played.png) · [停止後](covers/revision/tegaki-anime-1280-still.png) | [先頭](covers/latest/tegaki-anime-1280-first.png) · [再生後](covers/latest/tegaki-anime-1280-played.png) · [停止後](covers/latest/tegaki-anime-1280-still.png) |
| [NullOto ソフトウェア型ノイズキャンセリングアプリ](https://rebuildup.dev/portfolio/nulloto) 390 | [先頭](covers/production/nulloto-390-first.png) · [実物](covers/production/nulloto-390-art.png) · [全体](covers/production/nulloto-390-page.png) | [先頭](covers/revision/nulloto-390-first.png) · [実物](covers/revision/nulloto-390-art.png) · [全体](covers/revision/nulloto-390-page.png) | [先頭](covers/latest/nulloto-390-first.png) · [実物](covers/latest/nulloto-390-art.png) · [全体](covers/latest/nulloto-390-page.png) |
| [NullOto ソフトウェア型ノイズキャンセリングアプリ](https://rebuildup.dev/portfolio/nulloto) 1280 | [先頭](covers/production/nulloto-1280-first.png) · [実物](covers/production/nulloto-1280-art.png) · [全体](covers/production/nulloto-1280-page.png) | [先頭](covers/revision/nulloto-1280-first.png) · [実物](covers/revision/nulloto-1280-art.png) · [全体](covers/revision/nulloto-1280-page.png) | [先頭](covers/latest/nulloto-1280-first.png) · [実物](covers/latest/nulloto-1280-art.png) · [全体](covers/latest/nulloto-1280-page.png) |
| [宇部高専祭2025 エンディング](https://rebuildup.dev/portfolio/kosen-fes2025-ending) 390 | [先頭](covers/production/kosen-fes2025-ending-390-first.png) | [先頭](covers/revision/kosen-fes2025-ending-390-first.png) | — |
| [宇部高専祭2025 エンディング](https://rebuildup.dev/portfolio/kosen-fes2025-ending) 1280 | [先頭](covers/production/kosen-fes2025-ending-1280-first.png) | [先頭](covers/revision/kosen-fes2025-ending-1280-first.png) | — |
| [ひよりひよこ 様 - アエギス 第零楽章「焔」](https://rebuildup.dev/portfolio/homura) 390 | [先頭](covers/production/homura-390-first.png) · [実物](covers/production/homura-390-art.png) | [先頭](covers/revision/homura-390-first.png) · [実物](covers/revision/homura-390-art.png) | — |
| [ひよりひよこ 様 - アエギス 第零楽章「焔」](https://rebuildup.dev/portfolio/homura) 1280 | [先頭](covers/production/homura-1280-first.png) · [実物](covers/production/homura-1280-art.png) | [先頭](covers/revision/homura-1280-first.png) · [実物](covers/revision/homura-1280-art.png) | — |
| [Ae書式維持文字分解スクリプトBaraMoji](https://rebuildup.dev/portfolio/baramoji) 390 | [先頭](covers/production/baramoji-390-first.png) · [全体](covers/production/baramoji-390-page.png) | [先頭](covers/revision/baramoji-390-first.png) · [全体](covers/revision/baramoji-390-page.png) | — |
| [Ae書式維持文字分解スクリプトBaraMoji](https://rebuildup.dev/portfolio/baramoji) 1280 | [先頭](covers/production/baramoji-1280-first.png) · [全体](covers/production/baramoji-1280-page.png) | [先頭](covers/revision/baramoji-1280-first.png) · [全体](covers/revision/baramoji-1280-page.png) | — |
| [Aeプラグイン FoldLayers](https://rebuildup.dev/portfolio/foldlayers) 390 | [先頭](covers/production/foldlayers-390-first.png) | [先頭](covers/revision/foldlayers-390-first.png) | — |
| [Aeプラグイン FoldLayers](https://rebuildup.dev/portfolio/foldlayers) 1280 | [先頭](covers/production/foldlayers-1280-first.png) | [先頭](covers/revision/foldlayers-1280-first.png) | — |
| [Aeエフェクトプラグイン RGBDelay](https://rebuildup.dev/portfolio/rgbdelay) 390 | [先頭](covers/production/rgbdelay-390-first.png) | [先頭](covers/revision/rgbdelay-390-first.png) | — |
| [Aeエフェクトプラグイン RGBDelay](https://rebuildup.dev/portfolio/rgbdelay) 1280 | [先頭](covers/production/rgbdelay-1280-first.png) | [先頭](covers/revision/rgbdelay-1280-first.png) | — |
| [M5_Clock](https://rebuildup.dev/portfolio/m5-clock) 390 | [先頭](covers/production/m5-clock-390-first.png) | [先頭](covers/revision/m5-clock-390-first.png) | — |
| [M5_Clock](https://rebuildup.dev/portfolio/m5-clock) 1280 | [先頭](covers/production/m5-clock-1280-first.png) | [先頭](covers/revision/m5-clock-1280-first.png) | — |
| [ac-test](https://rebuildup.dev/portfolio/ac-test) 390 | [先頭](covers/production/ac-test-390-first.png) | [先頭](covers/revision/ac-test-390-first.png) | — |
| [ac-test](https://rebuildup.dev/portfolio/ac-test) 1280 | [先頭](covers/production/ac-test-1280-first.png) | [先頭](covers/revision/ac-test-1280-first.png) | — |
| [MultiSlicer](https://rebuildup.dev/portfolio/multislicer) 390 | [先頭](covers/production/multislicer-390-first.png) | [先頭](covers/revision/multislicer-390-first.png) | — |
| [MultiSlicer](https://rebuildup.dev/portfolio/multislicer) 1280 | [先頭](covers/production/multislicer-1280-first.png) | [先頭](covers/revision/multislicer-1280-first.png) | — |
| [青春コンプレックス / darupoi様](https://rebuildup.dev/portfolio/seishun) 390 | — | — | [先頭](covers/latest/seishun-390-first.png) · [実物](covers/latest/seishun-390-art.png) |
| [青春コンプレックス / darupoi様](https://rebuildup.dev/portfolio/seishun) 1280 | — | — | [先頭](covers/latest/seishun-1280-first.png) · [実物](covers/latest/seishun-1280-art.png) |

初回の公開中と修正時の詳細は11作品ずつ。最新の再確認は変更のあった説明とアニメと取り違えの計4作品。上表の「—」はその回の画面比較なし。3つの見出し下で共用する画像は同じ撮影を参照しています。

### 一覧で見分けられるか

公開中はページ番号を URL に付けても最初の候補が再掲されたため、ページ送りで該当箇所まで移動。画像と題が別のリンクだった本番で、最初のリンクに題名が含まれるかだけを調べると、同じ作品に題があっても「なし」と判定しました。画像がない場合に NO MEDIA を作品名とするのも誤りです。同じ作品内の題・対応する URL・絵・その有無を個別に照合します。

| 作品と幅 | 本番の並び・画像応答を固定 | 合成・実配信経路 | 所見 |
| --- | --- | --- | --- |
| [ac-test](https://rebuildup.dev/portfolio/ac-test) 390 | [位置と隣の作品](covers/list/matched/card-ac-test-390.png) | [位置と隣の作品](covers/list/paired/card-ac-test-390.png) | 全体を枠に収める |
| [React Compiler Marker CLI](https://rebuildup.dev/portfolio/react-compiler-marker-cli) 390 | [位置と隣の作品](covers/list/matched/card-react-compiler-marker-cli-390.png) | [位置と隣の作品](covers/list/paired/card-react-compiler-marker-cli-390.png) | 全体を枠に収める |
| [ido-bata-server-bot](https://rebuildup.dev/portfolio/ido-bata-server-bot) 390 | [位置と隣の作品](covers/list/matched/card-ido-bata-server-bot-390.png) | [位置と隣の作品](covers/list/paired/card-ido-bata-server-bot-390.png) | 絵なし、題で選ぶ |
| [REEL 2025](https://rebuildup.dev/portfolio/reel-2025) 390 | [位置と隣の作品](covers/list/matched/card-reel-2025-390.png) | [位置と隣の作品](covers/list/paired/card-reel-2025-390.png) | 絵なし、題で選ぶ |
| [NullOto ソフトウェア型ノイズキャンセリングアプリ](https://rebuildup.dev/portfolio/nulloto) 390 | [位置と隣の作品](covers/list/matched/card-nulloto-390.png) | [位置と隣の作品](covers/list/paired/card-nulloto-390.png) | 全体を枠に収める |
| [宇部高専祭2025 エンディング](https://rebuildup.dev/portfolio/kosen-fes2025-ending) 390 | [位置と隣の作品](covers/list/matched/card-kosen-fes2025-ending-390.png) | [位置と隣の作品](covers/list/paired/card-kosen-fes2025-ending-390.png) | 全体を枠に収める |
| [蝶羽ヘレナ 様 - 革命道中](https://rebuildup.dev/portfolio/kakumei) 390 | [位置と隣の作品](covers/list/matched/card-kakumei-390.png) | [位置と隣の作品](covers/list/paired/card-kakumei-390.png) | 全体を枠に収める |
| [ひよりひよこ 様 - アエギス 第零楽章「焔」](https://rebuildup.dev/portfolio/homura) 390 | [位置と隣の作品](covers/list/matched/card-homura-390.png) | [位置と隣の作品](covers/list/paired/card-homura-390.png) | 全体を枠に収める |
| [FlashBeatテーマ曲(BGM)](https://rebuildup.dev/portfolio/flashbeat-bgm) 390 | [位置と隣の作品](covers/list/matched/card-flashbeat-bgm-390.png) | [位置と隣の作品](covers/list/paired/card-flashbeat-bgm-390.png) | 絵なし、題で選ぶ |
| [ac-test](https://rebuildup.dev/portfolio/ac-test) 1280 | [位置と隣の作品](covers/list/matched/card-ac-test-1280.png) | [位置と隣の作品](covers/list/paired/card-ac-test-1280.png) | 全体を枠に収める |
| [React Compiler Marker CLI](https://rebuildup.dev/portfolio/react-compiler-marker-cli) 1280 | [位置と隣の作品](covers/list/matched/card-react-compiler-marker-cli-1280.png) | [位置と隣の作品](covers/list/paired/card-react-compiler-marker-cli-1280.png) | 全体を枠に収める |
| [ido-bata-server-bot](https://rebuildup.dev/portfolio/ido-bata-server-bot) 1280 | [位置と隣の作品](covers/list/matched/card-ido-bata-server-bot-1280.png) | [位置と隣の作品](covers/list/paired/card-ido-bata-server-bot-1280.png) | 絵なし、題で選ぶ |
| [REEL 2025](https://rebuildup.dev/portfolio/reel-2025) 1280 | [位置と隣の作品](covers/list/matched/card-reel-2025-1280.png) | [位置と隣の作品](covers/list/paired/card-reel-2025-1280.png) | 絵なし、題で選ぶ |
| [NullOto ソフトウェア型ノイズキャンセリングアプリ](https://rebuildup.dev/portfolio/nulloto) 1280 | [位置と隣の作品](covers/list/matched/card-nulloto-1280.png) | [位置と隣の作品](covers/list/paired/card-nulloto-1280.png) | 全体を枠に収める |
| [宇部高専祭2025 エンディング](https://rebuildup.dev/portfolio/kosen-fes2025-ending) 1280 | [位置と隣の作品](covers/list/matched/card-kosen-fes2025-ending-1280.png) | [位置と隣の作品](covers/list/paired/card-kosen-fes2025-ending-1280.png) | 全体を枠に収める |
| [蝶羽ヘレナ 様 - 革命道中](https://rebuildup.dev/portfolio/kakumei) 1280 | [位置と隣の作品](covers/list/matched/card-kakumei-1280.png) | [位置と隣の作品](covers/list/paired/card-kakumei-1280.png) | 全体を枠に収める |
| [ひよりひよこ 様 - アエギス 第零楽章「焔」](https://rebuildup.dev/portfolio/homura) 1280 | [位置と隣の作品](covers/list/matched/card-homura-1280.png) | [位置と隣の作品](covers/list/paired/card-homura-1280.png) | 全体を枠に収める |
| [FlashBeatテーマ曲(BGM)](https://rebuildup.dev/portfolio/flashbeat-bgm) 1280 | [位置と隣の作品](covers/list/matched/card-flashbeat-bgm-1280.png) | [位置と隣の作品](covers/list/paired/card-flashbeat-bgm-1280.png) | 絵なし、題で選ぶ |

一覧の本番は、先に公開 URL で取得したファイルを同じリクエストに返した再現です。390 はフォントの応答待ちで撮影が止まったため、本番と同一コミット内容のフォントも固定して再撮影。通信速度の比較には使いません。合成版のコードは cdd7076b655fe6930c233aef67f05d4c0e1ced5b。表紙の変更と #1667 の配置変更が重なります。詳細の単独比較と分けて扱います。

### 全作品の確認記録

公開中の詳細とローカル候補の74件で題名と slug が対応し、候補の41件で画像と共有先が一致、画像のない33件は既定カードです。実画像を替えたのは homura、icon-tegaki-anime、nulloto。共有画像の変更はこれに baramoji、foldlayers、rgbdelay が加わります。後者3件は作品画像があるのに代替テキストの欠落で共通画像へ戻っていました。説明の変更はレンダリング結果で 26件。

空欄だけを探す検査は、別のフレーム名を残した seishun を通しました。公開中の末尾は 74957.png でも説明は 18304.png。異なる画像に前の説明を転記せず、実際の画像で人物と文字が重なる場面を確認し、作品と対象画像の組の検査を追加しました。[選定と説明の検査](https://github.com/rebuildup/my-web-2026/blob/59d97edb6a69c29fd6ec8bdf37aefaffafc9e1e7/src/portfolio/data/cover-curation.test.ts)。

| 本番詳細 | 本番の表紙 | 候補の表紙 | 共有画像 | 変更した説明 |
| --- | --- | --- | --- | --- |
| [ac-test](https://rebuildup.dev/portfolio/ac-test) | [元の画像](https://rebuildup.dev/media/portfolio/notion/68e61e9cf17c3fcb8ff07619dd26f95fcd11001f81186ad78b298b50637c9c31.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/68e61e9cf17c3fcb8ff07619dd26f95fcd11001f81186ad78b298b50637c9c31.png) | 一致 | — |
| [ae-a8n](https://rebuildup.dev/portfolio/ae-a8n) | [元の画像](https://rebuildup.dev/media/portfolio/notion/1dc734dfc20c55bf722656438ed3697b115d4cc440b359395e856c4b4a0136cb.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/1dc734dfc20c55bf722656438ed3697b115d4cc440b359395e856c4b4a0136cb.png) | 一致 | — |
| [ae-devtools](https://rebuildup.dev/portfolio/ae-devtools) | [元の画像](https://rebuildup.dev/media/portfolio/notion/e81fac0f45167a8eae1bd6ef4b411e437a8659099df47a4b14beb6794cecaeeb.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/e81fac0f45167a8eae1bd6ef4b411e437a8659099df47a4b14beb6794cecaeeb.png) | 一致 | — |
| [ae-test](https://rebuildup.dev/portfolio/ae-test) | [元の画像](https://rebuildup.dev/media/portfolio/notion/9c46e80c73976cf043c109e55cd25f15ab25b4bf1c54b5701111f927ace2fac0.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/9c46e80c73976cf043c109e55cd25f15ab25b4bf1c54b5701111f927ace2fac0.png) | 一致 | — |
| [Alice in 冷凍庫 文字pv](https://rebuildup.dev/portfolio/alice) | — | — | 既定 | — |
| [Aulymo](https://rebuildup.dev/portfolio/aulymo-v01) | [元の画像](https://rebuildup.dev/media/portfolio/aulymo-v01/aulymo-v01-maxres.jpg) | [同じ](https://rebuildup.dev/media/portfolio/aulymo-v01/aulymo-v01-maxres.jpg) | 一致 | — |
| [Aeスクリプト Aulymo](https://rebuildup.dev/portfolio/aulymo-v02) | [元の画像](https://rebuildup.dev/media/portfolio/aulymo-v02/aulymo-v02-maxres.jpg) | [同じ](https://rebuildup.dev/media/portfolio/aulymo-v02/aulymo-v02-maxres.jpg) | 一致 | — |
| [Aeスクリプト Aulymo_v03](https://rebuildup.dev/portfolio/aulymo-v03) | — | — | 既定 | — |
| [煤夜 様 - わたし晩餐会](https://rebuildup.dev/portfolio/bansankai) | [元の画像](https://rebuildup.dev/media/portfolio/bansankai/bansankai/media_1762425899069_vg3qtaccj-vlcsnap-2025-08-13-21h49m26s292.png) | [同じ](https://rebuildup.dev/media/portfolio/bansankai/bansankai/media_1762425899069_vg3qtaccj-vlcsnap-2025-08-13-21h49m26s292.png) | 一致 | 人物のイラストに白い歌詞と赤青の輪郭が重なる「わたし晩餐会」の一場面 |
| [Ae書式維持文字分解スクリプトBaraMoji](https://rebuildup.dev/portfolio/baramoji) | [元の画像](https://rebuildup.dev/media/portfolio/notion/02f697a76206301d45912dcc363ea97274928076d2ba0be2f759f4bc1c0d4674.jpg) | [同じ](https://rebuildup.dev/media/portfolio/notion/02f697a76206301d45912dcc363ea97274928076d2ba0be2f759f4bc1c0d4674.jpg) | 一致へ修正 | BaraMoji の使用例。白い「文字分解」の「分」だけを赤くし、上下に書式の異なる文字を並べた図 |
| [青と白のデザイン](https://rebuildup.dev/portfolio/blue-white-design) | [元の画像](https://rebuildup.dev/media/portfolio/blue-white-design/blue-white-design/media_1762423994805_n30y22jcq-Web-1920-2.png) | [同じ](https://rebuildup.dev/media/portfolio/blue-white-design/blue-white-design/media_1762423994805_n30y22jcq-Web-1920-2.png) | 一致 | 青と白のウェブページ。左右の縦書きの間に三つの説明とボタンが並ぶ |
| [Ae縁取りエフェクト Border](https://rebuildup.dev/portfolio/border) | — | — | 既定 | — |
| [コンピュータ部パンフレットデザイン](https://rebuildup.dev/portfolio/cclub-brochure-2024) | [元の画像](https://rebuildup.dev/media/portfolio/cclub-brochure-2024/cclub-brochure-2024/media_1762423825888_psco21q4m-80.jpg) | [同じ](https://rebuildup.dev/media/portfolio/cclub-brochure-2024/cclub-brochure-2024/media_1762423825888_psco21q4m-80.jpg) | 一致 | 黒と水色のコンピュータ部案内。部名、活動紹介、二次元コードの順に並ぶ |
| [コンピュータ部 勧誘チラシ](https://rebuildup.dev/portfolio/cclub-brochure-2025) | [元の画像](https://rebuildup.dev/media/portfolio/cclub-brochure-2025/cclub-brochure-2025/media_1762425193475_faerrdqzx-20250325_conpu.jpg) | [同じ](https://rebuildup.dev/media/portfolio/cclub-brochure-2025/cclub-brochure-2025/media_1762425193475_faerrdqzx-20250325_conpu.jpg) | 一致 | 黒い背景に白と青の「コンピュータ部」の文字を置いた縦長の案内 |
| [三途くお 様「CH4NGE/Giga」](https://rebuildup.dev/portfolio/ch4nge) | [元の画像](https://rebuildup.dev/media/portfolio/ch4nge/ch4nge/media_1762429732774_ce9yc2jjm-vlcsnap-2025-11-06-20h46m32s605.png) | [同じ](https://rebuildup.dev/media/portfolio/ch4nge/ch4nge/media_1762429732774_ce9yc2jjm-vlcsnap-2025-11-06-20h46m32s605.png) | 一致 | CH4NGE の縦長映像。数字を背景に、人物が正面を向いた場面 |
| [コードタイプ風映像素材](https://rebuildup.dev/portfolio/code-type) | — | — | 既定 | — |
| [デザイン練習 #001](https://rebuildup.dev/portfolio/design-001) | [元の画像](https://rebuildup.dev/media/portfolio/design-001/design-001/media_1762425264732_k4m55o9jj-20250412_tekuse.jpg) | [同じ](https://rebuildup.dev/media/portfolio/design-001/design-001/media_1762425264732_k4m55o9jj-20250412_tekuse.jpg) | 一致 | 青地の「夜」に白い線と小さな英字を重ねたグラフィック |
| [どうにかなっちゃいそう 文字pv](https://rebuildup.dev/portfolio/dounika) | — | — | 既定 | — |
| [FlashBeat](https://rebuildup.dev/portfolio/flashbeat) | — | — | 既定 | — |
| [FlashBeatテーマ曲(BGM)](https://rebuildup.dev/portfolio/flashbeat-bgm) | — | — | 既定 | — |
| [FlashBeatオープニング](https://rebuildup.dev/portfolio/flashbeat-op) | — | — | 既定 | — |
| [FlashBeat v0.2](https://rebuildup.dev/portfolio/flashbeat-v02) | [元の画像](https://rebuildup.dev/media/portfolio/notion/61836368d33dc5629189078464fbd133e5160ad6136d55b2e300bec975ba1638.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/61836368d33dc5629189078464fbd133e5160ad6136d55b2e300bec975ba1638.png) | 一致 | — |
| [Aeプラグイン FoldLayers](https://rebuildup.dev/portfolio/foldlayers) | [元の画像](https://rebuildup.dev/media/portfolio/notion/f14bb0cd2cfc822a5b9a962689c13e74bebd412b7d74d4a7360e3e07edf1ed5f.jpg) | [同じ](https://rebuildup.dev/media/portfolio/notion/f14bb0cd2cfc822a5b9a962689c13e74bebd412b7d74d4a7360e3e07edf1ed5f.jpg) | 一致へ修正 | 黒いレイヤーの図に白い FOLD LAYERS の文字と After Effects のマーク |
| [herdr-plugins](https://rebuildup.dev/portfolio/herdr-plugins) | [元の画像](https://rebuildup.dev/media/portfolio/notion/5ea6bf6dce15d5f20f8f3277eac3526fb500736a797fec32e86b1d818425ed5d.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/5ea6bf6dce15d5f20f8f3277eac3526fb500736a797fec32e86b1d818425ed5d.png) | 一致 | — |
| [herdr-t3](https://rebuildup.dev/portfolio/herdr-t3) | [元の画像](https://rebuildup.dev/media/portfolio/notion/b321f77bd1686f8310112ed1b45ace91b2348292b29e15fdc9ba9a183f53c0d3.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/b321f77bd1686f8310112ed1b45ace91b2348292b29e15fdc9ba9a183f53c0d3.png) | 一致 | — |
| [ひよりひよこ 様 - アエギス 第零楽章「焔」](https://rebuildup.dev/portfolio/homura) | [元の画像](https://rebuildup.dev/media/portfolio/homura/homura/media_1763979365296_rd5fl2mhf-videoframe_22232.png) | [差替え](https://rebuildup.dev/media/portfolio/homura/homura/media_1763979419960_eivupgusy-videoframe_105087.png) | 一致へ修正 | 「焔」の映像で、手を伸ばす人物と大きな白い文字が重なる場面 |
| [フラフープハレーション 文字pv](https://rebuildup.dev/portfolio/hurahu) | — | — | 既定 | — |
| [アイコン 手書きアニメーション](https://rebuildup.dev/portfolio/icon-tegaki-anime) | [元の画像](https://rebuildup.dev/media/portfolio/icon-tegaki-anime/icon-tegaki-anime/media_1786783446233_a4460f179e314d3fae4fd0ffc319fd9e-20260408_gif.gif) | [差替え](https://rebuildup.dev/media/portfolio/icon-tegaki-anime/icon-tegaki-anime/media_1786783559048_ef5bf2448f3c495f84a2425e9110175e-20260408_gif_30ms_103.png) | 一致へ修正 | 黄色い背景に、黒い線で描いた目のあるキャラクター |
| [ido-bata-server-bot](https://rebuildup.dev/portfolio/ido-bata-server-bot) | — | — | 既定 | — |
| [ido-bata Website](https://rebuildup.dev/portfolio/ido-bata-website) | [元の画像](https://rebuildup.dev/media/portfolio/notion/93757a59d3a272fab5060fab666fac3f96a053b8e998d54330717831ffa23715.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/93757a59d3a272fab5060fab666fac3f96a053b8e998d54330717831ffa23715.png) | 一致 | — |
| [忙しい人のための作文エディター 試作](https://rebuildup.dev/portfolio/isogasii-demo) | — | — | 既定 | — |
| [忙しい人のための作文エディター 完成版](https://rebuildup.dev/portfolio/isogasii-editor) | — | — | 既定 | — |
| [【二次創作】花弁、それにまつわる音声 文字pv](https://rebuildup.dev/portfolio/kaben) | — | — | 既定 | — |
| [蝶羽ヘレナ 様 - 革命道中](https://rebuildup.dev/portfolio/kakumei) | [元の画像](https://rebuildup.dev/media/portfolio/kakumei/kakumei/media_1763977937881_onb6tcnh5-videoframe_10070.png) | [同じ](https://rebuildup.dev/media/portfolio/kakumei/kakumei/media_1763977937881_onb6tcnh5-videoframe_10070.png) | 一致 | 赤い背景に人物のイラストと「革命」の大きな白い文字 |
| [宇部高専祭ウェブサイト2025](https://rebuildup.dev/portfolio/kosen-fes-2025) | [元の画像](https://rebuildup.dev/media/portfolio/kosen-fes-2025/kosen-fes-2025/media_1762426498159_ye3gp823c-2025-11-06-195051.png) | [同じ](https://rebuildup.dev/media/portfolio/kosen-fes-2025/kosen-fes-2025/media_1762426498159_ye3gp823c-2025-11-06-195051.png) | 一致 | 宇部高専祭のウェブページ。黄色いチケット風の告知とステージの案内 |
| [宇部高専祭2025 エンディング](https://rebuildup.dev/portfolio/kosen-fes2025-ending) | [元の画像](https://rebuildup.dev/media/portfolio/kosen-fes2025-ending/kosen-fes2025-ending/media_1763992067922_j122vo5a7-vlcsnap-2025-11-24-19h38m34s975.png) | [同じ](https://rebuildup.dev/media/portfolio/kosen-fes2025-ending/kosen-fes2025-ending/media_1763992067922_j122vo5a7-vlcsnap-2025-11-24-19h38m34s975.png) | 一致 | 会場の観客を背景に「宇部高専祭」と表示したエンディング映像の一場面 |
| [高専プロコン 非公式pv](https://rebuildup.dev/portfolio/kosen-procon-pv) | — | — | 既定 | — |
| [ラプラスショコラ 二次創作](https://rebuildup.dev/portfolio/lhaplus) | — | — | 既定 | — |
| [【Aeエフェクトプラグイン】LiteGlow](https://rebuildup.dev/portfolio/liteglow) | [元の画像](https://rebuildup.dev/media/portfolio/liteglow/LiteGlow/media_1762439464229_0z1dz7oim-LiteGlow.jpg) | [同じ](https://rebuildup.dev/media/portfolio/liteglow/LiteGlow/media_1762439464229_0z1dz7oim-LiteGlow.jpg) | 一致 | 虹色に光る LiteGlow の文字と正方形の枠 |
| [Looker](https://rebuildup.dev/portfolio/looker) | [元の画像](https://rebuildup.dev/media/portfolio/notion/f875702cfe5dd110c4f8053d888838544994b1085adf9f039069b03c21fc5b20.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/f875702cfe5dd110c4f8053d888838544994b1085adf9f039069b03c21fc5b20.png) | 一致 | — |
| [M5_Clock](https://rebuildup.dev/portfolio/m5-clock) | [元の画像](https://rebuildup.dev/media/portfolio/m5-clock/m5_clock/media_1765813479496_llq9eta0z-IMG_20251205_184639.jpg) | [同じ](https://rebuildup.dev/media/portfolio/m5-clock/m5_clock/media_1765813479496_llq9eta0z-IMG_20251205_184639.jpg) | 一致 | 卓上の小型端末に時刻 18:46 と日付を表示したデジタル時計 |
| [まわる世界 文字pv](https://rebuildup.dev/portfolio/mawaru) | — | — | 既定 | — |
| [冥界 二次創作pv](https://rebuildup.dev/portfolio/meikai) | — | — | 既定 | — |
| [盲目の怪物 文字pv](https://rebuildup.dev/portfolio/moumoku) | — | — | 既定 | — |
| [MultiSlicer](https://rebuildup.dev/portfolio/multislicer) | [元の画像](https://rebuildup.dev/media/portfolio/multislicer/MultiSlicer/media_1762437621694_rw8hkaw04-20250503_multi.jpg) | [同じ](https://rebuildup.dev/media/portfolio/multislicer/MultiSlicer/media_1762437621694_rw8hkaw04-20250503_multi.jpg) | 一致 | MultiSlicer で青い図を斜めに分割した例。下部にパラメーターを表示 |
| [初めてのBlender](https://rebuildup.dev/portfolio/my-first-blender) | — | — | 既定 | — |
| [SNSアイコン](https://rebuildup.dev/portfolio/my-sns-icon) | [元の画像](https://rebuildup.dev/media/portfolio/my-sns-icon/my-sns-icon/media_1786783411535_a6d6b3e2749049a491c962904afe6d05-sns-icon.png) | [同じ](https://rebuildup.dev/media/portfolio/my-sns-icon/my-sns-icon/media_1786783411535_a6d6b3e2749049a491c962904afe6d05-sns-icon.png) | 一致 | 黄色いキャラクターの白と黒の目を左右非対称に描いたアイコン |
| [my-web-2025](https://rebuildup.dev/portfolio/my-web-2025) | [元の画像](https://rebuildup.dev/media/portfolio/my-web-2025/my-web-2025/media_1765840789387_szhhifcps-2025-12-13-041823.png) | [同じ](https://rebuildup.dev/media/portfolio/my-web-2025/my-web-2025/media_1765840789387_szhhifcps-2025-12-13-041823.png) | 一致 | 旧サイトのトップページ。黒地に yusuke-kim.com と四つの入口 |
| [my-web-2026](https://rebuildup.dev/portfolio/my-web-2026) | [元の画像](https://rebuildup.dev/media/portfolio/notion/d7c8151474afb4b7b15c96b0a37602db22cb88b521452765e5ea4f366b03f96d.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/d7c8151474afb4b7b15c96b0a37602db22cb88b521452765e5ea4f366b03f96d.png) | 一致 | — |
| [熱異常 テキストモーション](https://rebuildup.dev/portfolio/netu) | — | — | 既定 | — |
| [NullOto ソフトウェア型ノイズキャンセリングアプリ](https://rebuildup.dev/portfolio/nulloto) | [元の画像](https://rebuildup.dev/media/portfolio/nulloto/NullOto/media_1763992021441_gqoz0974e-vlcsnap-2025-11-24-19h38m34s975.png) | [差替え](https://rebuildup.dev/media/portfolio/nulloto/NullOto/media_1763992036391_huawvw3hr-app10032_pages-to-jpg-0001.jpg) | 一致へ修正 | Null-Oto の作品名とアプリの紹介資料の表紙 |
| [ONESELF 二次創作](https://rebuildup.dev/portfolio/oneself) | — | — | 既定 | — |
| [大雨警報発令中](https://rebuildup.dev/portfolio/ooame) | — | — | 既定 | — |
| [pomodoroom](https://rebuildup.dev/portfolio/pomodoroom) | [元の画像](https://rebuildup.dev/media/portfolio/pomodoroom/pomodoroom/media_1765813362107_zlcvwradb-image.png) | [同じ](https://rebuildup.dev/media/portfolio/pomodoroom/pomodoroom/media_1765813362107_zlcvwradb-image.png) | 一致 | 残り時間 02:01 の円形タイマーを中心に、色違いの付箋を配置した画面 |
| [三途くお 様「プロポーズ/可不」](https://rebuildup.dev/portfolio/propose) | [元の画像](https://rebuildup.dev/media/portfolio/propose/propose/media_1762429544596_aa78lp7qm-vlcsnap-2025-11-06-20h45m24s212.png) | [同じ](https://rebuildup.dev/media/portfolio/propose/propose/media_1762429544596_aa78lp7qm-vlcsnap-2025-11-06-20h45m24s212.png) | 一致 | 暗い背景の中で、細い線が重なる人物を描いた縦長の映像 |
| [タイピングゲーム ProtoType](https://rebuildup.dev/portfolio/prototype) | — | — | 既定 | — |
| [ProtoType パンフレット](https://rebuildup.dev/portfolio/prototype-brochure) | [元の画像](https://rebuildup.dev/media/portfolio/prototype-brochure/ProtoType-brochure/media_1762424793582_ajjov4mxn-20250311_com_pan.jpg) | [同じ](https://rebuildup.dev/media/portfolio/prototype-brochure/ProtoType-brochure/media_1762424793582_ajjov4mxn-20250311_com_pan.jpg) | 一致 | ゲーム ProtoType の赤と白の冊子。タイトルを右端に大きく縦に配置 |
| [React Compiler Marker CLI](https://rebuildup.dev/portfolio/react-compiler-marker-cli) | [元の画像](https://rebuildup.dev/media/portfolio/notion/19fcea0e907f897cf8573dba06142bfa76a3a52224e55ce44ae69e934b12831b.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/19fcea0e907f897cf8573dba06142bfa76a3a52224e55ce44ae69e934b12831b.png) | 一致 | — |
| [赤と黒のデザイン](https://rebuildup.dev/portfolio/red-black-design) | — | — | 既定 | — |
| [reel 2024](https://rebuildup.dev/portfolio/reel-2024) | [元の画像](https://rebuildup.dev/media/portfolio/reel-2024/reel-2024/media_1762438252825_7bedcfuin-videoframe_123850.png) | [同じ](https://rebuildup.dev/media/portfolio/reel-2024/reel-2024/media_1762438252825_7bedcfuin-videoframe_123850.png) | 一致 | 白地に白黒の人物と「我々の戦いが」の文字を重ねた映像の一場面 |
| [REEL 2025](https://rebuildup.dev/portfolio/reel-2025) | — | — | 既定 | — |
| [Aeエフェクトプラグイン RGBDelay](https://rebuildup.dev/portfolio/rgbdelay) | [元の画像](https://rebuildup.dev/media/portfolio/notion/cb630f6aea10591a87a814b8d08c5125d4da9ede890767d6a878c997b6b743c6.jpg) | [同じ](https://rebuildup.dev/media/portfolio/notion/cb630f6aea10591a87a814b8d08c5125d4da9ede890767d6a878c997b6b743c6.jpg) | 一致へ修正 | RGBDelay の文字と円の輪郭が赤、緑、青にずれて見える効果の例 |
| [青春コンプレックス / darupoi様](https://rebuildup.dev/portfolio/seishun) | [元の画像](https://rebuildup.dev/media/portfolio/seishun/seishun/media_1786783808944_48aa5e03b9984b0fb1250fcd6afb475d-videoframe_74957.png) | [同じ](https://rebuildup.dev/media/portfolio/seishun/seishun/media_1786783808944_48aa5e03b9984b0fb1250fcd6afb475d-videoframe_74957.png) | 一致 | 人物のイラストを横切る帯に日本語と韓国語の歌詞が重なる場面 |
| [Aeエフェクトプラグイン sep_color](https://rebuildup.dev/portfolio/sep-color) | — | — | 既定 | — |
| [シンカンセンスゴイカタイアイス p5js練習](https://rebuildup.dev/portfolio/shinkansen) | — | — | 既定 | — |
| [Aeエフェクトプラグイン Stretch](https://rebuildup.dev/portfolio/stretch-v01) | — | — | 既定 | — |
| [Aeエフェクトプラグイン Stretch v2](https://rebuildup.dev/portfolio/stretch-v02) | — | — | 既定 | — |
| [手書きアニメーション](https://rebuildup.dev/portfolio/tegaki-anime) | [元の画像](https://rebuildup.dev/media/portfolio/tegaki-anime/tegaki-anime/media_1762425108589_cchdggu62-vlcsnap-2025-07-30-10h28m02s858.png) | [同じ](https://rebuildup.dev/media/portfolio/tegaki-anime/tegaki-anime/media_1762425108589_cchdggu62-vlcsnap-2025-07-30-10h28m02s858.png) | 一致 | 白地の中心から青い線が放射状に広がる手書きアニメの一場面 |
| [darupoi 様 - Tokimeki](https://rebuildup.dev/portfolio/tokimeki) | — | — | 既定 | — |
| [ty-plus](https://rebuildup.dev/portfolio/ty-plus) | [元の画像](https://rebuildup.dev/media/portfolio/notion/0da042a6acf1715bd43738a3232592f4db024acf90619ffbaa4d9bc42738e50a.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/0da042a6acf1715bd43738a3232592f4db024acf90619ffbaa4d9bc42738e50a.png) | 一致 | — |
| [宇部高専キャンパスマップ](https://rebuildup.dev/portfolio/ube-kosen-map) | [元の画像](https://rebuildup.dev/media/portfolio/notion/0b8ca6a5e6cebf79c5f57e05ed65cccbfe29c8e2aafe9faa5aaaaf3d318c3992.png) | [同じ](https://rebuildup.dev/media/portfolio/notion/0b8ca6a5e6cebf79c5f57e05ed65cccbfe29c8e2aafe9faa5aaaaf3d318c3992.png) | 一致 | — |
| [動いたっ！ イラストアニメーション](https://rebuildup.dev/portfolio/ugoita) | — | — | 既定 | — |
| [嘘と未来 文字pv](https://rebuildup.dev/portfolio/usoto) | — | — | 既定 | — |
| [【二次創作】雪糅 文字pv](https://rebuildup.dev/portfolio/yukikate) | — | — | 既定 | — |

URL は公開中のメディアを参照するため更新され得ます。確認時点の NullOto と高専祭エンディングは異なる URL から同一ファイル（SHA-256 fd072c6486ff3b18a89cae156220c058eb9b3bcb7a5f3e8a5e667b99fecffc72）。採用した資料の先頭は f8fd158f2b84b41f5e01f8e76f57d928b3e975c23ccd5fce0d95ddaada79fd46。

### 更新や取り消しでも別の作品を巻き込まないか

- 生成ツールは古いパスのため照合自体が始まりませんでした。公開集合と [既存のマニフェスト](https://github.com/rebuildup/my-web-2026/blob/59d97edb6a69c29fd6ec8bdf37aefaffafc9e1e7/src/http/github-profile/works/manifest.json) を使うよう修正し、pnpm run profile:works:check で5点の生成結果を既存ファイルと照合。取得失敗時に既存の絵を削除しない例も通過しました。
- 本番の変更と分離した [修復手順](https://github.com/rebuildup/my-web-2026/blob/59d97edb6a69c29fd6ec8bdf37aefaffafc9e1e7/docs/runbook/data/portfolio-d1-repair.md)。[ce3f0f7762](https://github.com/rebuildup/my-web-2026/commit/ce3f0f7762aea7bf47e9633fe581daadbdba015d) では既存の75件が通っても、途中の0行更新で前半の変更だけ残る条件がありました。同じトランザクションで件数を検証するよう変更。さらに作品 ID の更新を許す計画の反例を追加し、表紙用には is_cover と display_order に限定しました。SQLite を含む110件と、隔離したローカル D1 で実行した23バッチで、正常変更・復元、途中競合、最終行の競合による先行変更の取消、復元前の別更新の保護を確認しました。
- [CI の再検査](https://github.com/rebuildup/my-web-2026/actions/runs/52039597896) と [もう一方の検査](https://github.com/rebuildup/my-web-2026/actions/runs/52039593606) は通過。未確認の権利が表示される作品の個別許諾や、本番のデータ更新の許可を意味しません。

### 未解消

説明の更新先は [リポジトリの公開用スナップショット](https://github.com/rebuildup/my-web-2026/blob/59d97edb6a69c29fd6ec8bdf37aefaffafc9e1e7/src/portfolio/notion/snapshot.json)。Notion は編集していないため次回同期時に再確認を要します。D1 と R2 の本番書込み、配備、配備後の再訪は未実施です。作品詳細の匿名リンク、外部プレイヤーの開始条件と空白、配信先での取得や鑑賞はこの判定に含めません。
