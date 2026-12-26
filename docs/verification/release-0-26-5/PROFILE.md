# Home の深いリンク、作品の選択と復帰（#1660・#1742）

## Goal

プロフィールへ直接入った人が、演出・計測・画像の一つが止まっても本人と出典を見つけられること。作品を画像で選んだ人が同じ作品を開けること。

## Proof

本番 [87445e846f](https://github.com/rebuildup/my-web-2026/commit/87445e846f666e0f57e0bd334a3810e255800136)、前のナビゲーション [3656e791e3](https://github.com/rebuildup/my-web-2026/commit/3656e791e37bd6bb61c8579348b991724abcdb5b)、今回の #1660 [01cbad1581](https://github.com/rebuildup/my-web-2026/commit/01cbad15816ad295d851786778a440479826f9a5)（tree 9327ad0bf5）、統合先 [1d49e8068b](https://github.com/rebuildup/my-web-2026/commit/1d49e8068b9e3c65d3824c0d7cf55d17a4057377) を区別した。前の見た目を知る mac 単独の事後監査。修正前に [比較目的と反例](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098719961) を記録し、版名を外した画像の読みと DOM・接続記録を照合した。前回の [ヘッダーと復帰](NAVIGATION.md) はその版での観測として残す。

以下のリンクは切り抜きなしのブラウザー画像。Chromium、横 390 / 1280、高さ 900、倍率 1、初回は同意未選択。公開環境でデータを変更していない。候補はローカルの配信ビルドで、公開 R2 の作品や GitHub の集計が入っていない。画像障害を検査するために条件を固定した。公開データの見ばえや数値の正しさ、#1743 の本人情報、#1744 の末尾表示はここで判定しない。

### 直接 /#github を開く

従来の見出しの存在、JavaScript 起動後や全長キャプチャだけの検査では、初期状態で画像が一つも出ない場合を落とせなかった。本番は初期 HTML に該当画像 0 件で、起動なし・スクリプト保留中・演出の停止時の実画面はどちらの幅も空。候補は初期 HTML に本人と出典のリンク、identity、vitals、top-languages、activity-map、stack の 5 面を持たせ、表示を導入演出から独立させた。通信再開後も出典を残した。

SP は本人と活動、技術の順に続き、下端に届かない内容はスクロールで確認。PC では本人の出典と複数の情報が同時に読める。画像が全滅したローカルの途中版は縦に壊れた画像が続いた。候補は出典と短い案内から次の行動へ移れる。先頭だけ失敗しても読める後続 4 面を残す。出典・コンテンツへの到達の判定であり、未同期の数値・英語表示には #1254 の確認が残る。

| 初期状態・操作 | 本番 | 候補 | 候補で表示可能 |
| --- | --- | --- | --- |
| 起動なし 390 | [直リンク](profile/profile/production/off-390-direct.png) ・ [読取位置](profile/profile/production/off-390-view.png) | [直リンク](profile/profile/actions/off-390-direct.png) ・ [読取位置](profile/profile/actions/off-390-view.png) ・ [末尾](profile/profile/actions/off-390-last.png) | 5 / 5 |
| 起動を保留 390 | [直リンク](profile/profile/production/delay-390-direct.png) ・ [読取位置](profile/profile/production/delay-390-view.png) ・ [再開](profile/profile/production/delay-390-resumed.png) | [直リンク](profile/profile/actions/delay-390-direct.png) ・ [読取位置](profile/profile/actions/delay-390-view.png) ・ [再開](profile/profile/actions/delay-390-resumed.png) ・ [末尾](profile/profile/actions/delay-390-last.png) | 5 / 5 |
| 演出一時停止 390 | [直リンク](profile/profile/production/paused-390-direct.png) ・ [読取位置](profile/profile/production/paused-390-view.png) | [直リンク](profile/profile/actions/paused-390-direct.png) ・ [読取位置](profile/profile/actions/paused-390-view.png) ・ [末尾](profile/profile/actions/paused-390-last.png) | 5 / 5 |
| 通常 390 | [直リンク](profile/profile/production/normal-390-direct.png) ・ [読取位置](profile/profile/production/normal-390-view.png) | [直リンク](profile/profile/actions/normal-390-direct.png) ・ [読取位置](profile/profile/actions/normal-390-view.png) ・ [末尾](profile/profile/actions/normal-390-last.png) | 5 / 5 |
| 自己紹介から戻る 390 | [直リンク](profile/profile/production/back-390-direct.png) ・ [読取位置](profile/profile/production/back-390-view.png) ・ [戻る](profile/profile/production/back-390-back.png) | [直リンク](profile/profile/actions/back-390-direct.png) ・ [読取位置](profile/profile/actions/back-390-view.png) ・ [戻る](profile/profile/actions/back-390-back.png) ・ [末尾](profile/profile/actions/back-390-last.png) | 5 / 5 |
| 全画像を遮断 390 | [直リンク](profile/profile/production/imgfail-390-direct.png) ・ [読取位置](profile/profile/production/imgfail-390-view.png) | [直リンク](profile/profile/actions/imgfail-390-direct.png) ・ [読取位置](profile/profile/actions/imgfail-390-view.png) | 0 / 5 |
| 先頭画像を遮断 390 | 本番へ注入せず | [直リンク](profile/profile/actions/partial-390-direct.png) ・ [読取位置](profile/profile/actions/partial-390-view.png) ・ [末尾](profile/profile/actions/partial-390-last.png) | 4 / 5 |
| 起動なし 1280 | [直リンク](profile/profile/production/off-1280-direct.png) ・ [読取位置](profile/profile/production/off-1280-view.png) | [直リンク](profile/profile/actions/off-1280-direct.png) ・ [読取位置](profile/profile/actions/off-1280-view.png) ・ [末尾](profile/profile/actions/off-1280-last.png) | 5 / 5 |
| 起動を保留 1280 | [直リンク](profile/profile/production/delay-1280-direct.png) ・ [読取位置](profile/profile/production/delay-1280-view.png) ・ [再開](profile/profile/production/delay-1280-resumed.png) | [直リンク](profile/profile/actions/delay-1280-direct.png) ・ [読取位置](profile/profile/actions/delay-1280-view.png) ・ [再開](profile/profile/actions/delay-1280-resumed.png) ・ [末尾](profile/profile/actions/delay-1280-last.png) | 5 / 5 |
| 演出一時停止 1280 | [直リンク](profile/profile/production/paused-1280-direct.png) ・ [読取位置](profile/profile/production/paused-1280-view.png) | [直リンク](profile/profile/actions/paused-1280-direct.png) ・ [読取位置](profile/profile/actions/paused-1280-view.png) ・ [末尾](profile/profile/actions/paused-1280-last.png) | 5 / 5 |
| 通常 1280 | [直リンク](profile/profile/production/normal-1280-direct.png) ・ [読取位置](profile/profile/production/normal-1280-view.png) | [直リンク](profile/profile/actions/normal-1280-direct.png) ・ [読取位置](profile/profile/actions/normal-1280-view.png) ・ [末尾](profile/profile/actions/normal-1280-last.png) | 5 / 5 |
| 自己紹介から戻る 1280 | [直リンク](profile/profile/production/back-1280-direct.png) ・ [読取位置](profile/profile/production/back-1280-view.png) ・ [戻る](profile/profile/production/back-1280-back.png) | [直リンク](profile/profile/actions/back-1280-direct.png) ・ [読取位置](profile/profile/actions/back-1280-view.png) ・ [戻る](profile/profile/actions/back-1280-back.png) ・ [末尾](profile/profile/actions/back-1280-last.png) | 5 / 5 |
| 全画像を遮断 1280 | [直リンク](profile/profile/production/imgfail-1280-direct.png) ・ [読取位置](profile/profile/production/imgfail-1280-view.png) | [直リンク](profile/profile/actions/imgfail-1280-direct.png) ・ [読取位置](profile/profile/actions/imgfail-1280-view.png) | 0 / 5 |
| 先頭画像を遮断 1280 | 本番へ注入せず | [直リンク](profile/profile/actions/partial-1280-direct.png) ・ [読取位置](profile/profile/actions/partial-1280-view.png) ・ [末尾](profile/profile/actions/partial-1280-last.png) | 4 / 5 |

### 中途版で失敗させた例

最初の実装では初期 HTML に画像を入れてもページ本体が隠れる例を起動前の検査で捕捉した。[直リンクが空のまま](profile/counterexamples/green1742b-out-smoke-home-page-compositio-d045d-ile-before-startup-at-390px-chromium-test-failed-1.png)。別の途中版では同意欄の出現で見出しが上端から SP 113px、PC 75px 隠れた。候補は対象へ飛ぶときに導入部の占める高さを確保する。通常の直リンク上端 0px、拒否後も 0px。画像が全部欠けて下まで短くなると PC は上から 312px に出典が残る。

| 幅 | 同意出現で位置がずれる | 画像が壊れたまま | 導入の装飾画像が壊れる |
| --- | --- | --- | --- |
| 390 | [入口](profile/counterexamples/profile1742a-normal-390-direct.png) | [全滅](profile/counterexamples/profile1742c-imgfail-390-direct.png) | [装飾](profile/counterexamples/nav1742f-blocked-390-prompt.png) |
| 1280 | [入口](profile/counterexamples/profile1742a-normal-1280-direct.png) | [全滅](profile/counterexamples/profile1742c-imgfail-1280-direct.png) | [装飾](profile/counterexamples/nav1742f-blocked-1280-prompt.png) |

### 見えている作品に進めるか

現行本番の JavaScript 無効時、中央を押すと「手書きアニメーション」(/portfolio/tegaki-anime)、その直下を押すと「宇部高専祭ウェブサイト2025」(/portfolio/kosen-fes-2025) に分かれた。初期化後の選択ボタンやリンクの存在だけの試験は通る。中央座標、写真のリンク、選択マーク、題と href を比較。候補は起動前に先頭作品の実リンクを置き、残りもリンクで選べるようにした。起動後だけ循環表示にする。両幅で中央と題が kosen-fes-2025 に揃う。写真自体の失敗は別に扱い、画像読み込みが失敗したら作品の説明を残す。

| 対象 | 状態 | 画面 | 中央 / 題の行き先 |
| --- | --- | --- | --- |
| 本番 390 | 起動なし | [上部](profile/work/production/off-390-home.png) ・ [中央と題](profile/work/production/off-390-open.png) | tegaki-anime / kosen-fes-2025 |
| 本番 390 | 起動後 | [上部](profile/work/production/normal-390-home.png) ・ [中央と題](profile/work/production/normal-390-open.png) ・ [次の作品](profile/work/production/normal-390-second.png) | kosen-fes-2025 / kosen-fes-2025 |
| 修正途中 390 | 起動なし | [上部](profile/work/before/off-390-home.png) ・ [中央と題](profile/work/before/off-390-open.png) | tegaki-anime / kosen-fes-2025 |
| 修正途中 390 | 作品画像遮断 | [上部](profile/work/before/missing-390-home.png) ・ [中央と題](profile/work/before/missing-390-open.png) ・ [次の作品](profile/work/before/missing-390-second.png) | kosen-fes-2025 / kosen-fes-2025 |
| 今回 390 | 起動なし | [上部](profile/work/actions/off-390-home.png) ・ [中央と題](profile/work/actions/off-390-open.png) | kosen-fes-2025 / kosen-fes-2025 |
| 今回 390 | 起動後 | [上部](profile/work/actions/normal-390-home.png) ・ [中央と題](profile/work/actions/normal-390-open.png) ・ [次の作品](profile/work/actions/normal-390-second.png) | kosen-fes-2025 / kosen-fes-2025 |
| 今回 390 | 作品画像遮断 | [上部](profile/work/actions/missing-390-home.png) ・ [中央と題](profile/work/actions/missing-390-open.png) ・ [次の作品](profile/work/actions/missing-390-second.png) | kosen-fes-2025 / kosen-fes-2025 |
| 本番 1280 | 起動なし | [上部](profile/work/production/off-1280-home.png) ・ [中央と題](profile/work/production/off-1280-open.png) | tegaki-anime / kosen-fes-2025 |
| 本番 1280 | 起動後 | [上部](profile/work/production/normal-1280-home.png) ・ [中央と題](profile/work/production/normal-1280-open.png) ・ [次の作品](profile/work/production/normal-1280-second.png) | kosen-fes-2025 / kosen-fes-2025 |
| 修正途中 1280 | 起動なし | [上部](profile/work/before/off-1280-home.png) ・ [中央と題](profile/work/before/off-1280-open.png) | tegaki-anime / kosen-fes-2025 |
| 修正途中 1280 | 作品画像遮断 | [上部](profile/work/before/missing-1280-home.png) ・ [中央と題](profile/work/before/missing-1280-open.png) ・ [次の作品](profile/work/before/missing-1280-second.png) | kosen-fes-2025 / kosen-fes-2025 |
| 今回 1280 | 起動なし | [上部](profile/work/actions/off-1280-home.png) ・ [中央と題](profile/work/actions/off-1280-open.png) | kosen-fes-2025 / kosen-fes-2025 |
| 今回 1280 | 起動後 | [上部](profile/work/actions/normal-1280-home.png) ・ [中央と題](profile/work/actions/normal-1280-open.png) ・ [次の作品](profile/work/actions/normal-1280-second.png) | kosen-fes-2025 / kosen-fes-2025 |
| 今回 1280 | 作品画像遮断 | [上部](profile/work/actions/missing-1280-home.png) ・ [中央と題](profile/work/actions/missing-1280-open.png) ・ [次の作品](profile/work/actions/missing-1280-second.png) | kosen-fes-2025 / kosen-fes-2025 |

### 説明を読んだ状態で作品を横に送る

前段の検査はサムネイルのクリックでフォーカスが移るため、説明中のリンクにフォーカスが残った場合を見逃した。ローカルで最初の作品の題名または末尾の GitHub リンクにフォーカスを置き、作品の上で横に一つホイール移動。移動後の位置は検査側から補正していない。下表の途中版では中央だけが MultiSlicer、選択と説明は高専祭、外部リンクは大学と GitHub のままだった。

| 幅 | 開始時のフォーカス | 途中版 | 候補 |
| --- | --- | --- | --- |
| 390 | 題名 | [操作前](profile/caption/before/title-390-open.png) ・ [横送り後](profile/caption/before/title-390-moved.png) | [操作前](profile/caption/actions/title-390-open.png) ・ [横送り後](profile/caption/actions/title-390-moved.png) |
| 390 | 掲載先 | [操作前](profile/caption/before/external-390-open.png) ・ [横送り後](profile/caption/before/external-390-moved.png) | [操作前](profile/caption/actions/external-390-open.png) ・ [横送り後](profile/caption/actions/external-390-moved.png) |
| 1280 | 題名 | [操作前](profile/caption/before/title-1280-open.png) ・ [横送り後](profile/caption/before/title-1280-moved.png) | [操作前](profile/caption/actions/title-1280-open.png) ・ [横送り後](profile/caption/actions/title-1280-moved.png) |
| 1280 | 掲載先 | [操作前](profile/caption/before/external-1280-open.png) ・ [横送り後](profile/caption/before/external-1280-moved.png) | [操作前](profile/caption/actions/external-1280-open.png) ・ [横送り後](profile/caption/actions/external-1280-moved.png) |

中央に対応した題名・説明に切り替え、消える掲載先からは同じ場所の題名へフォーカスを残した。候補は画像がなくても Ae 用プラグインと分かる説明に続き、同じ作品の YouTube・BOOTH・X が押せる。両幅とも同じ作品のリンクとフォーカスを確認した。依然、起動なしと作品カバー障害が同時に起きると、ブラウザー標準の壊れた画像アイコンと代替名が出る。本文とリンクには進める。

### 計測を遮断して戻る

同じローカルで /#github → 同意拒否 → 先頭へ → 設定を再表示・拒否 → 冒頭から自己紹介 → 戻る。[POST 拒否でエラーに置換された途中版](profile/counterexamples/nav1742a-blocked-390-back.png)。閲覧記録とプロフィールは別の責務。読取りと書込みの期限・失敗を補助データの中で処理し、確定できない数を 0 と表示しない。記録は各経路 1 回で、拒否・無応答・通常いずれも本文と本人のリンクが残った。操作を始めた冒頭に戻る検査であり、説明欄からのピクセル単位の復元を示さない。

| 幅 | 閲覧 POST | 画面 | 復帰 URL | 表示 |
| --- | --- | --- | --- | --- |
| 390 | 遮断 | [設定再表示](profile/nav/actions/blocked-390-prompt.png) ・ [戻る](profile/nav/actions/blocked-390-back.png) | /#github | 件数欄あり |
| 390 | 無応答 | [設定再表示](profile/nav/actions/hang-390-prompt.png) ・ [戻る](profile/nav/actions/hang-390-back.png) | /#github | 未確定のため件数なし |
| 390 | ローカルの通常応答 | [設定再表示](profile/nav/actions/normal-390-prompt.png) ・ [戻る](profile/nav/actions/normal-390-back.png) | /#github | 件数欄あり |
| 1280 | 遮断 | [設定再表示](profile/nav/actions/blocked-1280-prompt.png) ・ [戻る](profile/nav/actions/blocked-1280-back.png) | /#github | 件数欄あり |
| 1280 | 無応答 | [設定再表示](profile/nav/actions/hang-1280-prompt.png) ・ [戻る](profile/nav/actions/hang-1280-back.png) | /#github | 未確定のため件数なし |
| 1280 | ローカルの通常応答 | [設定再表示](profile/nav/actions/normal-1280-prompt.png) ・ [戻る](profile/nav/actions/normal-1280-back.png) | /#github | 件数欄あり |

### 未解消

本人の公開プロフィール・作品メディアの実データを入れた合成版、配備後、旧版との掲載差は独立に扱う。ローカル画像にある旧リンク、旧反応欄、GitHub 未同期はこの版での既知の制約。人間の利用時間や評価は測っていない。画面・文言・統合・公開の承認は未取得。
