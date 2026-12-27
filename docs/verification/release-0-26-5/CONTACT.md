# 本人に連絡する前に、相手と公開範囲を見分けられるか

## Goal

[本人の公開先の訂正 #1739](https://github.com/rebuildup/my-web-2026/issues/1739) と [問い合わせ #1558](https://github.com/rebuildup/my-web-2026/issues/1558) を [用途別の条件](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098588065) で再判定。公開中の問い合わせから直接進める外部の行き先はサイトの開発リポジトリ1件。合成版では開発と映像の相手を選べます。非公開の窓口は掲載せず、制作依頼の受付休止を明示。送信可否や返信は保証しません。

## Proof

- 本番は取得時の rebuildup.dev。移植途中はローカルのツリー `37a83ef3bd5458bc9c910138dbae8e30e05c622f`。すでに用途別 X を含む段階で、元の PR そのものとは異なります。既知の箇所は事後評価。[比較条件の記録](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098719961)。
- 合成画像は #1679 の [7d9ed3cdd7](https://github.com/rebuildup/my-web-2026/commit/7d9ed3cdd7308f03d923d09a2453638053bdc714) と同じ問い合わせ実装に、#1743 [ed2188a50e](https://github.com/rebuildup/my-web-2026/commit/ed2188a50ef85ea595b513056c96341c3ec8afce) の本人リンクと #1610 [59d97edb6a](https://github.com/rebuildup/my-web-2026/commit/59d97edb6a69c29fd6ec8bdf37aefaffafc9e1e7) の作品差分を一時適用した Git ツリー `b094937f44732a4ec88c6730ef2ef0901cd05928`。日付検査の更新前に採取。#1679 の単独差分ではリンク集や Home の旧 URL が残ります。**#1743 を先に判断できます。** 合成の結果は release や本番の現状とは異なります。
- Chromium、日本語、明色、高さ900、文字100%。390と320はタッチ、1280と1440はポインターとキー。初回は同意未選択、全体は拒否後。版名を伏せた並びで先に領域を読み、後から対応を確認。独立した人による調査や所要時間の推定はしていません。外部遷移は新規タブと最初の要求までで中断。送信・ログイン・実データ変更なし。本人性と接続の限界は [公開先の照合](IDENTITY.md) と [外部リンクの再確認](OUTBOUND.md)。

### お問い合わせの比較

| 幅と条件 | 公開中 | 移植途中 | 本人リンクと合成 |
| --- | --- | --- | --- |
| 390・同意前 | [<img src="contact/published/390-contact-start.png" alt="本番390 contact start" width="144">](contact/published/390-contact-start.png) | [<img src="contact/intermediate/390-contact-start.png" alt="移植途中390 contact start" width="144">](contact/intermediate/390-contact-start.png) | [<img src="contact/combined/390-contact-start.png" alt="合成版390 contact start" width="144">](contact/combined/390-contact-start.png) |
| 390・拒否後の全体 | [<img src="contact/published/390-contact-whole.png" alt="本番390 contact whole" width="144">](contact/published/390-contact-whole.png) | [<img src="contact/intermediate/390-contact-whole.png" alt="移植途中390 contact whole" width="144">](contact/intermediate/390-contact-whole.png) | [<img src="contact/combined/390-contact-whole.png" alt="合成版390 contact whole" width="144">](contact/combined/390-contact-whole.png) |
| 1280・同意前 | [<img src="contact/published/1280-contact-start.png" alt="本番1280 contact start" width="228">](contact/published/1280-contact-start.png) | [<img src="contact/intermediate/1280-contact-start.png" alt="移植途中1280 contact start" width="228">](contact/intermediate/1280-contact-start.png) | [<img src="contact/combined/1280-contact-start.png" alt="合成版1280 contact start" width="228">](contact/combined/1280-contact-start.png) |
| 1280・拒否後の全体 | [<img src="contact/published/1280-contact-whole.png" alt="本番1280 contact whole" width="228">](contact/published/1280-contact-whole.png) | [<img src="contact/intermediate/1280-contact-whole.png" alt="移植途中1280 contact whole" width="228">](contact/intermediate/1280-contact-whole.png) | [<img src="contact/combined/1280-contact-whole.png" alt="合成版1280 contact whole" width="228">](contact/combined/1280-contact-whole.png) |

### リンク集の比較

| 幅と条件 | 公開中 | 移植途中 | 本人リンクと合成 |
| --- | --- | --- | --- |
| 390・同意前 | [<img src="contact/published/390-links-start.png" alt="本番390 links start" width="144">](contact/published/390-links-start.png) | [<img src="contact/intermediate/390-links-start.png" alt="移植途中390 links start" width="144">](contact/intermediate/390-links-start.png) | [<img src="contact/combined/390-links-start.png" alt="合成版390 links start" width="144">](contact/combined/390-links-start.png) |
| 390・拒否後の全体 | [<img src="contact/published/390-links-whole.png" alt="本番390 links whole" width="144">](contact/published/390-links-whole.png) | [<img src="contact/intermediate/390-links-whole.png" alt="移植途中390 links whole" width="144">](contact/intermediate/390-links-whole.png) | [<img src="contact/combined/390-links-whole.png" alt="合成版390 links whole" width="144">](contact/combined/390-links-whole.png) |
| 1280・同意前 | [<img src="contact/published/1280-links-start.png" alt="本番1280 links start" width="228">](contact/published/1280-links-start.png) | [<img src="contact/intermediate/1280-links-start.png" alt="移植途中1280 links start" width="228">](contact/intermediate/1280-links-start.png) | [<img src="contact/combined/1280-links-start.png" alt="合成版1280 links start" width="228">](contact/combined/1280-links-start.png) |
| 1280・拒否後の全体 | [<img src="contact/published/1280-links-whole.png" alt="本番1280 links whole" width="228">](contact/published/1280-links-whole.png) | [<img src="contact/intermediate/1280-links-whole.png" alt="移植途中1280 links whole" width="228">](contact/intermediate/1280-links-whole.png) | [<img src="contact/combined/1280-links-whole.png" alt="合成版1280 links whole" width="228">](contact/combined/1280-links-whole.png) |

本番は窓口に着くまでに確認方法や条件を読む必要があり、連絡先のつもりで開発リポジトリや用途不明の X に進めます。移植途中ではプロフィールを先に押せる一方で、公開の返信に相談を書かない注意がその下。リンク集に旧アカウントも残ります。合成版は見出しの下で相談の公開範囲を伝えてから、用件と相手を同じカードに置きます。390では二つのプロフィール、リンク集、受付状況の順に読めます。PCでは両方の名前と ID、下の休止案内を同時に読めます。受付欄の後には段落の間隔を取り、ページへのリアクションと共有を枠にまとめています。連絡先は本人の名前と用件付き、共有は「このページを共有」の下のアイコンです。

### 出発・行き先・復帰

| 幅 | 出発場所 | 出発 | 到着 | 戻る |
| --- | --- | --- | --- | --- |
| 390 | Home の上部 | [出発時](contact/journey/390-home-from.png) | [問い合わせ](contact/journey/390-home-landing.png) | [復帰時](contact/journey/390-home-back.png) |
| 390 | Home の下部 | [出発時](contact/journey/390-homefoot-from.png) | [問い合わせ](contact/journey/390-homefoot-landing.png) | [復帰時](contact/journey/390-homefoot-back.png) |
| 390 | 自己紹介の上部 | [出発時](contact/journey/390-about-from.png) | [問い合わせ](contact/journey/390-about-landing.png) | [復帰時](contact/journey/390-about-back.png) |
| 390 | 自己紹介の連絡先 | [出発時](contact/journey/390-footer-from.png) | [問い合わせ](contact/journey/390-footer-landing.png) | [復帰時](contact/journey/390-footer-back.png) |
| 1280 | Home の上部 | [出発時](contact/journey/1280-home-from.png) | [問い合わせ](contact/journey/1280-home-landing.png) | [復帰時](contact/journey/1280-home-back.png) |
| 1280 | Home の下部 | [出発時](contact/journey/1280-homefoot-from.png) | [問い合わせ](contact/journey/1280-homefoot-landing.png) | [復帰時](contact/journey/1280-homefoot-back.png) |
| 1280 | 自己紹介の上部 | [出発時](contact/journey/1280-about-from.png) | [問い合わせ](contact/journey/1280-about-landing.png) | [復帰時](contact/journey/1280-about-back.png) |
| 1280 | 自己紹介の連絡先 | [出発時](contact/journey/1280-footer-from.png) | [問い合わせ](contact/journey/1280-footer-landing.png) | [復帰時](contact/journey/1280-footer-back.png) |

各経路で /contact の見出しを確認。開発・技術は [@361do_sleep](https://x.com/361do_sleep)、映像・デザインは [@361do_design](https://x.com/361do_design)。スマートフォンはタップ、PCは前後の Tab と Enter。二つの X はそれぞれ該当するプロフィールの URL を別タブで要求し、親の文書を保持。戻ると元の / または /about へ戻ります。X が許す送信手段と外部ログイン後の相手は未実測です。

| 幅 | 選択位置 | リンク集へ／戻る | 制作依頼へ／戻る | 文字200% |
| --- | --- | --- | --- | --- |
| 320 | [開発](contact/combined/320-contact-tech.png) | [到着](contact/combined/320-contact-to-links.png) ／ [復帰](contact/combined/320-contact-from-links.png) | [到着](contact/combined/320-contact-to-commission.png) ／ [復帰](contact/combined/320-contact-from-commission.png) | [連絡先](contact/combined/320-contact-large-whole.png) ／ [リンク集](contact/combined/320-links-large-whole.png) |
| 390 | [開発](contact/combined/390-contact-tech.png) | [到着](contact/combined/390-contact-to-links.png) ／ [復帰](contact/combined/390-contact-from-links.png) | [到着](contact/combined/390-contact-to-commission.png) ／ [復帰](contact/combined/390-contact-from-commission.png) | [連絡先](contact/combined/390-contact-large-whole.png) ／ [リンク集](contact/combined/390-links-large-whole.png) |
| 1280 | [開発](contact/combined/1280-contact-tech.png) | [到着](contact/combined/1280-contact-to-links.png) ／ [復帰](contact/combined/1280-contact-from-links.png) | [到着](contact/combined/1280-contact-to-commission.png) ／ [復帰](contact/combined/1280-contact-from-commission.png) | [連絡先](contact/combined/1280-contact-large-whole.png) ／ [リンク集](contact/combined/1280-links-large-whole.png) |
| 1440 | [開発](contact/combined/1440-contact-tech.png) | [到着](contact/combined/1440-contact-to-links.png) ／ [復帰](contact/combined/1440-contact-from-links.png) | [到着](contact/combined/1440-contact-to-commission.png) ／ [復帰](contact/combined/1440-contact-from-commission.png) | [連絡先](contact/combined/1440-contact-large-whole.png) ／ [リンク集](contact/combined/1440-links-large-whole.png) |

各幅でリンク集と制作依頼からの履歴復帰後に出発時のスクロール位置が一致。390の出発位置は順に79・168px。移植途中の制作依頼で `main h1` を待ち続けた原因は、見出しが本文の外にあることでした。到着の事実と本文の成立は別に検査。制作依頼には休止中でも受け付けるように読める文が残り、#1699 の対象です。

### 誤って通っていた検査

- 本人のリンクがあるだけで、同じ URL の自動読込みも許せる検査でした。X のリンクと同じ URL を script に置き、preconnect、srcset、poster、ping を加えた HTML を判別。旧検査は新しいリンク集合も取り違え、5件中2件で失敗。通信属性と手で開くリンクを分け、6件通過。HTML の検査と実通信の測定は別です。
- 問い合わせとリンク集の操作14件。文字を倍にした [変更前の320px](contact/reflow/320-contact-large.png) は横幅335pxの文書になりました。修正後は両ページとも4幅で画面からはみ出す要素なし。文言、役割、カードの両端と中央、同じ相手の重複や未登録・無効な連絡先を照合しました。
- [#1679 の CI](https://github.com/rebuildup/my-web-2026/actions/runs/52088980726) は内部の目的表に残る「再確認済み」を指摘。本文と見本を同じ根拠・公開範囲に合わせて25件を再確認。公開中の文言へは反映していません。

### 共有と本人宛ての区別

| 幅 | 同意前 | 拒否後 | コピー後 | 文字200% |
| --- | --- | --- | --- | --- |
| 320 | [同意前](contact/share/320-contact-first.png) | [拒否後](contact/share/320-contact-dismissed.png) | [確認](contact/share/320-contact-copied.png) | [拡大](contact/share/320-contact-zoom.png) |
| 390 | [同意前](contact/share/390-contact-first.png) | [拒否後](contact/share/390-contact-dismissed.png) | [確認](contact/share/390-contact-copied.png) | [拡大](contact/share/390-contact-zoom.png) |
| 768 | [同意前](contact/share/768-contact-first.png) | [拒否後](contact/share/768-contact-dismissed.png) | [確認](contact/share/768-contact-copied.png) | [拡大](contact/share/768-contact-zoom.png) |
| 1280 | [同意前](contact/share/1280-contact-first.png) | [拒否後](contact/share/1280-contact-dismissed.png) | [確認](contact/share/1280-contact-copied.png) | [拡大](contact/share/1280-contact-zoom.png) |

ページの共有は投稿用 URL に表示中のページ名と URL を渡し、コピー先もその URL。クリップボードは検査用の代替を使用。問い合わせでは同意前後・コピー後・拡大で装飾の不透明な領域と文字・操作の交差、中心を覆う別の要素を検出しませんでした。透明な端も含む外枠だけで判定すると、作品一覧や注意文の重なりを誤認するため、実画像6コマの不透明部分の範囲に1pxの余裕を加え、実際の文字とボタンも比較しました。

| 幅 | 拡大時の自己紹介 | 案内を選択 | Shift+Tab で戻る | Tab で進む | Esc 後 |
| --- | --- | --- | --- | --- | --- |
| 320 | [固定帯との位置](contact/neighbours/320-about-zoom.png) | [open](contact/keyboard/320-guide-open.png) | [reverse](contact/keyboard/320-guide-reverse.png) | [forward](contact/keyboard/320-guide-forward.png) | [escape](contact/keyboard/320-guide-escape.png) |
| 390 | [固定帯との位置](contact/neighbours/390-about-zoom.png) | [open](contact/keyboard/390-guide-open.png) | [reverse](contact/keyboard/390-guide-reverse.png) | [forward](contact/keyboard/390-guide-forward.png) | [escape](contact/keyboard/390-guide-escape.png) |

自己紹介は文末から見ると案内のボタンが上の固定帯と重なる場合があります。フォーカスが移ると320・390で上端397px、1280でも固定帯の下へ戻り、操作点に別要素はありません。記録についての説明を開くと直前の行の一部に重なります。説明を閉じられ、Tab と Shift+Tab の次の対象が見えることも確認しました。

### 同じキャラクターが2体現れる場合

自己紹介の下で共有する場面です。画面の右下に常駐するキャラクターとカードの左下の絵が両方見えていました。390の拡大時は領域の重なりだけで検出できましたが、その方法では1280の左右に離れた2体を見逃しました。中間案のままデスクトップ用の検査を実行すると、固定側を隠す期待に対して見えたままで失敗しました。

[#1679 b182778817](https://github.com/rebuildup/my-web-2026/commit/b1827788173a00e28af902ea73e206df35016c95) ではカードの範囲と絵の表示領域を別々に監視。絵の位置はアニメーション用の横長の元画像と区別しました。390では自己紹介と Home の両方で枠と固定側を交差させ、共有操作を残して固定側だけが隠れることを確認。1280はカードの絵自体が画面に入った後と、冒頭に戻り絵が画面外に出た後を比較しました。320・390・1280の写真は文字200%。320では絵が見えるまでスクロールを要する場合があり、見切れだけを根拠にしません。問い合わせは固定側を設置しない比較対象です。表の右3列はこの候補自体の画像で、リンク集と本人の公開先は #1743 の反映前です。

| 幅 | 修正前 | 枠だけを保護 | 絵も照合 | 次へ進む | 閉じた後 |
| --- | --- | --- | --- | --- | --- |
| 320 | [修正前](contact/keyboard/320-guide-open.png) | [中間案](contact/partial/320-guide-open.png) | [open](contact/corrected/320-guide-open.png) | [forward](contact/corrected/320-guide-forward.png) | [escape](contact/corrected/320-guide-escape.png) |
| 390 | [修正前](contact/keyboard/390-guide-open.png) | [中間案](contact/partial/390-guide-open.png) | [open](contact/corrected/390-guide-open.png) | [forward](contact/corrected/390-guide-forward.png) | [escape](contact/corrected/390-guide-escape.png) |
| 1280 | [修正前](contact/keyboard/1280-guide-open.png) | [中間案](contact/partial/1280-guide-open.png) | [open](contact/corrected/1280-guide-open.png) | [forward](contact/corrected/1280-guide-forward.png) | [escape](contact/corrected/1280-guide-escape.png) |

### 旧 URL と作例への入口

| 幅 | 旧「作例」 | 修正後 | 旧「経歴」 | 修正後 |
| --- | --- | --- | --- | --- |
| 320 | [修正前](contact/alias-old/320-about-section-works-first.png) | [修正後](contact/alias-new/320-about-section-works-first.png) | [修正前](contact/alias-old/320-about-section-record-first.png) | [修正後](contact/alias-new/320-about-section-record-first.png) |
| 390 | [修正前](contact/alias-old/390-about-section-works-first.png) | [修正後](contact/alias-new/390-about-section-works-first.png) | [修正前](contact/alias-old/390-about-section-record-first.png) | [修正後](contact/alias-new/390-about-section-record-first.png) |
| 1280 | [修正前](contact/alias-old/1280-about-section-works-first.png) | [修正後](contact/alias-new/1280-about-section-works-first.png) | [修正前](contact/alias-old/1280-about-section-record-first.png) | [修正後](contact/alias-new/1280-about-section-record-first.png) |

同じ章の現行 URL だけでは見つからなかった例です。#1674 [4c9a76f8b8](https://github.com/rebuildup/my-web-2026/commit/4c9a76f8b8c1baa4cc40cf05b21cb50c8a37d969) で従来の #about-section-works・#about-section-record・#about-works を現行見出しへ対応付け。390の前二者は固定帯の下へ約16px、1280では約25・21px隠れました。修正後は見出し上端が固定帯下端に揃います。13種類の URL を3幅で初回と拒否後に照合。冒頭の身元表示は章見出しと別に読み、目次が表示される前の帯と比較しています。

[旧検査](https://github.com/rebuildup/my-web-2026/actions/runs/52087331984) は作例4点の題だけを読み上げ、隣に見えている説明を音声で指定できませんでした。[4b2995603f](https://github.com/rebuildup/my-web-2026/commit/4b2995603fc5c607b23bb14ab98520a7062f7067) で本人名と作例の表示文にアクセシブルな名前を合わせました。Tab 移動は、動的に要素が減ると通し番号が220から217に減っても、移動直後の同じ文書内では214から217へ進む例を確認。直前の実要素と比較し、実際にフォーカスが失われる負例と、前の装飾が減っても正常な正例を両方で検査。行頭との重なりは同じ横位置の離れたリンク全体を誤検出していたので、最初の文字を測り、文字を実際に下へ重ねた場合は固定側が退くことも確かめました。

## 未解消・未確認

公開先の訂正、文言判断、統合、凍結後と配備後の再検査は未了。問い合わせはプロフィール選択までの評価で、個別に連絡できたとの判定はしていません。ページ間で休止と受付を取り違えずに進めるか、制作依頼の改修後にもう一度確認します。
