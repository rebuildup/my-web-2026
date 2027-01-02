# 直接開いたページで用件を終えられるか

[#1815 の差戻し](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8279101438)に対する [#1821](https://github.com/rebuildup/my-web-2026/pull/1821) の比較資料。公開判定ではない。[変更前](../c97c5dd4c/frozen1740/)は凍結版、以下の変更後は各時点の CI ビルドを隔離環境で操作したもの。データの有無や読み込み時刻は異なる。画像の件数差を機能の増減とはみなさない。

| 用件 | 変更前 | 変更後と、残した操作 |
| --- | --- | --- |
| 本人に連絡する | [プロフィールと共有の X が競合](../c97c5dd4c/frozen1740/390-contact.webp) | [最初に選ぶのは本人の2アカウント](7a76142bb/captures/390-contact-settled.webp)。公開返信の注意を残した。X を使えない場合はリンク集へ進める。[共有を開いた時](7a76142bb/captures/820-contact-intent-and-privacy-share.webp)だけ投稿先が現れる。投稿はしていない。 |
| 作品を探し直す | [一覧](../c97c5dd4c/frozen1740/390-list.webp) | [検索結果なし](7a76142bb/followup/390-followup-portfolio-filter-empty.webp)から映像2件に戻る操作と全作品に戻る操作は別。共有は検索語を含む。反応は個々の検索結果ではなく一覧宛て。 |
| 動画を見る | [REEL の説明と担当・本文](../c97c5dd4c/frozen1740/390-reel.webp) | [REEL](7a76142bb/captures/390-reel-settled.webp)・[動いたっ！](7a76142bb/captures/390-ugoita-settled.webp)は、画面が追加した要約を省き、担当・時期・作者本文・外部視聴を残した。[タップ後の再生時刻](7a76142bb/actions/playback/results.json)は両方進み、後者は終端まで到達。 |
| 成果物を確かめる | [地図の詳細](../c97c5dd4c/frozen1740/390-campus.webp) | [先に GitHub と実機操作デモを選べる](7a76142bb/captures/390-campus-settled.webp)。デモは地図を操作するアプリではない。説明中のリンクは移動しない。 |
| 作者・配布先を知る | [About](../c97c5dd4c/frozen1740/390-about.webp)・[Home](../c97c5dd4c/frozen1740/390-home.webp) | [About の開発・配布](7a76142bb/captures/390-about-settled.webp)から BOOTH へ。[Links](7a76142bb/captures/1280-links-settled.webp)は開発欄の孤立した1項目をなくした。Homeの X は用途別の図形と読み上げ名、リンク集ではハンドルも残す。 |
| 文字数を調べる | [Tools](../c97c5dd4c/frozen1740/390-tools.webp) | [1つの起動先](7a76142bb/captures/1280-tools-settled.webp)を見出しと同じ幅にした。[14 B の結果](7a76142bb/captures/390-counter-input-result.webp)は入力欄と同時に見えない。日本語化・入力中の集計は別件 #1820。 |
| 保存・取消について調べる | [従来の解析への入口](../c97c5dd4c/frozen1740/390-analytics.webp) | [反応からは Cookie と記録](178b23baa/privacy-390-actor-cookie.webp)、[解析からは Google への送信](178b23baa/privacy-390-analytics-events.webp)を直接開く。詳細を読んでも同意しない。Cookie の削除と記録の削除は異なる。 |
| 開けないページから戻る | 戻り先だけを撮ると、404 自体を検査できない | [404 表示中](7a76142bb/captures/390-notfound-settled.webp)にホームの重複を確認し、[履歴での復帰](7a76142bb/followup/results.json)を別に記録。未公開作品の内容は見せない。 |

## 最後に変更した箇所

[e6eb8ad6b](https://github.com/rebuildup/my-web-2026/commit/e6eb8ad6b72fdd01e7f3dfb1db550d5c391e2307) では、画像を待つ間だけ選択欄に順番を表示する。選択中の作品名は大きな枠と読み上げ名に残す。実画像の応答を遅らせ、[到着前](e6eb8ad6b/home-320-pending-rail.webp)と[到着後](e6eb8ad6b/home-320-loaded-rail.webp)で同じ作品を比較した。[測定結果](e6eb8ad6b/delayed.json)は390px・320px文字200%とも選択欄と作品名の高さ・縦位置の変化が0px。ページ全体の撮影で選択が動いた試行は比較から外し、画面内だけを撮り直した。

この版の[統合試験](https://github.com/rebuildup/my-web-2026/actions/runs/53164083527)と文面の承認は別。文面の差分は87区間で、承認記録は未確認。全経路の画像をこの版で撮り直したとは扱わない。#1815 の再凍結・本番配備の証明でもない。

## 操作と反例

- [5a5ddff39 の全入口](5a5ddff39/routes.json)は各記録の `file` が同じフォルダの実画像。[390px の初回 Home](5a5ddff39/390-home-settled.webp)では、スクロールする前に背景の3作品が届いた。遅延中の別の画像要素もある。すべての画像が読み込み済みという判定ではない。
- 確認画面を中央に置いても、ブラウザが最初のリンクにフォーカスすると[説明の冒頭が見えない](5a5ddff39/reactions-320-chip-confirmation.webp)。[見出しに初期フォーカスを移した後](337041dd6/reactions-320-chip-confirmation.webp)は確認前に Cookie の説明が読める。[Tab で取りやめへ](337041dd6/reactions-320-chip-tab-cancel.webp)進み、[書き込みを伴わず起点へ戻った](337041dd6/reactions.json)。
- About の一番下で別ページへ移り、履歴で戻ると10pxずれる場合があった。反応を読み込む間だけ2行分を確保していたので、読み込んだ後も同じ高さを確保した。[390px での読み込み前後](337041dd6/about.json)は文書高がともに1417pxで、履歴復帰の検査は許容差を設けず通った。
- [CI に通った版](337041dd6/summary.json)でも、[長い作品名が画像の到着を待つ間に縦に伸びる](337041dd6/home-320-delayed-pending.webp)。[計測](337041dd6/delayed.json)ではサムネイルの幅は同じ52pxでも、読み込み後に選択欄の高さが390px幅で66px、320px・文字200%で465px縮んだ。幅の一致だけでなく、選択欄と作品名の高さ・縦位置を到着前後で比べる必要がある。

- [7a76142bb の直接訪問](7a76142bb/direct.json)は 390・820・1280px、11経路と対象外の1経路。[選択記録](7a76142bb/choices.json)の最初の検索試行は、件数を含むリンク名に一致せず失敗した。[再試行](7a76142bb/followup/results.json)には解除後の URL と404の遷移先を記録した。
- [初回追加・取消・失敗・再試行](7a76142bb/actions/reactions3/results.json)は隔離したローカルデータのみ。ピッカーと既存チップの両方で、決定前に取りやめた場合は書き込みも識別用 Cookie もない。追加後の取り消しでは識別子を作り直さない。確認画面が左上に寄る欠点があり、この時点の画像は最終配置の証明ではない。
- [動きの連続画像](7a76142bb/actions/motion/)は Home の主操作・フッター・About ナビ。[拡大時の操作](7a76142bb/actions/zoom/)は320px・文字200%。すべての端末や操作の保証ではない。
- [画像が届く途中](7a76142bb/captures/390-home-scroll.webp)と[404・通信失敗](7a76142bb/actions/media/)は別状態。画像 URL 自体がない場合の実ブラウザ確認は含まない。統計の SVG が200でも、データがなく代替文だけの場合がある。[178b23baa の再確認](178b23baa/home-390-profile.webp)では状態の二重表示を改め、[全画像が失敗したとき](178b23baa/zoom-all-failed-profile.webp)も GitHub に進める。外部通信を遮断し同梱の作品画像を使ったため、本番の画像配信や統計の健全性を示すものではない。

## 監督再審査への対応（1853773f9）

[comment-8297457147](https://github.com/rebuildup/my-web-2026/pull/1821#issuecomment-8297457147) の3件を、push 済み HEAD のローカル preview（390×844、ローカル D1 シード。GitHub 統計スナップショット行なし）で操作して記録した。[操作結果の要約](1853773f9/facts.json)。

- 追加リアクションのコントロールは、Material Symbols の顔アイコン（viewBox の1/3強しかインクが乗らずチップサイズで判読不能だった）をやめ、輪郭・目・口と小さな `+` を描いた専用グリフのアイコンのみボタンにした。読み上げ名「リアクションを追加」は維持。[Contact の追加コントロール](1853773f9/01-reaction-add-glyph.webp)と[グリフ単体](1853773f9/01b-reaction-add-glyph-closeup.webp)。
- 解析の設定は、ページ末尾の帯から共有クロームへ移した。決定済みのあとに現れる静かな入口（歯車アイコン、読み上げ名「解析の設定」）がナビの名簿の隣にあり、[ヘッダー内の位置](1853773f9/02b-consent-entry-header.webp)。押すと記録済みの状態を含むパネルが開き直す（[再オープン後](1853773f9/03-consent-panel-reopen.webp)）。未決定のあいだは従来どおりパネルだけが開き、入口も帯のコントロールも出ない。
- ポートフォリオの共有は結果側へ移した。絞り込み中は作品のそばに「絞り込み結果を共有」の disclosure が出て（[展開状態](1853773f9/05-portfolio-share-filtered.webp)）、末尾の帯の「表示中の一覧を共有」は絞り込みなしの一覧が実際に描かれたときだけ残る（[通常時](1853773f9/04-portfolio-share-all.webp)）。絞り込み結果が0件、または一覧の取得に失敗した場合は共有自体を出さず、リアクション対象は一覧のまま（[0件時](1853773f9/06-portfolio-share-empty.webp)）。

この版の CI 結果と文面承認は別。撮影はローカル preview であり、CI ビルドの隔離環境とはデータ条件が異なる（統計スナップショット行がないため GitHub バンド3件は正直な縮退で非表示）。#1815 の再凍結・本番配備の証明でもない。
