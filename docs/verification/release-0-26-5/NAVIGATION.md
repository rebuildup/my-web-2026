# ヘッダーとページ移動　#1660

[第一便の比較一覧](INDEX.md) · [対象 PR](https://github.com/rebuildup/my-web-2026/pull/1660) · [判定の記録](https://github.com/rebuildup/my-web-2026/issues/1551#issuecomment-8095326956)

## 対象と条件

- 対象は [3656e791e37bd6bb61c8579348b991724abcdb5b](https://github.com/rebuildup/my-web-2026/commit/3656e791e37bd6bb61c8579348b991724abcdb5b)。#1658 統合後の [1d49e8068b9e3c65d3824c0d7cf55d17a4057377](https://github.com/rebuildup/my-web-2026/commit/1d49e8068b9e3c65d3824c0d7cf55d17a4057377) に重ねた場合のファイルも同一（Git tree ad1af1d5c4b9229b4b03571fa1af09407b80d943）。現行本番は前ページの比較元と同じ main 87445e846f。凍結後の判定は別に行います。
- mac で 2026-12-27 JST に Chromium、表示高 900px、倍率 1、明色、ja-JP、解析未選択で撮影。短い画面と文字拡大は下表に別記。画面に個人用の認証情報を含めず、匿名状態で確認しました。
- Worker の通常ビルドと撮影用の読み取り専用ビルドを照合。15 ツールを含む 551 ファイルの静的配信物と Worker コードが一致しました。読み込み先は本番データの参照専用。ブラウザの書き込みを遮断し、作品一覧の公開 74 件と読み込み状態を検査しています。
- Home は上部の内部リンクが対象です。末尾の表示件数は開発用の合算と本番の集計方法が異なるため、ここに載せた Home の上端以外は [親 PR の比較と操作試験](INDEX.md) を参照してください。Home に下層用ナビは追加していません。

## 先頭から移動して戻る

同一タブ内の文書とナビをオブジェクト参照で比較し、メインフレームへの文書リクエストも数えました。マークを見た目だけで推定していません。初回表示後の読み込みは 3 幅とも 0 回。自己紹介から下層間で同一のナビを維持し、1 ページに main と公開ナビは各 1 個です。最後に明示的に再読み込みすると文書を 1 件検出し、ページ内リンクの位置を維持しました。

| 幅 | Home から自己紹介 | スクロールとメニュー | 作品からツールへ | 履歴とページ内リンク |
| --- | --- | --- | --- | --- |
| 1280 | [Home](navigation/actions/1280/about/home.png) · [導線にホバー](navigation/actions/1280/about/home-hover.png) · [自己紹介](navigation/actions/1280/about/about.png) | [4057px 下](navigation/actions/1280/about/deep.png) · [先頭へ復帰](navigation/actions/1280/about/return-top.png) · [ホバー](navigation/actions/1280/about/hover.png) · [離脱](navigation/actions/1280/about/leave.png) · [押下](navigation/actions/1280/about/pressed.png) | [作品一覧](navigation/actions/1280/history/portfolio.png) · [540px 下](navigation/actions/1280/history/scrolled.png) · [ツール](navigation/actions/1280/history/tools.png) | [戻る 540px](navigation/actions/1280/history/back.png) · [進む 0px](navigation/actions/1280/history/forward.png) · [通知の詳細 上端 52px](navigation/actions/1280/history/hash.png) |
| 1440 | [Home](navigation/actions/1440/about/home.png) · [導線にホバー](navigation/actions/1440/about/home-hover.png) · [自己紹介](navigation/actions/1440/about/about.png) | [4057px 下](navigation/actions/1440/about/deep.png) · [先頭へ復帰](navigation/actions/1440/about/return-top.png) · [ホバー](navigation/actions/1440/about/hover.png) · [離脱](navigation/actions/1440/about/leave.png) · [押下](navigation/actions/1440/about/pressed.png) | [作品一覧](navigation/actions/1440/history/portfolio.png) · [540px 下](navigation/actions/1440/history/scrolled.png) · [ツール](navigation/actions/1440/history/tools.png) | [戻る 540px](navigation/actions/1440/history/back.png) · [進む 0px](navigation/actions/1440/history/forward.png) · [通知の詳細 上端 52px](navigation/actions/1440/history/hash.png) |
| 390 | [Home](navigation/actions/390/about/home.png) · [自己紹介](navigation/actions/390/about/about.png) | [5108px 下](navigation/actions/390/about/deep.png) · [先頭へ復帰](navigation/actions/390/about/return-top.png) · [キーで開く](navigation/actions/390/about/panel-focus.png) · [Esc で閉じる](navigation/actions/390/about/escape.png) · [タップで再度開く](navigation/actions/390/about/panel.png) | [作品一覧](navigation/actions/390/history/portfolio.png) · [540px 下](navigation/actions/390/history/scrolled.png) · [ツール](navigation/actions/390/history/tools.png) | [戻る 540px](navigation/actions/390/history/back.png) · [進む 0px](navigation/actions/390/history/forward.png) · [通知の詳細 上端 47px](navigation/actions/390/history/hash.png) |

PC では深くスクロールしても上端 0–52px をヘッダーが占め、目次は 52px から始まります。390px では同じ境界が 46px と 47px です。目次は先頭へ戻ると消え、パンくずを操作できます。スマホは Enter で開き、Escape で閉じて開閉ボタンにフォーカスが戻り、タップ後は移動に伴って閉じました。PC の修飾キー操作では元のタブを維持して別タブで開きました。

## 本番と候補の画面

一覧・連絡先・紹介など本文の違う 5 面を直接開き、末尾まで移動して画像を読み込んでから先頭へ戻りました。各画像はブラウザの出力です。実際に開いたときの固定要素の位置は上端・末尾の画像をご覧ください。

| 幅 | ページ | 現行本番 | 候補 | ナビ・パンくず・本文・反応の左右端 |
| --- | --- | --- | --- | --- |
| 1280 | 自己紹介 | [上端](width/about/production/1280-top.png) · [末尾](width/about/production/1280-foot.png) · [全体](width/about/production/1280-page.png) | [上端](navigation/pages/about/1280-top.png) · [末尾](navigation/pages/about/1280-foot.png) · [全体](navigation/pages/about/1280-page.png) | 240–1040px |
| 1280 | 作品一覧 | [上端](width/portfolio/production/1280-top.png) · [末尾](width/portfolio/production/1280-foot.png) · [全体](width/portfolio/production/1280-page.png) | [上端](navigation/pages/portfolio/1280-top.png) · [末尾](navigation/pages/portfolio/1280-foot.png) · [全体](navigation/pages/portfolio/1280-page.png) | 240–1040px |
| 1280 | ツール | [上端](width/tools/production/1280-top.png) · [末尾](width/tools/production/1280-foot.png) · [全体](width/tools/production/1280-page.png) | [上端](navigation/pages/tools/1280-top.png) · [末尾](navigation/pages/tools/1280-foot.png) · [全体](navigation/pages/tools/1280-page.png) | 240–1040px |
| 1280 | 連絡先 | [上端](width/contact/production/1280-top.png) · [末尾](width/contact/production/1280-foot.png) · [全体](width/contact/production/1280-page.png) | [上端](navigation/pages/contact/1280-top.png) · [末尾](navigation/pages/contact/1280-foot.png) · [全体](navigation/pages/contact/1280-page.png) | 240–1040px |
| 1280 | dotfiles | [上端](width/dotfiles/production/1280-top.png) · [末尾](width/dotfiles/production/1280-foot.png) · [全体](width/dotfiles/production/1280-page.png) | [上端](navigation/pages/dotfiles/1280-top.png) · [末尾](navigation/pages/dotfiles/1280-foot.png) · [全体](navigation/pages/dotfiles/1280-page.png) | 240–1040px |
| 390 | 自己紹介 | [上端](width/about/production/390-top.png) · [末尾](width/about/production/390-foot.png) · [全体](width/about/production/390-page.png) | [上端](navigation/pages/about/390-top.png) · [末尾](navigation/pages/about/390-foot.png) · [全体](navigation/pages/about/390-page.png) | 16–374px |
| 390 | 作品一覧 | [上端](width/portfolio/production/390-top.png) · [末尾](width/portfolio/production/390-foot.png) · [全体](width/portfolio/production/390-page.png) | [上端](navigation/pages/portfolio/390-top.png) · [末尾](navigation/pages/portfolio/390-foot.png) · [全体](navigation/pages/portfolio/390-page.png) | 16–374px |
| 390 | ツール | [上端](width/tools/production/390-top.png) · [末尾](width/tools/production/390-foot.png) · [全体](width/tools/production/390-page.png) | [上端](navigation/pages/tools/390-top.png) · [末尾](navigation/pages/tools/390-foot.png) · [全体](navigation/pages/tools/390-page.png) | 16–374px |
| 390 | 連絡先 | [上端](width/contact/production/390-top.png) · [末尾](width/contact/production/390-foot.png) · [全体](width/contact/production/390-page.png) | [上端](navigation/pages/contact/390-top.png) · [末尾](navigation/pages/contact/390-foot.png) · [全体](navigation/pages/contact/390-page.png) | 16–374px |
| 390 | dotfiles | [上端](width/dotfiles/production/390-top.png) · [末尾](width/dotfiles/production/390-foot.png) · [全体](width/dotfiles/production/390-page.png) | [上端](navigation/pages/dotfiles/390-top.png) · [末尾](navigation/pages/dotfiles/390-foot.png) · [全体](navigation/pages/dotfiles/390-page.png) | 16–374px |

## 操作の連続フレーム

連絡先の「ポートフォリオ」にポインターを入れ、離脱させました。実時間の操作では塗りの不透明度が 0 → 1 → 0 となり、文字とアイコンの変化もフレームごとに記録しました。途中の形を比べるため、別の撮影で Playwright の時計を進めて実ページの上部 1280×106px を連続撮影しています。経過時間は各操作の開始からのミリ秒です。描き直しや画像の合成はしていません。

| 操作 | フレーム |
| --- | --- |
| ホバー | [開始前](navigation/motion/hover/start.png) · [32ms](navigation/motion/hover/hover-1.png) · [96ms](navigation/motion/hover/hover-2.png) · [160ms](navigation/motion/hover/hover-3.png) · [240ms](navigation/motion/hover/hover-4.png) · [336ms](navigation/motion/hover/hover-5.png) · [496ms](navigation/motion/hover/hover-6.png) · [816ms](navigation/motion/hover/hover-7.png) |
| 離脱 | [32ms](navigation/motion/leave/leave-1.png) · [96ms](navigation/motion/leave/leave-2.png) · [160ms](navigation/motion/leave/leave-3.png) · [240ms](navigation/motion/leave/leave-4.png) · [336ms](navigation/motion/leave/leave-5.png) · [496ms](navigation/motion/leave/leave-6.png) · [816ms](navigation/motion/leave/leave-7.png) |
| 押下とフォーカス | [直前](navigation/motion/control/press-before.png) · [押下](navigation/motion/control/pressed.png) · [キーボードの輪郭](navigation/motion/control/keyboard.png) |

押す前の上端は 8px、押下中は 9px。離脱時には文字が順に一度隠れ、戻り切ります。ホバー中やフォーカス中も本来の現在地は「お問い合わせ」に残ります。

## 文字拡大と狭い画面

連絡先で html の文字サイズだけを拡大しました。ブラウザ全体の倍率とは区別しています。表示中のリンクの重なり・折返し、画面全体の横はみ出し、開いたパネルの最後の項目と同意欄の操作を確認しました。各画像は押下可能な中心位置の検査と組み合わせています。

| 画面 | 文字 | 状態 | 画像 | メニュー下端 / 同意欄上端 |
| --- | --- | --- | --- | --- |
| 1280×900 | 100% | 1 行 | [通常](navigation/size/1280/screen-1280-900-100.png) | — |
| 834×900 | 100% | 1 行 | [通常](navigation/size/834/screen-834-900-100.png) | — |
| 768×900 | 100% | 1 行 | [通常](navigation/size/768/screen-768-900-100.png) | — |
| 767×900 | 100% | メニュー | [通常](navigation/size/767/screen-767-900-100.png) · [末尾の選択](navigation/size/767/screen-767-900-100-open.png) | 284 / 811px |
| 700×900 | 100% | メニュー | [通常](navigation/size/700/screen-700-900-100.png) · [末尾の選択](navigation/size/700/screen-700-900-100-open.png) | 284 / 811px |
| 1280×900 | 125% | メニュー | [通常](navigation/size/1280/screen-1280-900-125.png) · [末尾の選択](navigation/size/1280/screen-1280-900-125-open.png) | 309 / 789px |
| 834×900 | 125% | メニュー | [通常](navigation/size/834/screen-834-900-125.png) · [末尾の選択](navigation/size/834/screen-834-900-125-open.png) | 309 / 798px |
| 768×900 | 125% | メニュー | [通常](navigation/size/768/screen-768-900-125.png) · [末尾の選択](navigation/size/768/screen-768-900-125-open.png) | 309 / 798px |
| 390×900 | 100% | メニュー | [通常](navigation/size/390/screen-390-900-100.png) · [末尾の選択](navigation/size/390/screen-390-900-100-open.png) | 284 / 787px |
| 390×400 | 125% | メニュー | [通常](navigation/size/390/screen-390-400-125.png) · [末尾の選択](navigation/size/390/screen-390-400-125-open.png) · [Esc 後](navigation/size/390/screen-390-400-125-escape.png) | 238 / 239px |
| 320×700 | 125% | メニュー | [通常](navigation/size/320/screen-320-700-125.png) · [末尾の選択](navigation/size/320/screen-320-700-125-open.png) | 309 / 479px |

## 所見と未確認範囲

実装側の確認者は mac 担当です。自己紹介での目次の重なりが解消し、作品とツールは一覧領域の幅を活かしたままヘッダー、パンくずと反応が Home の本文の両端と揃いました。スマホで開閉後にメニューが移動先へ残る現象もありません。320px と高さ 400px の拡大条件でも同意欄と最後の項目を別々に操作できます。連絡先の文章、自己紹介の重複表示や作品一覧のレイアウト自体は後続 PR の対象です。

これは PR 単位の操作証跡です。実機 Safari の動き、業務用ログイン後の画面、全ページの公開後同等性はこの撮影で判定していません。凍結後の監督判定と本番公開の承認は別途必要です。
