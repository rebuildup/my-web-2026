# Goal　作品を読んで、読みたい章と本人の入口に戻れるか

初めて自己紹介を開く人と、経歴への URL を受け取った人が同じ本人・時期・実績を読めること。発信先と共有、作品名とリンクを見間違えず、同意の詳細を読み終えたら自分の選択に戻れること。[#1740 の基準](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098719961) に従った mac 単独の事後監査です。以下はローカルの配信用ビルドで、公開中の状態と区別します。

## Proof　章の最初を読めない

#1660 [6380148753](https://github.com/rebuildup/my-web-2026/commit/63801487532fe1d88facacd5b1727d23ad08c5f8) → [71e96b00b8](https://github.com/rebuildup/my-web-2026/commit/71e96b00b879457214bdc51e9dbbd0d171b72ae4)。画面上部から「経歴」を選ぶ、または /about#about-section-career を直に開く。各幅とも高さ900、同意前、追加キー設定のない状態。先に経歴付近まで移動してから見出しを選ぶ旧検査は、既に目次の高さを予約した画面にしか触れていませんでした。

| 経路 | 修正前 | 修正後 |
| --- | --- | --- |
| 1280 冒頭から | [<img src="chapters/introPre/1280-entry.png" alt="見出しが隠れる 1280 冒頭から" width="400">](chapters/introPre/1280-entry.png) | [<img src="chapters/introActual/1280-entry.png" alt="経歴にフォーカスが当たる 1280 冒頭から" width="400">](chapters/introActual/1280-entry.png) |
| 1280 直リンク | [<img src="chapters/introPre/1280-direct.png" alt="見出しが隠れる 1280 直リンク" width="400">](chapters/introPre/1280-direct.png) | [<img src="chapters/introActual/1280-direct.png" alt="経歴にフォーカスが当たる 1280 直リンク" width="400">](chapters/introActual/1280-direct.png) |
| 390 冒頭から | [<img src="chapters/introPre/390-entry.png" alt="見出しが隠れる 390 冒頭から" width="216">](chapters/introPre/390-entry.png) | [<img src="chapters/introActual/390-entry.png" alt="経歴にフォーカスが当たる 390 冒頭から" width="216">](chapters/introActual/390-entry.png) |
| 390 直リンク | [<img src="chapters/introPre/390-direct.png" alt="見出しが隠れる 390 直リンク" width="216">](chapters/introPre/390-direct.png) | [<img src="chapters/introActual/390-direct.png" alt="経歴にフォーカスが当たる 390 直リンク" width="216">](chapters/introActual/390-direct.png) |
| 320 冒頭から | [<img src="chapters/introPre/320-entry.png" alt="見出しが隠れる 320 冒頭から" width="216">](chapters/introPre/320-entry.png) | [<img src="chapters/introActual/320-entry.png" alt="経歴にフォーカスが当たる 320 冒頭から" width="216">](chapters/introActual/320-entry.png) |
| 320 直リンク | [<img src="chapters/introPre/320-direct.png" alt="見出しが隠れる 320 直リンク" width="216">](chapters/introPre/320-direct.png) | [<img src="chapters/introActual/320-direct.png" alt="経歴にフォーカスが当たる 320 直リンク" width="216">](chapters/introActual/320-direct.png) |

- 390 の冒頭からの到着位置は画面上端から約47px、直リンクは約56px。ヘッダーと目次の下端は72pxで、「経歴」が隠れたまま旧サイトの年表への言及から読み始めてしまいます。1280 でも下端77pxに対して約52pxと56px。新版は全幅で目次の直下に見出し全文が収まり、フォーカスが到達した章を示します。先頭で目次を隠したときは上部の余白も戻ります。
- キーボードで章を移動した直後、先頭へ戻れない例がありました。フォーカス可能にしただけの途中案でも再発。章の見出しにいるときの Home キーで本文先頭にフォーカスと位置を戻し、次の Tab で本文の最初のリンクへ移ります。入力欄・通常のリンク・修飾キーつき操作は対象外。修正後の連続6回で復帰を確認しました。
- [操作検査](https://github.com/rebuildup/my-web-2026/blob/71e96b00b879457214bdc51e9dbbd0d171b72ae4/tests/browser/a11y/focus-obscured.spec.ts) は隠れた目次と表示中の両方で検査。[キーボード・履歴](https://github.com/rebuildup/my-web-2026/blob/71e96b00b879457214bdc51e9dbbd0d171b72ae4/tests/browser/public-shell/navigation.spec.ts) では目的地の見出し・選択中の章・復帰後のフォーカスを確認。標準書体で通っていた320幅・文字200%は Arial で英語の関心分野がはみ出しました。旧331pxから320pxに収まり、Verdana と等幅書体も確認。古い1行限定の作品名の例外は削除しました。

## Proof　静止後だけ読むと判定が逆になる

画像取得が失敗すると別の表示になるため、実際の表紙を使って Home を比較。1280×900、同じ作品を中央に置き、登場中85msと通常表示を読みました。比較は #1660 [7782e21a46](https://github.com/rebuildup/my-web-2026/commit/7782e21a46ecd73f7675fd8229ed68f7c3072389) 系と [6380148753](https://github.com/rebuildup/my-web-2026/commit/63801487532fe1d88facacd5b1727d23ad08c5f8) 系。画像順と版の対応は観察後に開示しました。

| 場面 | 変更前 | 変更後 |
| --- | --- | --- |
| 登場中 | [<img src="chapters/cap3/motion.png" alt="変更前の作品説明" width="385">](chapters/cap3/motion.png) | [<img src="chapters/capFixed/motion.png" alt="変更後の作品説明" width="385">](chapters/capFixed/motion.png) |
| 表示時 | [<img src="chapters/cap3/focus.png" alt="変更前の作品説明" width="385">](chapters/cap3/focus.png) | [<img src="chapters/capFixed/focus.png" alt="変更後の作品説明" width="385">](chapters/capFixed/focus.png) |

表示後はどちらも説明が読めます。途中では旧案の作品名と説明が背景に溶け、作品を開くリンクとの対応も追いにくくなります。旧案の85ms時点は不透明度0.554、説明と背景は2.42対1。文字が薄くなる演出を外し、移動は残しました。同じ時点で不透明度1、axe の色コントラスト違反はこの領域で1件から0件。表紙を表示できた場合と代替表示が出た場合を分けて検査します。

## Proof　同意・共有と本人の発信先

| 文字200%・320×568 | 修正前 | 修正後 |
| --- | --- | --- |
| 説明を閉じる | [<img src="chapters/coldWeakNav/about-200-details.png" alt="変更前 説明を閉じる" width="242">](chapters/coldWeakNav/about-200-details.png) | [<img src="chapters/coldNav3/about-200-details.png" alt="変更後 説明を閉じる" width="242">](chapters/coldNav3/about-200-details.png) |
| 共有の直下を読む | [<img src="chapters/coldWeakNav/home-200-reaction.png" alt="変更前 共有の直下を読む" width="242">](chapters/coldWeakNav/home-200-reaction.png) | [<img src="chapters/coldNav3/home-200-reaction.png" alt="変更後 共有の直下を読む" width="242">](chapters/coldNav3/home-200-reaction.png) |

説明が同意ボタンにかぶさった状態から、詳細の冒頭に「閉じる」があり、Escape とそのボタンの両方で説明の呼び出し元へ戻る形へ。リアクションが使えないときに「追加」を待ち続けた検査を #1744 [8c7f0885c7](https://github.com/rebuildup/my-web-2026/commit/8c7f0885c746cf8aae10403c4f0ebff931f6f4a5) で訂正。空欄・読み込み中・取得失敗を区別します。説明とリアクションのダイアログを一律に「リアクションの選択」と扱った別の検査も #1660 で分離しました。いずれも #1743 の本人リンク訂正前です。本人の確認には [誤誘導の比較](IDENTITY.md) を参照してください。

## Proof　作品一覧 → ツール → 戻る

#1667 [a283b89cef](https://github.com/rebuildup/my-web-2026/commit/a283b89cef66d18d744f0718df136eeb057663ac)。以前の [390幅のCI](https://github.com/rebuildup/my-web-2026/actions/runs/52071875005/job/161008937883) で、540px まで移動したのに193pxに戻る例が1回ありました。作品名を h2 の下だけで採取すると「すべて」表示では空配列同士の比較が通ります。実際のリンクを取り、空なら失敗させ、タイトルが載っている一覧を再読込しました。

| 画面 | 移動前 | 戻って通信が終わった後 |
| --- | --- | --- |
| 390×850 | [<img src="chapters/historyGroups/390-1500-before.png" alt="ツールに移動する前" width="196">](chapters/historyGroups/390-1500-before.png) | [<img src="chapters/historyGroups/390-1500.png" alt="1.5秒の遅延後に一覧へ復帰" width="196">](chapters/historyGroups/390-1500.png) |
| 1280×850 | [<img src="chapters/historyGroups/1280-1500-before.png" alt="ツールに移動する前" width="365">](chapters/historyGroups/1280-1500-before.png) | [<img src="chapters/historyGroups/1280-1500.png" alt="1.5秒の遅延後に一覧へ復帰" width="365">](chapters/historyGroups/1280-1500.png) |

ツールへ移る前後の、上端46pxから650pxまでにかかる作品リンクの URL と順序を比較。390幅は8件、1280幅は16件。追加遅延0・0.5・1.5秒の全条件で一覧の再取得を観測し、各 URL と順序、540px の位置が一致しました。上端の ae-devtools と FlashBeat v0.2 が同じ側に残ります。**表紙を取得できない検査環境**での履歴の検証です。端が見えただけの作品も含み、初見で選べた作品数には使いません。以前の一度のずれの原因は未確定です。

## Proof　新しい本人紹介も同じ経路で再検査

#1674 [f6350eb045](https://github.com/rebuildup/my-web-2026/commit/f6350eb0451bbda302c947fa1fcc9de7af2f1872)。章移動・ダイアログ・履歴と本人の内容を含むブラウザー検査27件が通過。経歴は PC では見出しの右、スマホでは直下に日付と所属が続きます。本人の役割と作例の照合は [人物と出典](PERSON.md)、表紙の照合は [作品と出典](COVERS.md) を参照してください。

| 到着先 | 冒頭のリンクから | 経歴の直リンクから |
| --- | --- | --- |
| 1280×900 | [<img src="chapters/introPersonNext/1280-entry.png" alt="自己紹介の経歴 1280" width="365">](chapters/introPersonNext/1280-entry.png) | [<img src="chapters/introPersonNext/1280-direct.png" alt="自己紹介の経歴 1280" width="365">](chapters/introPersonNext/1280-direct.png) |
| 390×900 | [<img src="chapters/introPersonNext/390-entry.png" alt="自己紹介の経歴 390" width="200">](chapters/introPersonNext/390-entry.png) | [<img src="chapters/introPersonNext/390-direct.png" alt="自己紹介の経歴 390" width="200">](chapters/introPersonNext/390-direct.png) |
| 320×900 | [<img src="chapters/introPersonNext/320-entry.png" alt="自己紹介の経歴 320" width="200">](chapters/introPersonNext/320-entry.png) | [<img src="chapters/introPersonNext/320-direct.png" alt="自己紹介の経歴 320" width="200">](chapters/introPersonNext/320-direct.png) |

#1743・#1610 を含む合成、凍結版、配備後はそれぞれ別の確認が必要です。ここでの結果は本番に反映されていません。
