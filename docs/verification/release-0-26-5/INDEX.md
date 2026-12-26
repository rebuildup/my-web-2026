# 公開ページの第一便　共通幅とリアクション

[本人・ショップの行き先と原画像](IDENTITY.md) ／ [配信 HTML の外部リンク全件と確認範囲](OUTBOUND.md)

**判定訂正**　[監督指示](https://github.com/rebuildup/my-web-2026/issues/1551#issuecomment-8098820384) により幅・列数での改善判定を撤回。スクロール前、同意未選択、高さ900で題名・固有画像・種類が揃う通常作品は PC 1280 と 1440 で本番3件から #1658 の0件へ後退。390では0件のまま。端が見えるだけの旧集計は使用しない。[空状態・失敗通知と共有の重なり](https://github.com/rebuildup/my-web-2026/pull/1737#issuecomment-8098847774) も未解消です。

[ヘッダー・操作・履歴の画像と確認結果（#1660）](NAVIGATION.md) では、このページ末尾の自己紹介の重なりを修正した状態も確認できます。

[監督指示](https://github.com/rebuildup/my-web-2026/issues/1551#issuecomment-8094002221) に対する [#1658](https://github.com/rebuildup/my-web-2026/pull/1658) の確認用画像。実装へ統合しない証跡用の枝に置きます。

- 本番は [rebuildup.dev](https://rebuildup.dev/)、撮影時の main は [87445e846f](https://github.com/rebuildup/my-web-2026/commit/87445e846f666e0f57e0bd334a3810e255800136)。
- 候補は [847413f9aa3fc08a14556093c942b4ba97e08921](https://github.com/rebuildup/my-web-2026/commit/847413f9aa3fc08a14556093c942b4ba97e08921)。通常ビルドと読み取り専用ビルドの assets と bundle は全ファイル一致。下層5面は production-readonly で実データを読み、ブラウザからの変更リクエストを遮断しました。
- Home では本番 API が利用者キー単位で数え、開発時の読み取り専用クエリは全キーを合算するため、表示件数が一致しません。比較画像は通常ビルドに、本番に表示された反応8種類の件数を検証用 DB で再現し、閲覧数の初期値も表示に合わせました。GitHub 欄の動的画像4点は本番公開 API の同じパスとクエリから取得した元データで描画しました。画像の加工や画面の差し替えはありません。
- #1254 の統計は受信済みの一部データです。撮影時の失敗を正常扱いにせず、公開時の確認は保留します。
- Chromium、幅 1280 / 1440 / 390、高さ 900 CSS px、等倍、明色、日本語、解析の同意前。390 はタッチを有効にしました。フォントと遅延画像の読込を確認し、表示領域とページ全体を撮影しました。撮影日は12月26日～27日（日本時間）。時刻とアニメーションの進み方は撮影ごとに変わります。
- 見出しと反応の位置を調べるための親 PR の比較です。#1660 の固定ヘッダー、後続の作品一覧・連絡先などの再設計、公開時の凍結ビルド、配備後確認は別判定です。

## 本番と候補を同じ幅で見る

| 幅 | ページ | 本番 | 候補 |
| --- | --- | --- | --- |
| 1280 | Home | [上端](width/home/production/1280-top.png) · [末尾](width/home/production/1280-foot.png) · [全体](width/home/production/1280-page.png) | [上端](width/home/candidate/1280-top.png) · [末尾](width/home/candidate/1280-foot.png) · [全体](width/home/candidate/1280-page.png) |
| 1280 | 作品一覧 | [上端](width/portfolio/production/1280-top.png) · [末尾](width/portfolio/production/1280-foot.png) · [全体](width/portfolio/production/1280-page.png) | [上端](width/portfolio/candidate/1280-top.png) · [末尾](width/portfolio/candidate/1280-foot.png) · [全体](width/portfolio/candidate/1280-page.png) |
| 1280 | 連絡先 | [上端](width/contact/production/1280-top.png) · [末尾](width/contact/production/1280-foot.png) · [全体](width/contact/production/1280-page.png) | [上端](width/contact/candidate/1280-top.png) · [末尾](width/contact/candidate/1280-foot.png) · [全体](width/contact/candidate/1280-page.png) |
| 1280 | ツール | [上端](width/tools/production/1280-top.png) · [末尾](width/tools/production/1280-foot.png) · [全体](width/tools/production/1280-page.png) | [上端](width/tools/candidate/1280-top.png) · [末尾](width/tools/candidate/1280-foot.png) · [全体](width/tools/candidate/1280-page.png) |
| 1280 | dotfiles | [上端](width/dotfiles/production/1280-top.png) · [末尾](width/dotfiles/production/1280-foot.png) · [全体](width/dotfiles/production/1280-page.png) | [上端](width/dotfiles/candidate/1280-top.png) · [末尾](width/dotfiles/candidate/1280-foot.png) · [全体](width/dotfiles/candidate/1280-page.png) |
| 1280 | 自己紹介 | [上端](width/about/production/1280-top.png) · [末尾](width/about/production/1280-foot.png) · [全体](width/about/production/1280-page.png) | [上端](width/about/candidate/1280-top.png) · [末尾](width/about/candidate/1280-foot.png) · [全体](width/about/candidate/1280-page.png) |
| 1440 | Home | [上端](width/home/production/1440-top.png) · [末尾](width/home/production/1440-foot.png) · [全体](width/home/production/1440-page.png) | [上端](width/home/candidate/1440-top.png) · [末尾](width/home/candidate/1440-foot.png) · [全体](width/home/candidate/1440-page.png) |
| 1440 | 作品一覧 | [上端](width/portfolio/production/1440-top.png) · [末尾](width/portfolio/production/1440-foot.png) · [全体](width/portfolio/production/1440-page.png) | [上端](width/portfolio/candidate/1440-top.png) · [末尾](width/portfolio/candidate/1440-foot.png) · [全体](width/portfolio/candidate/1440-page.png) |
| 1440 | 連絡先 | [上端](width/contact/production/1440-top.png) · [末尾](width/contact/production/1440-foot.png) · [全体](width/contact/production/1440-page.png) | [上端](width/contact/candidate/1440-top.png) · [末尾](width/contact/candidate/1440-foot.png) · [全体](width/contact/candidate/1440-page.png) |
| 1440 | ツール | [上端](width/tools/production/1440-top.png) · [末尾](width/tools/production/1440-foot.png) · [全体](width/tools/production/1440-page.png) | [上端](width/tools/candidate/1440-top.png) · [末尾](width/tools/candidate/1440-foot.png) · [全体](width/tools/candidate/1440-page.png) |
| 1440 | dotfiles | [上端](width/dotfiles/production/1440-top.png) · [末尾](width/dotfiles/production/1440-foot.png) · [全体](width/dotfiles/production/1440-page.png) | [上端](width/dotfiles/candidate/1440-top.png) · [末尾](width/dotfiles/candidate/1440-foot.png) · [全体](width/dotfiles/candidate/1440-page.png) |
| 1440 | 自己紹介 | [上端](width/about/production/1440-top.png) · [末尾](width/about/production/1440-foot.png) · [全体](width/about/production/1440-page.png) | [上端](width/about/candidate/1440-top.png) · [末尾](width/about/candidate/1440-foot.png) · [全体](width/about/candidate/1440-page.png) |
| 390 | Home | [上端](width/home/production/390-top.png) · [末尾](width/home/production/390-foot.png) · [全体](width/home/production/390-page.png) | [上端](width/home/candidate/390-top.png) · [末尾](width/home/candidate/390-foot.png) · [全体](width/home/candidate/390-page.png) |
| 390 | 作品一覧 | [上端](width/portfolio/production/390-top.png) · [末尾](width/portfolio/production/390-foot.png) · [全体](width/portfolio/production/390-page.png) | [上端](width/portfolio/candidate/390-top.png) · [末尾](width/portfolio/candidate/390-foot.png) · [全体](width/portfolio/candidate/390-page.png) |
| 390 | 連絡先 | [上端](width/contact/production/390-top.png) · [末尾](width/contact/production/390-foot.png) · [全体](width/contact/production/390-page.png) | [上端](width/contact/candidate/390-top.png) · [末尾](width/contact/candidate/390-foot.png) · [全体](width/contact/candidate/390-page.png) |
| 390 | ツール | [上端](width/tools/production/390-top.png) · [末尾](width/tools/production/390-foot.png) · [全体](width/tools/production/390-page.png) | [上端](width/tools/candidate/390-top.png) · [末尾](width/tools/candidate/390-foot.png) · [全体](width/tools/candidate/390-page.png) |
| 390 | dotfiles | [上端](width/dotfiles/production/390-top.png) · [末尾](width/dotfiles/production/390-foot.png) · [全体](width/dotfiles/production/390-page.png) | [上端](width/dotfiles/candidate/390-top.png) · [末尾](width/dotfiles/candidate/390-foot.png) · [全体](width/dotfiles/candidate/390-page.png) |
| 390 | 自己紹介 | [上端](width/about/production/390-top.png) · [末尾](width/about/production/390-foot.png) · [全体](width/about/production/390-page.png) | [上端](width/about/candidate/390-top.png) · [末尾](width/about/candidate/390-foot.png) · [全体](width/about/candidate/390-page.png) |

## 左右端と一覧密度

本文左右端 / 反応左右端 / 反応幅 / ページ先頭からの反応上端 / 反応欄の高さ（CSS px）。本文は Home の GitHub 欄、下層の主見出しを置く枠の左右パディングを除いた値です。反応は内側余白を含む外枠を測定しました。反応欄は各ページ本文の後に1つあり、内側余白は上下左右とも24pxです。ページの長さと反応の折返しで縦位置と高さは変わります。

一覧は幅 / 列数 / 初期表示数。作品の先頭にある注目枠3件を除き、同意欄より上にカードが見える数です。390px の作品一覧は最初のカード上端と同意欄の境界が同じ787pxのため0件としました。768px は候補側の追加検証です。

| 幅 | ページ | 本番 | 候補 | 反応の種類 | 候補の一覧 |
| --- | --- | --- | --- | --- | --- |
| 1280 | Home | 240–1040 / 240–1040 / 800 / 2657 / 138 | 240–1040 / 240–1040 / 800 / 2657 / 138 | 8 | — |
| 1280 | 作品一覧 | 272–1008 / 304–976 / 672 / 1521 / 138 | 240–1040 / 240–1040 / 800 / 1737 / 138 | 1 | 1024 / 3 / 3 |
| 1280 | 連絡先 | 272–1008 / 272–1008 / 736 / 1143 / 138 | 240–1040 / 240–1040 / 800 / 1094 / 138 | 0 | — |
| 1280 | ツール | 272–1008 / 0–1280 / 1280 / 3900 / 138 | 240–1040 / 240–1040 / 800 / 2691 / 138 | 0 | 1024 / 3 / 3 |
| 1280 | dotfiles | 272–1008 / 0–1280 / 1280 / 2620 / 138 | 240–1040 / 240–1040 / 800 / 2624 / 138 | 0 | — |
| 1280 | 自己紹介 | 272–1008 / 272–1008 / 736 / 6422 / 138 | 240–1040 / 240–1040 / 800 / 6302 / 138 | 0 | — |
| 1440 | Home | 320–1120 / 320–1120 / 800 / 2718 / 138 | 320–1120 / 320–1120 / 800 / 2718 / 138 | 8 | — |
| 1440 | 作品一覧 | 352–1088 / 384–1056 / 672 / 1521 / 138 | 320–1120 / 320–1120 / 800 / 1737 / 138 | 1 | 1024 / 3 / 3 |
| 1440 | 連絡先 | 352–1088 / 352–1088 / 736 / 1143 / 138 | 320–1120 / 320–1120 / 800 / 1094 / 138 | 0 | — |
| 1440 | ツール | 352–1088 / 0–1440 / 1440 / 3900 / 138 | 320–1120 / 320–1120 / 800 / 2691 / 138 | 0 | 1024 / 3 / 3 |
| 1440 | dotfiles | 352–1088 / 0–1440 / 1440 / 2620 / 138 | 320–1120 / 320–1120 / 800 / 2624 / 138 | 0 | — |
| 1440 | 自己紹介 | 352–1088 / 352–1088 / 736 / 6422 / 138 | 320–1120 / 320–1120 / 800 / 6302 / 138 | 0 | — |
| 390 | Home | 16–374 / 16–374 / 358 / 2437 / 267 | 16–374 / 16–374 / 358 / 2437 / 267 | 8 | — |
| 390 | 作品一覧 | 16–374 / 32–358 / 326 / 1971 / 195 | 16–374 / 16–374 / 358 / 1971 / 195 | 1 | 358 / 2 / 0 |
| 390 | 連絡先 | 16–374 / 16–374 / 358 / 1193 / 237 | 16–374 / 16–374 / 358 / 1110 / 237 | 0 | — |
| 390 | ツール | 16–374 / 0–390 / 390 / 7050 / 237 | 16–374 / 16–374 / 358 / 7074 / 237 | 0 | 358 / 1 / 1 |
| 390 | dotfiles | 16–374 / 0–390 / 390 / 3599 / 237 | 16–374 / 16–374 / 358 / 3623 / 237 | 0 | — |
| 390 | 自己紹介 | 16–374 / 16–374 / 358 / 8234 / 237 | 16–374 / 16–374 / 358 / 8234 / 237 | 0 | — |
| 834 | Home | 24–742 / 24–742 / 718 / 2350 / 170 | 24–742 / 24–742 / 718 / 2350 / 170 | 8 | — |
| 834 | 作品一覧 | 41–793 / 65–769 / 704 / 2883 / 138 | 24–742 / 24–742 / 718 / 2797 / 138 | 1 | 718 / 2 / 0 |
| 834 | 連絡先 | 41–793 / 41–793 / 752 / 962 / 138 | 24–742 / 24–742 / 718 / 962 / 138 | 0 | — |
| 834 | ツール | 41–793 / 0–834 / 834 / 4045 / 138 | 24–742 / 24–742 / 718 / 4036 / 138 | 0 | 718 / 2 / 2 |
| 834 | dotfiles | 41–793 / 0–834 / 834 / 2842 / 138 | 24–742 / 24–742 / 718 / 2901 / 138 | 0 | — |
| 834 | 自己紹介 | 24–742 / 24–742 / 718 / 7019 / 138 | 24–742 / 24–742 / 718 / 7019 / 138 | 0 | — |
| 768 | Home | — | 24–676 / 24–676 / 652 / 2214 / 170 | 8 | — |
| 768 | 作品一覧 | — | 24–676 / 24–676 / 652 / 2630 / 138 | 1 | 652 / 2 / 0 |
| 768 | 連絡先 | — | 24–676 / 24–676 / 652 / 962 / 138 | 0 | — |
| 768 | ツール | — | 24–676 / 24–676 / 652 / 4058 / 138 | 0 | 652 / 2 / 2 |
| 768 | dotfiles | — | 24–676 / 24–676 / 652 / 2901 / 138 | 0 | — |
| 768 | 自己紹介 | — | 24–676 / 24–676 / 652 / 7096 / 138 | 0 | — |

## 操作後の画面

変更を伴う検証は同じ表示実装をローカルの検証用 DB とサンプル識別子で動かしました。本番の反応は変更していません。共有先3件のリンクとコピー、追加、再読込、選択状態、取消を6面で確認しました。共有先への投稿は行っていません。各画像は同意を拒否した後の画面です。

| ページ | 対象キー | 操作前の種類 | 1280 | 390 |
| --- | --- | --- | --- | --- |
| Home | home-page | 8 | [追加後](width/home/actions/1280/added.png) [取消後](width/home/actions/1280/removed.png) | [追加後](width/home/actions/390/added.png) [取消後](width/home/actions/390/removed.png) |
| 作品一覧 | portfolio-list | 1 | [追加後](width/portfolio/actions/1280/added.png) | [追加後](width/portfolio/actions/390/added.png) |
| 連絡先 | contact-page | 0 | [追加後](width/contact/actions/1280/added.png) [取消後](width/contact/actions/1280/removed.png) [選択](width/contact/actions/1280/picker.png) [コピー](width/contact/actions/1280/share.png) [英語の通知](width/contact/actions/1280/notice.png) [失敗時](width/contact/actions/1280/failure.png) | [追加後](width/contact/actions/390/added.png) [取消後](width/contact/actions/390/removed.png) [選択](width/contact/actions/390/picker.png) [コピー](width/contact/actions/390/share.png) [英語の通知](width/contact/actions/390/notice.png) [失敗時](width/contact/actions/390/failure.png) |
| ツール | tools-index | 0 | [追加後](width/tools/actions/1280/added.png) | [追加後](width/tools/actions/390/added.png) |
| dotfiles | projects-dotfiles | 0 | [追加後](width/dotfiles/actions/1280/added.png) | [追加後](width/dotfiles/actions/390/added.png) |
| 自己紹介 | about-page | 0 | [追加後](width/about/actions/1280/added.png) | [追加後](width/about/actions/390/added.png) |

Home では8種類が表示された状態で9種類目を追加して取り消せます。連絡先では空の状態からの追加、英語の通知を開く操作、解析設定の再表示と拒否、通信を意図的に失敗させた際の表示も確認しました。

## 確認の範囲

候補の標準幅は全6面で一致。1280 と1440では800px、390では358pxです。PCでは作品とツールの一覧に1024pxを使います。現在の作品一覧はカードが大きくなり、1280で最初に見える通常枠が6件から3件に減ります。4種類の構成とページ送りは #1667 の対象です。連絡先の段組みと重複説明は #1679 の対象です。

この記録は作業者による検証です。監督の画面判断、公開文言の承認、公開判断は含みません。

### スクロール後の自己紹介に関する保留事項

画像の読み込みを確かめるために末尾までスクロールしてから上端に戻ると、390px の自己紹介で目次が残り、メニューに重なります。[本番](width/about/production/390-top.png) と [この親 PR](width/about/candidate/390-top.png) の両方で確認しました。ヘッダーを扱う #1660 で、本文中の配置と、先頭へ戻ったときの退避を検証します。親だけの本番公開は保留です。
