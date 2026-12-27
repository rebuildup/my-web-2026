# 集計を読み取れる状態とデータの完全性

## Goal

[Home から本人と作品を確かめる経路](JOURNEY.md) で、集計を読み始めた瞬間にも、動きが止まったままでも、本人と対象期間、貢献数や内訳を確かめられるかを再検査しました。画像の白紙化は修正。取得値の完全性と最新性は未解決です。

## Proof

PC の全体像でプロフィールと技術欄の間が広い空白になりました。見出しの存在・5 画像の取得・復号・少し後の撮影だけを使うと見逃します。スマホの全体像では値が読め、単に狭幅を選んでも再現しません。既知の例は事後評価。追加条件は [#1740](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098719961) に記録。mac 単独で比較画像を並べ替え、版の対応を開く前に判読結果を記録しました。

修正前は [#1743 との合成](JOURNEY.md) 6dc703c410。[8dd9bf9d7f](https://github.com/rebuildup/my-web-2026/commit/8dd9bf9d7fd64298b5aa6b2b426343c8db321524) で透明から始める描画を変更。ところが #1667 [43712393d8](https://github.com/rebuildup/my-web-2026/commit/43712393d85d5e5e3e6d3c1186f3225bee84711d) と #1743 を含む合成 c4431bfd3d3dc325edc1b84042a8df17697cda79 に、古い SVG が残りました。生成処理だけを通す検査はこの反例を検出できません。

#1660 [aa34e8e641](https://github.com/rebuildup/my-web-2026/commit/aa34e8e641c07c3629b7e6bb72473abf331075ae) で生成番号を v1-476db859b933d104 から v1-11de8b3cec2710d4 に更新しました。3 列目の撮影はこの単独枝で、#1744 を含みますが #1743 と #1667 は含みません。従って末尾の X や店への案内も未修正です。掲載先・文言の合格や、合成全体の改善とは判定しません。

| 横幅 | 修正前の全体 | 生成番号更新後の全体 | /#github へ直行し別ページから復帰 |
| --- | --- | --- | --- |
| 390 | [全体](frame/prior/390-full.png) | [全体](frame/after/390-full.png) | [移動前](frame/after/390-direct.png) → [戻る](frame/after/390-back.png)、縦 1239 → 1239 |
| 1280 | [全体](frame/prior/1280-full.png) | [全体](frame/after/1280-full.png) | [移動前](frame/after/1280-direct.png) → [戻る](frame/after/1280-back.png)、縦 1536 → 1536 |

### 読めなかった瞬間を再現する

Chromium、ライト、日本語、高さ 900、等倍、読み取り専用で公開データに接続。初回は同意前、以降は拒否。通常と、ブラウザ内で SVG のアニメーションを停止した負荷試験を分離しました。停止は外側の JS を無効にした場合とは異なります。[JS 停止・単一画像の失敗](JOURNEY.md)も参照。2 枚目を画面上端に置き、当該画像の復号直後、4 枚の復号から 2.6 秒後、一度上に戻って 850 ms 後に再度同じ場所を開いた 280 ms 後を撮影しました。ほかの画像の到着時刻は揃いません。

| 条件 | 描画 | 同意前 | 直後 | 2.6 秒後 | 再表示 |
| --- | --- | --- | --- | --- | --- |
| 390 通常 | 修正前 | [初回](frame/prior/normal-390-first.png) | [0 / 未 / 未](frame/prior/normal-390-loaded.png) | [8002 / 7216 / 10125](frame/prior/normal-390-settled.png) | [8094 / 7216 / 10134](frame/prior/normal-390-again.png) |
| 390 通常 | 生成番号を変えない合成 | [初回](frame/stale/normal-390-first.png) | [0 / 2298 / 未](frame/stale/normal-390-loaded.png) | [8012 / 7216 / 10059](frame/stale/normal-390-settled.png) | [8096 / 7216 / 10134](frame/stale/normal-390-again.png) |
| 390 通常 | 生成番号も更新 | [初回](frame/after/normal-390-first.png) | [7834 / 8127 / 未](frame/after/normal-390-loaded.png) | [7979 / 7216 / 10064](frame/after/normal-390-settled.png) | [8094 / 7216 / 10134](frame/after/normal-390-again.png) |
| 390 停止 | 修正前 | [初回](frame/prior/paused-390-first.png) | [0 / 0 / 0](frame/prior/paused-390-loaded.png) | [0 / 0 / 0](frame/prior/paused-390-settled.png) | [0 / 0 / 0](frame/prior/paused-390-again.png) |
| 390 停止 | 生成番号を変えない合成 | [初回](frame/stale/paused-390-first.png) | [0 / 0 / 0](frame/stale/paused-390-loaded.png) | [0 / 0 / 0](frame/stale/paused-390-settled.png) | [0 / 0 / 0](frame/stale/paused-390-again.png) |
| 390 停止 | 生成番号も更新 | [初回](frame/after/paused-390-first.png) | [7834 / 8127 / 12827](frame/after/paused-390-loaded.png) | [7834 / 8127 / 12827](frame/after/paused-390-settled.png) | [7834 / 8127 / 12827](frame/after/paused-390-again.png) |
| 1280 通常 | 修正前 | [初回](frame/prior/normal-1280-first.png) | [0 / 285 / 649](frame/prior/normal-1280-loaded.png) | [10813 / 12014 / 19727](frame/prior/normal-1280-settled.png) | [10985 / 12014 / 19773](frame/prior/normal-1280-again.png) |
| 1280 通常 | 生成番号を変えない合成 | [初回](frame/stale/normal-1280-first.png) | [0 / 未 / 未](frame/stale/normal-1280-loaded.png) | [10985 / 12014 / 19617](frame/stale/normal-1280-settled.png) | [10969 / 12014 / 19773](frame/stale/normal-1280-again.png) |
| 1280 通常 | 生成番号も更新 | [初回](frame/after/normal-1280-first.png) | [10898 / 14088 / 26647](frame/after/normal-1280-loaded.png) | [10971 / 12014 / 19778](frame/after/normal-1280-settled.png) | [10969 / 12014 / 19778](frame/after/normal-1280-again.png) |
| 1280 停止 | 修正前 | [初回](frame/prior/paused-1280-first.png) | [0 / 0 / 0](frame/prior/paused-1280-loaded.png) | [0 / 0 / 0](frame/prior/paused-1280-settled.png) | [0 / 0 / 0](frame/prior/paused-1280-again.png) |
| 1280 停止 | 生成番号を変えない合成 | [初回](frame/stale/paused-1280-first.png) | [0 / 0 / 0](frame/stale/paused-1280-loaded.png) | [0 / 0 / 0](frame/stale/paused-1280-settled.png) | [0 / 0 / 0](frame/stale/paused-1280-again.png) |
| 1280 停止 | 生成番号も更新 | [初回](frame/after/paused-1280-first.png) | [10805 / 14088 / 26990](frame/after/paused-1280-loaded.png) | [10805 / 14088 / 26990](frame/after/paused-1280-settled.png) | [10805 / 14088 / 26990](frame/after/paused-1280-again.png) |

リンク内の 3 数は貢献、言語、活動の可視部分で RGB 合計が 515 未満の画素数。「未」は未取得・画面外等で測れないものです。濃い画素があっても文字が判読できる証明にはなりません。0 や未測定を平均せず、実画像で数字と項目を照合しました。

PC は修正前の通常で見出しと軸だけ、停止で 3 枠が白紙。更新後はどちらも 236 日・53,064 と項目、言語と割合、hoxay などの活動内訳を読み取れます。スマホは修正前の一部に言語の棒だけが見え、停止状態で全て白紙。更新後は貢献と割合を上から読め、活動は上位 3 行、残りはまとめて表示。履歴の続きは縦に送る必要があります。PC の小さい注記や英語の集計範囲、スマホの横送り中に作例が隣り合う瞬間の題名にも注意が必要です。

### 見逃しを防ぐ検査と残るリスク

- SVG 表示の検査を補い、変更前は 4 件失敗、変更後は 58 件通過。ブラウザでも初期状態で止めた画素と主要な文字を確認。ローカルの関連 9 件を通過。
- 保存済み画像を残した場合は `pnpm run profile:render-contract:check` が失敗することを確認し、読み取り専用ビルドの前にも実行。更新後は実際の vitals の応答に新しい生成番号が含まれ、停止中の数値を読めました。古い保存物は不一致となり、再生成までデータを読み描画する負担が残ります。R2 への書き込みは行っていません。
- [取得状態](https://rebuildup.dev/api/v1/github-profile/snapshot-health) は 12/26 23:49 UTC 時点で github-stats が fresh でも failed / partial（受信 12:30:48 UTC）。数字を表示できても集計の完全性を保証できません。表示の対象期間や失敗時の扱いは #1254 で分けて確認します。現行配備、修正の合成、凍結、配備後を区別し、後二者は未実施です。
