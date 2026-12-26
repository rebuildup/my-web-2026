# リアクションの読み出し・操作と障害中の回遊

## Goal

[訪問者が障害中も用事を続けられること](https://github.com/rebuildup/my-web-2026/issues/1741) と、[反応・共有・連絡の取り違えを避けること](https://github.com/rebuildup/my-web-2026/pull/1737#issuecomment-8098847774) を別に確認した。全体条件は [#1740](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098588065)、[実装前の追試条件](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098719961)。#1658 は事後評価。mac による画面読解とブラウザー操作であり、人の成功率や時間の測定は行っていない。

## Proof

比較元は release-0-26-5 [1d49e8068b](https://github.com/rebuildup/my-web-2026/commit/1d49e8068b9e3c65d3824c0d7cf55d17a4057377)。単体候補は [#1744](https://github.com/rebuildup/my-web-2026/pull/1744) の [取得の分離](https://github.com/rebuildup/my-web-2026/commit/d905b8abb00c1d9e28f84a20198d07bf80975740)、[記録と状態の分離](https://github.com/rebuildup/my-web-2026/commit/a21a8fa3c36299f5c1b513ea500f124f5dae9db5)、[選択対象を明示した再修正](https://github.com/rebuildup/my-web-2026/commit/d9ec8f470276d4f0f8c011a466399aa54afaa80e)。最後の版で取得と操作を再実行。Chromium、ja-JP、高さ900、390 と 320 はタッチ可。ローカル配信物と隔離したローカル D1・R2 を使用。本番データは変更していない。

### 障害案内から用件を選ぶ

読み込み成功だけを見る従来の検査では、JSON が null、壊れた本文、別対象の集計、未応答、エラー本文のログ出力を見逃した。親で13件失敗。異常応答、待ちの上限、正常への復帰を分離試験し、取得不能時には反応を使用不可と明示。データがない状態との相違は下表の両端で確認できる。

複製した DB で作品と絵文字の参照表を一時的に利用不能にした。作品一覧の障害案内は本文が503、HTTP 自体は500。そこに表示されたリンクをクリックした。問い合わせは技術の行からこのサイトの GitHub リポジトリへの遷移要求まで確認し、外部への送信は遮断した。私的な相談や依頼を受け付けた証拠にはならない。ツールでは Text Counter の配信アプリに「Web 日本」を入力し、6文字、空白除外5文字、UTF-8 10 B を照合して履歴で戻った。正常系は同じ入口2ページから同じ操作を行った。他の4画面は絵文字だけを停止した。全行でページ本文と共有が残り、生の例外の表示は観測されなかった。


| 入口と表示幅 | 障害を注入 | 読み出し復帰後 |
| --- | --- | --- |
| 問い合わせ 390 | [障害案内](feedback/contact/390/fault-503.png) → [反応のみ不可](feedback/contact/390/fault-state.png) → [選択](feedback/contact/390/fault-choice.png) | [通常](feedback/contact/390/normal-state.png) → [選択](feedback/contact/390/normal-choice.png) |
| 問い合わせ 1280 | [障害案内](feedback/contact/1280/fault-503.png) → [反応のみ不可](feedback/contact/1280/fault-state.png) → [選択](feedback/contact/1280/fault-choice.png) | [通常](feedback/contact/1280/normal-state.png) → [選択](feedback/contact/1280/normal-choice.png) |
| ツール 390 | [障害案内](feedback/tools/390/fault-503.png) → [反応のみ不可](feedback/tools/390/fault-state.png) → [選択](feedback/tools/390/fault-choice.png) → [結果](feedback/tools/390/fault-output.png) | [通常](feedback/tools/390/normal-state.png) → [選択](feedback/tools/390/normal-choice.png) → [結果](feedback/tools/390/normal-output.png) |
| ツール 1280 | [障害案内](feedback/tools/1280/fault-503.png) → [反応のみ不可](feedback/tools/1280/fault-state.png) → [選択](feedback/tools/1280/fault-choice.png) → [結果](feedback/tools/1280/fault-output.png) | [通常](feedback/tools/1280/normal-state.png) → [選択](feedback/tools/1280/normal-choice.png) → [結果](feedback/tools/1280/normal-output.png) |
| 自己紹介 390 | [反応のみ不可](feedback/about/390/fault-state.png) | [通常](feedback/about/390/normal-state.png) |
| 自己紹介 1280 | [反応のみ不可](feedback/about/1280/fault-state.png) | [通常](feedback/about/1280/normal-state.png) |
| Home 390 | [反応のみ不可](feedback/home/390/fault-state.png) | [通常](feedback/home/390/normal-state.png) |
| Home 1280 | [反応のみ不可](feedback/home/1280/fault-state.png) | [通常](feedback/home/1280/normal-state.png) |
| dotfiles 390 | [反応のみ不可](feedback/dotfiles/390/fault-state.png) | [通常](feedback/dotfiles/390/normal-state.png) |
| dotfiles 1280 | [反応のみ不可](feedback/dotfiles/1280/fault-state.png) | [通常](feedback/dotfiles/1280/normal-state.png) |
| 作品一覧 390 | [反応のみ不可](feedback/portfolio/390/fault-state.png) | [通常](feedback/portfolio/390/normal-state.png) |
| 作品一覧 1280 | [反応のみ不可](feedback/portfolio/1280/fault-state.png) | [通常](feedback/portfolio/1280/normal-state.png) |


### 押した対象・失敗・共有

[親の問い合わせで失敗](width/contact/actions/390/failure.png) と [親でコピー成功](width/contact/actions/390/share.png) を比較。前者は2行の通知が共有アイコンを覆う。旧検査は失敗表示の有無だけを見て、その位置と次の行動を検査していなかった。[ツール SP](width/tools/candidate/390-foot.png) は次の段を「右」と呼び、[PC](width/tools/candidate/1280-foot.png) も直下で同じ依頼を繰り返していた。親のタップ不能まではこの画像から推定しない。

空の反応には状態と操作を一度ずつ置いた。共有には独立した見出しを付けた。見直しの中間版では共有の下でコピー成功を読めても、追加と取消のどちらを再試行するか不明だった。再修正後の画像も版名を伏せて読み直した。選択した絵文字と操作が同じ位置に残り、追加失敗時は未選択、取消失敗時は1件で押下済み、コピーした結果は共有側に残る。縦に伸びる条件でも次に押す操作と結果通知が分離する。問い合わせの上段に残る日英の再確認文は用件を妨げる。連絡手段としての評価は #1679 と再実施する。

PC でも版名を隠して再読した。問い合わせでは上の見出しと用途の左右のずれ、ツールでは実体にない機能の説明が残る。Home の多数の反応では選択中の対象を示したまま、すぐ下で取消の再試行ができる。作品一覧では汎用の画像枠や左寄りのページ移動が残る。作品データはローカルのため本番の画像品質の評価には使わない。実装を既に知っている担当者による事後評価。

下表はすべて同じ手順。追加を失敗させたままページ URL をコピーし、クリップボードの文字列を照合した。再試行の応答を止めて状態を検査し、再開して確定、再読み込み、取消の失敗、再試行、再読み込みまで確認。3種類の共有 URL の対象も照合し、投稿は行っていない。通知と操作の交差、横方向のはみ出し、各操作の中心点を遮る要素を検査し、失敗・処理中の表示ラベルと押下状態の変化を棄却した。通常は解析を拒否。初回は未選択のまま。拡大はルート文字サイズ125%を指定した試験で、端末の拡大機能の実測は別に必要。


| 対象 | 文字・同意 | 開始時の種類数 | 操作時の画面（代表） |
| --- | --- | --- | --- |
| 問い合わせ 390 | 100%・拒否 | 0 | [初期](feedback/actions/contact/390-100-deny/initial.png) / [選択](feedback/actions/contact/390-100-deny/picker.png) / [追加失敗](feedback/actions/contact/390-100-deny/addFailed.png) / [コピー成功](feedback/actions/contact/390-100-deny/copied.png) / [再試行中](feedback/actions/contact/390-100-deny/pending.png) / [追加確定](feedback/actions/contact/390-100-deny/added.png) / [取消失敗](feedback/actions/contact/390-100-deny/removeFailed.png) / [取消中](feedback/actions/contact/390-100-deny/removing.png) / [取消確定](feedback/actions/contact/390-100-deny/removed.png) |
| ツール 390 | 100%・拒否 | 0 | [初期](feedback/actions/tools/390-100-deny/initial.png) / [追加失敗](feedback/actions/tools/390-100-deny/addFailed.png) / [コピー成功](feedback/actions/tools/390-100-deny/copied.png) / [取消失敗](feedback/actions/tools/390-100-deny/removeFailed.png) / [取消確定](feedback/actions/tools/390-100-deny/removed.png) |
| 自己紹介 390 | 100%・拒否 | 0 | [初期](feedback/actions/about/390-100-deny/initial.png) / [追加失敗](feedback/actions/about/390-100-deny/addFailed.png) / [取消失敗](feedback/actions/about/390-100-deny/removeFailed.png) / [取消確定](feedback/actions/about/390-100-deny/removed.png) |
| Home 390 | 100%・拒否 | 8 | [初期](feedback/actions/home/390-100-deny/initial.png) / [追加失敗](feedback/actions/home/390-100-deny/addFailed.png) / [取消失敗](feedback/actions/home/390-100-deny/removeFailed.png) / [取消確定](feedback/actions/home/390-100-deny/removed.png) |
| dotfiles 390 | 100%・拒否 | 0 | [初期](feedback/actions/dotfiles/390-100-deny/initial.png) / [追加失敗](feedback/actions/dotfiles/390-100-deny/addFailed.png) / [取消失敗](feedback/actions/dotfiles/390-100-deny/removeFailed.png) / [取消確定](feedback/actions/dotfiles/390-100-deny/removed.png) |
| 作品一覧 390 | 100%・拒否 | 1 | [初期](feedback/actions/portfolio/390-100-deny/initial.png) / [追加失敗](feedback/actions/portfolio/390-100-deny/addFailed.png) / [取消失敗](feedback/actions/portfolio/390-100-deny/removeFailed.png) / [取消確定](feedback/actions/portfolio/390-100-deny/removed.png) |
| 問い合わせ 1280 | 100%・拒否 | 0 | [初期](feedback/actions/contact/1280-100-deny/initial.png) / [選択](feedback/actions/contact/1280-100-deny/picker.png) / [追加失敗](feedback/actions/contact/1280-100-deny/addFailed.png) / [コピー成功](feedback/actions/contact/1280-100-deny/copied.png) / [再試行中](feedback/actions/contact/1280-100-deny/pending.png) / [追加確定](feedback/actions/contact/1280-100-deny/added.png) / [取消失敗](feedback/actions/contact/1280-100-deny/removeFailed.png) / [取消中](feedback/actions/contact/1280-100-deny/removing.png) / [取消確定](feedback/actions/contact/1280-100-deny/removed.png) |
| ツール 1280 | 100%・拒否 | 0 | [初期](feedback/actions/tools/1280-100-deny/initial.png) / [追加失敗](feedback/actions/tools/1280-100-deny/addFailed.png) / [コピー成功](feedback/actions/tools/1280-100-deny/copied.png) / [取消失敗](feedback/actions/tools/1280-100-deny/removeFailed.png) / [取消確定](feedback/actions/tools/1280-100-deny/removed.png) |
| 自己紹介 1280 | 100%・拒否 | 0 | [初期](feedback/actions/about/1280-100-deny/initial.png) / [追加失敗](feedback/actions/about/1280-100-deny/addFailed.png) / [取消失敗](feedback/actions/about/1280-100-deny/removeFailed.png) / [取消確定](feedback/actions/about/1280-100-deny/removed.png) |
| Home 1280 | 100%・拒否 | 8 | [初期](feedback/actions/home/1280-100-deny/initial.png) / [追加失敗](feedback/actions/home/1280-100-deny/addFailed.png) / [取消失敗](feedback/actions/home/1280-100-deny/removeFailed.png) / [取消確定](feedback/actions/home/1280-100-deny/removed.png) |
| dotfiles 1280 | 100%・拒否 | 0 | [初期](feedback/actions/dotfiles/1280-100-deny/initial.png) / [追加失敗](feedback/actions/dotfiles/1280-100-deny/addFailed.png) / [取消失敗](feedback/actions/dotfiles/1280-100-deny/removeFailed.png) / [取消確定](feedback/actions/dotfiles/1280-100-deny/removed.png) |
| 作品一覧 1280 | 100%・拒否 | 1 | [初期](feedback/actions/portfolio/1280-100-deny/initial.png) / [追加失敗](feedback/actions/portfolio/1280-100-deny/addFailed.png) / [取消失敗](feedback/actions/portfolio/1280-100-deny/removeFailed.png) / [取消確定](feedback/actions/portfolio/1280-100-deny/removed.png) |
| 問い合わせ 320 | 125%・初回 | 0 | [初期](feedback/actions/contact/320-125-shown/initial.png) / [追加失敗](feedback/actions/contact/320-125-shown/addFailed.png) / [コピー成功](feedback/actions/contact/320-125-shown/copied.png) / [取消失敗](feedback/actions/contact/320-125-shown/removeFailed.png) / [取消確定](feedback/actions/contact/320-125-shown/removed.png) |
| ツール 320 | 125%・初回 | 0 | [初期](feedback/actions/tools/320-125-shown/initial.png) / [追加失敗](feedback/actions/tools/320-125-shown/addFailed.png) / [コピー成功](feedback/actions/tools/320-125-shown/copied.png) / [取消失敗](feedback/actions/tools/320-125-shown/removeFailed.png) / [取消確定](feedback/actions/tools/320-125-shown/removed.png) |
| 問い合わせ 390 | 100%・初回 | 0 | [初期](feedback/actions/contact/390-100-shown/initial.png) / [追加失敗](feedback/actions/contact/390-100-shown/addFailed.png) / [コピー成功](feedback/actions/contact/390-100-shown/copied.png) / [取消失敗](feedback/actions/contact/390-100-shown/removeFailed.png) / [取消確定](feedback/actions/contact/390-100-shown/removed.png) |
| 問い合わせ 1280 | 100%・初回 | 0 | [初期](feedback/actions/contact/1280-100-shown/initial.png) / [追加失敗](feedback/actions/contact/1280-100-shown/addFailed.png) / [コピー成功](feedback/actions/contact/1280-100-shown/copied.png) / [取消失敗](feedback/actions/contact/1280-100-shown/removeFailed.png) / [取消確定](feedback/actions/contact/1280-100-shown/removed.png) |
| 問い合わせ 320 | 125%・拒否 | 0 | [初期](feedback/actions/contact/320-125-deny/initial.png) / [追加失敗](feedback/actions/contact/320-125-deny/addFailed.png) / [コピー成功](feedback/actions/contact/320-125-deny/copied.png) / [取消失敗](feedback/actions/contact/320-125-deny/removeFailed.png) / [取消確定](feedback/actions/contact/320-125-deny/removed.png) |
| Home 320 | 125%・拒否 | 8 | [初期](feedback/actions/home/320-125-deny/initial.png) / [追加失敗](feedback/actions/home/320-125-deny/addFailed.png) / [コピー成功](feedback/actions/home/320-125-deny/copied.png) / [取消失敗](feedback/actions/home/320-125-deny/removeFailed.png) / [取消確定](feedback/actions/home/320-125-deny/removed.png) |
| 作品一覧 320 | 125%・拒否 | 1 | [初期](feedback/actions/portfolio/320-125-deny/initial.png) / [追加失敗](feedback/actions/portfolio/320-125-deny/addFailed.png) / [コピー成功](feedback/actions/portfolio/320-125-deny/copied.png) / [取消失敗](feedback/actions/portfolio/320-125-deny/removeFailed.png) / [取消確定](feedback/actions/portfolio/320-125-deny/removed.png) |


### 確定後に応答だけ消えた場合

失敗を記録前にしか作らなかった検査は、サーバーで初回の追加が完了した後に応答が届かないと、識別用 Cookie が届かず再試行で2件になる問題を通した。非本番の同じ /aboutで、本体を受信せず別の閲覧状態から1件の確定を観測した上で再試行。中間版は2件になり、取消後も1件が残った。先に追加の識別子を受け取る修正後は1件のまま、取消で0件。更新が確定したと分かるまでは画面で成功を約束しない。中間版は手元の開発途中の観測で、#1658 や本番で同じ障害が起きたという主張には使わない。


| 自己紹介 | 画面 | 再試行 | 取消 |
| --- | --- | --- | --- |
| 手元の中間版 | [応答消失](feedback/receipt/before-lost.png) | [2件](feedback/receipt/before-retry.png) | [1件](feedback/receipt/before-undo.png) |
| d9ec8f4702 | [応答消失](feedback/receipt/after-lost.png) | [1件](feedback/receipt/after-retry.png) | [0件](feedback/receipt/after-undo.png) |

### 未解消

本番や凍結版の判定は含めない。合成版での連絡先の本人性、受付状況、各ツールの目的達成、同意後の通信、メニューやマスコットとの干渉も別に検証する。文言は本人未承認。画像はローカル配信時の実画面であり、外部サービスへの投稿、ログイン、購入は実行していない。
