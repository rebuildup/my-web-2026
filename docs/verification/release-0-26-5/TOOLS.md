# 用途からツールを選び、結果を取り出して戻る

## Goal

開く前の説明どおりに結果を得て、一覧や次の道具に移れること。#1560、#1570、#1676、#1740。**一覧の修正は採用候補。全15件で端末を問わず完遂できる状態には達していません。** 公開・統合・文言の確定は未了です。

## Proof

本番は rebuildup.dev で [87445e846f](https://github.com/rebuildup/my-web-2026/commit/87445e846f666e0f57e0bd334a3810e255800136) が main の時点、旧案は #1676 [a01b2013a7](https://github.com/rebuildup/my-web-2026/commit/a01b2013a7ce79e09e9965e03389f12aa50c03f5)。実装 [627e8babc4](https://github.com/rebuildup/my-web-2026/commit/627e8babc44595edb05ad30a39c5b133044759a3)、自己紹介の再取得の修正も含む先端 [2f9b60267d](https://github.com/rebuildup/my-web-2026/commit/2f9b60267ddc50b6cb54700bede1b4d6ee3b3d4b)。本番・旧案は事後評価。[比較条件](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098719961)を記録し直し、mac 単独で版名を伏せた画像も再読しました。別人のユーザーテスト、初見者の所要時間は主張しません。

- [2025 の一覧](https://github.com/rebuildup/my-web-2025/blob/ed1b9dff8d1e2c8df33dd747a0f5cdae3d7d00c2/src/app/tools/page.tsx) は外部2件を含む11件。旧入口を同名の現行機能とみなさず、下の各リポジトリの固定版とサイトに組み込んだ成果物で確認しました。
- 初回は Chromium、高さ900、文字100%、同意未選択。幅390・320ではタッチ、1280・1440ではポインター。全体と末尾は同意欄の影響を切り分け、文字200%も測定。画面に出ている名称、案内が全文入り押せるもの、実際に結果を得られたものを別々に扱います。
- 構成とアプリの操作は実装途中の一時合成（Git tree `4a867f20d60d8e3f2c01d1253f8c61deb4b9c8bc`）から、一覧の最終撮影・404・各タブとURLは `f0241ba4d9232fc1327a1eec318fd5fc896445d6` から。前者と [627e8babc4](https://github.com/rebuildup/my-web-2026/commit/627e8babc44595edb05ad30a39c5b133044759a3) の配信物、一覧の表示部分、iframe本体は同一。後者からの差は自己紹介の表現・出典・再取得と検査です。#1743 と #1610 を含む全体の凍結版ではありません。

### 何を選ぶか

| 本番 | 旧案 | 修正案 |
| --- | --- | --- |
| [<img src="tools/production/1280-first.png" alt="本番 1280" width="290">](tools/production/1280-first.png) | [<img src="tools/initial/1280-first.png" alt="旧案 1280" width="290">](tools/initial/1280-first.png) | [<img src="tools/candidate/1280-first.png" alt="修正案 1280" width="290">](tools/candidate/1280-first.png) |
| [<img src="tools/production/390-first.png" alt="本番 390" width="183">](tools/production/390-first.png) | [<img src="tools/initial/390-first.png" alt="旧案 390" width="183">](tools/initial/390-first.png) | [<img src="tools/candidate/390-first.png" alt="修正案 390" width="183">](tools/candidate/390-first.png) |

| 幅 | 本番の名称／用途まで | 旧案の名称／用途まで | 修正案の名称／用途まで | 全文が切れる旧案の数 | 文字200%の横はみ出し　本番→旧案→修正案 |
| --- | --- | --- | --- | --- | --- |
| 1280 | 2／0 | 3／0 | 7／7 | 13 | 0→0→0 |
| 1440 | 2／0 | 3／0 | 7／7 | 13 | 0→0→0 |
| 390 | 0／0 | 4／0 | 4／4 | 15 | 56→23→0 |
| 320 | 0／0 | 4／0 | 4／3 | 15 | 126→93→0 |

各版で15個の正規リンクとその版の説明全文を照合し、名前・用途・押す面が同意欄に隠れず、端と中央でそのリンクに当たることを条件にしました。最初の測定では main の中に限っていたため、本文領域のない本番で15リンクをすべて見落としました。文書全体からの再採取、見切れと余白の当たり判定、本文領域の独立検査に変更。旧案の画面見本では名称の下の用途が省略され、枠の端を押しても移動できません。旧案に対する操作検査は3条件で失敗しました。

修正案では文書、画像・QR、映像・音声、集中・練習を見出しにし、ピクトグラム、名称、動作と制限を一つのリンク内に収めました。PCで一段目の文書4件を読み比べられ、SPは同じ順のまま一列です。全体の順序とヘッダー直下の移動も確認しました。SPは文字数の入力欄と集計を同時に見られず、結果まで縦移動が必要です。末尾はマスコットが共有欄左下の白い面に重なります。操作への影響は問い合わせと合わせて追跡します。

| 条件 | 本番 | 旧案 | 修正案 |
| --- | --- | --- | --- |
| 全体 | [本番 1280](tools/production/1280-whole.png) | [旧案 1280](tools/initial/1280-whole.png) | [修正案 1280](tools/candidate/1280-whole.png) |
| 全体 | [本番 390](tools/production/390-whole.png) | [旧案 390](tools/initial/390-whole.png) | [修正案 390](tools/candidate/390-whole.png) |
| 全体 | [本番 1440](tools/production/1440-whole.png) | [旧案 1440](tools/initial/1440-whole.png) | [修正案 1440](tools/candidate/1440-whole.png) |
| 全体 | [本番 320](tools/production/320-whole.png) | [旧案 320](tools/initial/320-whole.png) | [修正案 320](tools/candidate/320-whole.png) |
| 初回 | [本番 1440](tools/production/1440-first.png) | [旧案 1440](tools/initial/1440-first.png) | [修正案 1440](tools/candidate/1440-first.png) |
| 初回 | [本番 320](tools/production/320-first.png) | [旧案 320](tools/initial/320-first.png) | [修正案 320](tools/candidate/320-first.png) |
| 末尾 | [本番 390](tools/production/390-foot.png) | [旧案 390](tools/initial/390-foot.png) | [修正案 390](tools/candidate/390-foot.png) |
| 文字200% | [本番 390](tools/production/390-large.png) | [旧案 390](tools/initial/390-large.png) | [修正案 390](tools/candidate/390-large.png) |
| 末尾 | [本番 1280](tools/production/1280-foot.png) | [旧案 1280](tools/initial/1280-foot.png) | [修正案 1280](tools/candidate/1280-foot.png) |
| 文字200% | [本番 1280](tools/production/1280-large.png) | [旧案 1280](tools/initial/1280-large.png) | [修正案 1280](tools/candidate/1280-large.png) |
| 末尾 | [本番 320](tools/production/320-foot.png) | [旧案 320](tools/initial/320-foot.png) | [修正案 320](tools/candidate/320-foot.png) |
| 文字200% | [本番 320](tools/production/320-large.png) | [旧案 320](tools/initial/320-large.png) | [修正案 320](tools/candidate/320-large.png) |

### 開いた後の結果

操作は本番への書き込みを伴わないローカルビルドで実施。外部への取得と送信を止め、マイクは仮想入力または拒否、貼り付けはブラウザー内の隔離した試験用バッファを使用しました。PC・SPの各行は初期画面、操作後、戻った先を順にたどれます。アプリ名は配布元の固定版です。

| ツールと原典 | 入力・実際の出力・残る問題 | 1280 | 390 |
| --- | --- | --- | --- |
| [ProtoType](https://github.com/rebuildup/ProtoType/tree/5fcfd4a2affa4730e7dc13d78834402ffdf7bd70) | PCで名前を入力し問題に進み、誤打前後を撮影。SPはキーボード入力を補っても描画領域が左右に165pxずつはみ出し、閉じる操作が画面外。タッチだけでは遊べない。 | [開く](tools/actions/prototype/1280-entry.png) [選択](tools/actions/prototype/1280-modes.png) [出題](tools/actions/prototype/1280-question.png) [誤打](tools/actions/prototype/1280-typos.png) [結果](tools/actions/prototype/1280-result.png) [一覧へ](tools/actions/prototype/1280-back.png) | [開く](tools/actions/prototype/390-entry.png) [選択](tools/actions/prototype/390-modes.png) [出題](tools/actions/prototype/390-question.png) [誤打](tools/actions/prototype/390-typos.png) [結果](tools/actions/prototype/390-result.png) [一覧へ](tools/actions/prototype/390-back.png) |
| [readmark](https://github.com/rebuildup/readmark/tree/36ccd863956e63079e3c239a2bd901040b78084b) | 作成した2ページのPDFを選択。青い四角、Blue square 1 と 1 / 2 を確認。履歴の途中で書庫を経て一覧へ。閉じた後は再選択。 | [開く](tools/actions/readmark/1280-entry.png) [読込](tools/actions/readmark/1280-loaded.png) [結果](tools/actions/readmark/1280-result.png) [一覧へ](tools/actions/readmark/1280-back.png) | [開く](tools/actions/readmark/390-entry.png) [読込](tools/actions/readmark/390-loaded.png) [結果](tools/actions/readmark/390-result.png) [一覧へ](tools/actions/readmark/390-back.png) |
| [Text Counter](https://github.com/rebuildup/tool-text-counter/tree/b0c7ba203df7d822a87387d367fd1415d13382e6) | ABC 12、空行、日本。10文字、空白を除き9文字、3行、2段落、UTF-8で14バイト。コピーは同一の10文字。トークン数は出ない。 | [開く](tools/actions/text-counter/1280-entry.png) [結果](tools/actions/text-counter/1280-result.png) [一覧へ](tools/actions/text-counter/1280-back.png) | [開く](tools/actions/text-counter/390-entry.png) [結果](tools/actions/text-counter/390-result.png) [一覧へ](tools/actions/text-counter/390-back.png) |
| [Color Palette](https://github.com/rebuildup/tool-color-palette/tree/b3fed92bac4a6d32b48be21c35ad8b8239d4d5e5) | 3色を生成し1色をコピー後に保存。貼り付けた値が生成色に一致。PC は #a99039、SP は #de6a09。保存欄で3色1組を確認。 | [開く](tools/actions/color-palette/1280-entry.png) [生成](tools/actions/color-palette/1280-generated.png) [結果](tools/actions/color-palette/1280-result.png) [一覧へ](tools/actions/color-palette/1280-back.png) | [開く](tools/actions/color-palette/390-entry.png) [生成](tools/actions/color-palette/390-generated.png) [結果](tools/actions/color-palette/390-result.png) [一覧へ](tools/actions/color-palette/390-back.png) |
| [Sequential PNG Preview](https://github.com/rebuildup/tool-sequential-png-preview/tree/ddec2729d8b244ebab3370d2eccb95be25e2a43a) | 128×112の2枚を逆順に渡し、再生・停止後の個別PNGはファイル名順で元の各バイトに一致。GIFとMP4は未実装の通知だけで保存できない。 | [開く](tools/actions/sequential-png-preview/1280-entry.png) [読込](tools/actions/sequential-png-preview/1280-loaded.png) [停止](tools/actions/sequential-png-preview/1280-paused.png) [出力](tools/actions/sequential-png-preview/1280-export.png) [結果](tools/actions/sequential-png-preview/1280-result.png) [一覧へ](tools/actions/sequential-png-preview/1280-back.png) | [開く](tools/actions/sequential-png-preview/390-entry.png) [読込](tools/actions/sequential-png-preview/390-loaded.png) [停止](tools/actions/sequential-png-preview/390-paused.png) [出力](tools/actions/sequential-png-preview/390-export.png) [結果](tools/actions/sequential-png-preview/390-result.png) [一覧へ](tools/actions/sequential-png-preview/390-back.png) |
| [SVG to TSX](https://github.com/rebuildup/tool-svg2tsx/tree/6289e2c89a484c3a31bd9b8cba368d6b38c414a0) | 20×20、色 #336699 の長方形を変換。Reactコンポーネントのコードを貼り付け。利用者のアプリでのビルドは未検証。 | [開く](tools/actions/svg2tsx/1280-entry.png) [結果](tools/actions/svg2tsx/1280-result.png) [一覧へ](tools/actions/svg2tsx/1280-back.png) | [開く](tools/actions/svg2tsx/390-entry.png) [結果](tools/actions/svg2tsx/390-result.png) [一覧へ](tools/actions/svg2tsx/390-back.png) |
| [Business Mail Block](https://github.com/rebuildup/tool-business-mail-block/tree/1495b2e5feae6b4d38e1d985e1066b2913d39391) | PCは Space と右矢印。SPで全件のままのドラッグは失敗。初回挨拶を検索後にタッチで移動し、Sample・Test を含む下書きを貼り付け。送信なし。 | [開く](tools/actions/business-mail-block/1280-entry.png) [下書き](tools/actions/business-mail-block/1280-composition.png) [結果](tools/actions/business-mail-block/1280-result.png) [一覧へ](tools/actions/business-mail-block/1280-back.png) | [開く](tools/actions/business-mail-block/390-entry.png) [下書き](tools/actions/business-mail-block/390-composition.png) [結果](tools/actions/business-mail-block/390-result.png) [一覧へ](tools/actions/business-mail-block/390-back.png) |
| [Code Type p5](https://github.com/rebuildup/tool-code-type-p5/tree/a88c7aa136d769dfdee5bc36dfa919415643325e) | let value = 42 を入力して連番ZIPを展開。320×180の5枚を確認。先頭と末尾も表示。 | [開く](tools/actions/code-type-p5/1280-entry.png) [設定](tools/actions/code-type-p5/1280-settings.png) [結果](tools/actions/code-type-p5/1280-result.png) [先頭](tools/actions/code-type-p5/1280-00000.png) [末尾](tools/actions/code-type-p5/1280-00004.png) [一覧へ](tools/actions/code-type-p5/1280-back.png) | [開く](tools/actions/code-type-p5/390-entry.png) [設定](tools/actions/code-type-p5/390-settings.png) [結果](tools/actions/code-type-p5/390-result.png) [先頭](tools/actions/code-type-p5/390-00000.png) [末尾](tools/actions/code-type-p5/390-00004.png) [一覧へ](tools/actions/code-type-p5/390-back.png) |
| [Fillgen](https://github.com/rebuildup/tool-fillgen/tree/5829b6b2e5c1246e9187151a72e2249853b500a7) | 見出し「# 色」だけでは問題文がHTMLから消える。「### 練習」の節を作ると「海の色は」と「青」をHTMLとReactの両方から取得できる。 | [開く](tools/actions/fillgen/1280-entry.png) [設問](tools/actions/fillgen/1280-preview.png) [HTML](tools/actions/fillgen/1280-html.png) [React](tools/actions/fillgen/1280-react.png) [一覧へ](tools/actions/fillgen/1280-back.png) | [開く](tools/actions/fillgen/390-entry.png) [設問](tools/actions/fillgen/390-preview.png) [HTML](tools/actions/fillgen/390-html.png) [React](tools/actions/fillgen/390-react.png) [一覧へ](tools/actions/fillgen/390-back.png) |
| [QR Generator](https://github.com/rebuildup/tool-qr-generator/tree/2149f8721d75618d65dc840b816da0e10f100df9) | https://rebuildup.dev/about をPNGとSVGで保存。SVGは再描画し、両形式とも256×256の画像から別の読み取り器で入力URLを復元。 | [開く](tools/actions/qr-generator/1280-entry.png) [結果](tools/actions/qr-generator/1280-result.png) [出力](tools/actions/qr-generator/1280-export.png) [SVG再描画](tools/actions/qr-generator/1280-from-svg.png) [一覧へ](tools/actions/qr-generator/1280-back.png) | [開く](tools/actions/qr-generator/390-entry.png) [結果](tools/actions/qr-generator/390-result.png) [出力](tools/actions/qr-generator/390-export.png) [SVG再描画](tools/actions/qr-generator/390-from-svg.png) [一覧へ](tools/actions/qr-generator/390-back.png) |
| [Pomodoro](https://github.com/rebuildup/tool-pomodoro/tree/bbae9a05d544ee90ac45b2abb800dec35a5a149c) | 開始→一時停止→再開。両方で停止中は値を保持するが、再開で15分の先頭に戻る。一時停止を含む作業は未達。 | [開く](tools/actions/pomodoro/1280-entry.png) [開始](tools/actions/pomodoro/1280-run.png) [一時停止](tools/actions/pomodoro/1280-pause.png) [再開](tools/actions/pomodoro/1280-resume.png) [一覧へ](tools/actions/pomodoro/1280-back.png) | [開く](tools/actions/pomodoro/390-entry.png) [開始](tools/actions/pomodoro/390-run.png) [一時停止](tools/actions/pomodoro/390-pause.png) [再開](tools/actions/pomodoro/390-resume.png) [一覧へ](tools/actions/pomodoro/390-back.png) |
| [History Quiz](https://github.com/rebuildup/tool-history-quiz/tree/d79bdc1b29cbe013c40ab5429983650348efa925) | 最初の設問に sample と入力、採点で誤り。大東亜共栄圏を入れて正解表示と解答を確認。問題の史実の全面監査は含まない。 | [開く](tools/actions/history-quiz/1280-entry.png) [誤答](tools/actions/history-quiz/1280-incorrect.png) [正答](tools/actions/history-quiz/1280-correct.png) [結果](tools/actions/history-quiz/1280-result.png) [一覧へ](tools/actions/history-quiz/1280-back.png) | [開く](tools/actions/history-quiz/390-entry.png) [誤答](tools/actions/history-quiz/390-incorrect.png) [正答](tools/actions/history-quiz/390-correct.png) [結果](tools/actions/history-quiz/390-result.png) [一覧へ](tools/actions/history-quiz/390-back.png) |
| [Pi Game](https://github.com/rebuildup/tool-pi-game/tree/3c1116ee428d9d9b18866b1e9bafa68c34abb23a) | 3.14 の次に 9 を入力。3桁、正しい並び3.141、再挑戦の案内を確認。 | [開く](tools/actions/pi-game/1280-entry.png) [正答](tools/actions/pi-game/1280-correct.png) [不一致](tools/actions/pi-game/1280-wrong.png) [一覧へ](tools/actions/pi-game/1280-back.png) | [開く](tools/actions/pi-game/390-entry.png) [正答](tools/actions/pi-game/390-correct.png) [不一致](tools/actions/pi-game/390-wrong.png) [一覧へ](tools/actions/pi-game/390-back.png) |
| [AE Expression](https://github.com/rebuildup/tool-ae-expression/tree/56bbbbd6174c1baee5b542565466f8154ad633ed) | Wiggle を選び、wiggle(2, 50) を貼り付け。After Effectsでの実行は未検証。 | [開く](tools/actions/ae-expression/1280-entry.png) [結果](tools/actions/ae-expression/1280-result.png) [一覧へ](tools/actions/ae-expression/1280-back.png) | [開く](tools/actions/ae-expression/390-entry.png) [結果](tools/actions/ae-expression/390-result.png) [一覧へ](tools/actions/ae-expression/390-back.png) |
| [Mic Level](https://github.com/rebuildup/tool-mic-level/tree/36043c2195e92af1044cf59fbb26714c4ac84c72) | PCは仮想マイクで5秒間測定し推奨ゲイン変更を確認。SPは許可を拒み、拒否の表示を確認。実音声・端末の測定精度は未検証。 | [開く](tools/actions/mic-level/1280-entry.png) [権限](tools/actions/mic-level/1280-request.png) [結果](tools/actions/mic-level/1280-result.png) [一覧へ](tools/actions/mic-level/1280-back.png) | [開く](tools/actions/mic-level/390-entry.png) [権限](tools/actions/mic-level/390-request.png) [一覧へ](tools/actions/mic-level/390-back.png) |

- 入力後のText Counterは「文字数・行数・段落数・バイト数」を値で照合。トークン数を予告してもiframeの表示検査は通りました。用途が切れると、日本語の単語数が概算という制約が読めません。ページ上の説明だけでなく、[一覧のテスト](https://github.com/rebuildup/my-web-2026/blob/2f9b60267ddc50b6cb54700bede1b4d6ee3b3d4b/tests/browser/tools/index.spec.ts)で実結果を確認します。
- Fillgen は[節がない失敗例](tools/actions/fillgen/1280-without-section.png)も保持。見出しと問題だけでは出力から設問が抜けます。業務メールは[全件表示](tools/actions/business-mail-block/390-without-filter.png)と[検索後](tools/actions/business-mail-block/390-filtered.png)を比較しました。
- タイマーで停止中の2点だけを見る検査は通ります。残り秒は PC 896.88 → 896.88 → 899.73、SP 896.20 → 896.20 → 899.75。停止中の2点と再開直後の3点で初期化を検出。ゲームは390幅で閉じるボタンの左端が約490px。入力補助で描画できても、タッチで完遂した扱いにはしません。
- 全30経路で元のツールを押せるところまで戻りました。readmark は書庫を含めて戻る操作が2回、他は1回。#911・#914 の全画面と直接表示は維持しています。外部のアプリ本体は変更していません。
- フレーム内の外部リンクは ProtoType の旧サイト、GitHub、開発用 X と Mic Level の OBS 説明。ゲームの Google Fonts・Adobe、Code Type p5 の jsDelivr 宛の要求を送出前に観測し、開く前に案内しました。通信成功や外部の権限付与は未確認です。

### 履歴、検索、見つからない場合

| 幅 | 本番 | 候補 |
| --- | --- | --- |
| 390 | [初回](tools/missing/production/390-first.png) [200%](tools/missing/production/390-large.png) [拡大後](tools/missing/production/390-button.png) [一覧へ](tools/missing/production/390-returned.png) | [初回](tools/missing/actions/390-first.png) [200%](tools/missing/actions/390-large.png) [拡大後](tools/missing/actions/390-button.png) [一覧へ](tools/missing/actions/390-returned.png) |
| 1280 | [初回](tools/missing/production/1280-first.png) [200%](tools/missing/production/1280-large.png) [拡大後](tools/missing/production/1280-button.png) [一覧へ](tools/missing/production/1280-returned.png) | [初回](tools/missing/actions/1280-first.png) [200%](tools/missing/actions/1280-large.png) [拡大後](tools/missing/actions/1280-button.png) [一覧へ](tools/missing/actions/1280-returned.png) |
| 320 | [初回](tools/missing/production/320-first.png) [200%](tools/missing/production/320-large.png) [拡大後](tools/missing/production/320-button.png) [一覧へ](tools/missing/production/320-returned.png) | [初回](tools/missing/actions/320-first.png) [200%](tools/missing/actions/320-large.png) [拡大後](tools/missing/actions/320-button.png) [一覧へ](tools/missing/actions/320-returned.png) |

存在しない slug に準備中の可能性を示すのは誤りです。準備中の登録なら200、未登録なら404です。案内をURL確認と一覧からの選び直しに変更し、本文の目印と見出しを付けました。画面を拡大し、ボタンまでスクロールした上でも3幅とも15件の一覧まで戻れました。本番も復帰は可能ですが、320幅・200%では56pxはみ出します。アプリを表示する場合は画面を占有し、回復用の見出しやナビを付けません。

旧検査は一覧から本文領域が消えても例外で通り、静的な共有タグの存在からは古い案内文を識別できませんでした。例外を取り除き、欠落させた入力を検出することを検査。実際の応答で一覧、未登録、15件と共有カードを照合し、変更前の18件の不一致を確認。修正後は各ツールの名称、説明、正規URLと noindex、未登録の404と正規URLなしを確認しました。[応答の検査](https://github.com/rebuildup/my-web-2026/blob/2f9b60267ddc50b6cb54700bede1b4d6ee3b3d4b/tests/contract/tools/public-projection.test.ts) ／ [本文領域の反例](https://github.com/rebuildup/my-web-2026/blob/2f9b60267ddc50b6cb54700bede1b4d6ee3b3d4b/scripts/check-a11y/landmarks/deep.test.mjs)

実施時は準備中・表示不可の登録がなく、実配信の準備中を開く検査は1件省略。合成データでの分類検査は、実際の画面での復帰の証明には使いません。用途ごとの全件列挙により C-8 の記録対象は2箇所から5箇所になりました。#1684 で検査が許すべき一覧と、無制限な追加を区別して再点検します。

### 経歴の説明と出典を確認

| 経歴への移動 | 章を選んだ後 | 直接開いた後 |
| --- | --- | --- |
| 1280 | [経歴を選ぶ](tools/about/1280-entry.png) | [経歴へ直接](tools/about/1280-direct.png) |
| 390 | [経歴を選ぶ](tools/about/390-entry.png) | [経歴へ直接](tools/about/390-direct.png) |
| 320 | [経歴を選ぶ](tools/about/320-entry.png) | [経歴へ直接](tools/about/320-direct.png) |

[旧表示](CHAPTERS.md)にあった「個人サイトの新版を公開」を、[初回の公開記録](https://github.com/rebuildup/my-web-2026/pull/3) が裏付ける基盤の公開に限定。[プロフィールの事後評価](PERSON.md)のうち、SDKについてはリンク先が[開発環境についての説明](https://github.com/rebuildup/Ae_MultiSlicer/blob/c5bf994b6de6f562564037aed00902ef50e51fd7/README.md#L1-L4)であることを明記しました。経歴の画像は文言訂正後、SDK のリンク名変更より前です。#1674 [46a029c112](https://github.com/rebuildup/my-web-2026/commit/46a029c112c9837a06f92088c3ee653bc56431be)。

### 作品を読み込めないときの復帰

[前回のCI](https://github.com/rebuildup/my-web-2026/actions/runs/52079601438) で「プロフィールも500になる」「英語の内部名の最初の4字があれば作業が一致」の前提が崩れました。作品だけが取得できなくても、他のプロフィール、近況、お問い合わせが使える200が正しい状態です。従来はエラー文の存在からは読み直せるか分からず、押しても同じページの見出しへ動くだけで取得は0回でした。

[作品だけ失敗したときの応答と内部情報の非開示](https://github.com/rebuildup/my-web-2026/blob/46a029c112c9837a06f92088c3ee653bc56431be/tests/contract/errors/redaction.test.ts) と [近況の比較](https://github.com/rebuildup/my-web-2026/blob/46a029c112c9837a06f92088c3ee653bc56431be/tests/contract/platform/home-consistency.test.ts) を変更しました。後者では自己紹介と /now の本文で、サイト移行、Tastile、After Effects、AI エージェントのそれぞれについて対象と作業を一緒に読みます。見出しだけ、別の対象との組み替え、休止中の記録や重複を反例にしました。プロフィールのリンク名、AI の説明と[読み直す動作](https://github.com/rebuildup/my-web-2026/blob/46a029c112c9837a06f92088c3ee653bc56431be/src/about/components/AboutPage.tsx) を [46a029c112](https://github.com/rebuildup/my-web-2026/commit/46a029c112c9837a06f92088c3ee653bc56431be) までで修正しました。

| 条件 | 変更前 | 変更後 |
| --- | --- | --- |
| 1280 通常 | [失敗](tools/recovery/before/1280-default-failed.png) ／ [押した後](tools/recovery/before/1280-default-after.png) | [失敗](tools/recovery/after/1280-default-failed.png) ／ [押した後](tools/recovery/after/1280-default-after.png) ／ [作品の位置へ移動](tools/recovery/after/1280-default-works.png) |
| 1280 作品へ直接 | [失敗](tools/recovery/before/1280-direct-failed.png) ／ [押した後](tools/recovery/before/1280-direct-after.png) | [失敗](tools/recovery/after/1280-direct-failed.png) ／ [押した後](tools/recovery/after/1280-direct-after.png) ／ [作品の位置へ移動](tools/recovery/after/1280-direct-works.png) |
| 1280 JavaScript 無効 | [失敗](tools/recovery/before/1280-nojs-failed.png) ／ [押した後](tools/recovery/before/1280-nojs-after.png) | [失敗](tools/recovery/after/1280-nojs-failed.png) ／ [押した後](tools/recovery/after/1280-nojs-after.png) ／ [作品の位置へ移動](tools/recovery/after/1280-nojs-works.png) |
| 1280 障害が継続 | [失敗](tools/recovery/before/1280-persist-failed.png) ／ [押した後](tools/recovery/before/1280-persist-after.png) | [失敗](tools/recovery/after/1280-persist-failed.png) ／ [押した後](tools/recovery/after/1280-persist-after.png) |
| 390 通常 | [失敗](tools/recovery/before/390-default-failed.png) ／ [押した後](tools/recovery/before/390-default-after.png) | [失敗](tools/recovery/after/390-default-failed.png) ／ [押した後](tools/recovery/after/390-default-after.png) ／ [作品の位置へ移動](tools/recovery/after/390-default-works.png) |
| 390 作品へ直接 | [失敗](tools/recovery/before/390-direct-failed.png) ／ [押した後](tools/recovery/before/390-direct-after.png) | [失敗](tools/recovery/after/390-direct-failed.png) ／ [押した後](tools/recovery/after/390-direct-after.png) ／ [作品の位置へ移動](tools/recovery/after/390-direct-works.png) |
| 390 JavaScript 無効 | [失敗](tools/recovery/before/390-nojs-failed.png) ／ [押した後](tools/recovery/before/390-nojs-after.png) | [失敗](tools/recovery/after/390-nojs-failed.png) ／ [押した後](tools/recovery/after/390-nojs-after.png) ／ [作品の位置へ移動](tools/recovery/after/390-nojs-works.png) |
| 390 障害が継続 | [失敗](tools/recovery/before/390-persist-failed.png) ／ [押した後](tools/recovery/before/390-persist-after.png) | [失敗](tools/recovery/after/390-persist-failed.png) ／ [押した後](tools/recovery/after/390-persist-after.png) |

- 同じ端末幅・高さ900で、作品テーブルのない隔離したローカル環境を先に表示。PC は Enter、SP はタップ。「読み直す」後の文書だけが作品を取得できる状態を作り、障害が継続する場合も比較。変更前はツール側の一時構成 `f0241ba4d9232fc1327a1eec318fd5fc896445d6`、変更後は [2f9b60267d](https://github.com/rebuildup/my-web-2026/commit/2f9b60267ddc50b6cb54700bede1b4d6ee3b3d4b) と同じツリーです。直リンクは /about#about-works。すべて初回は操作箇所に移動した画像です。
- 押した後に /about を1回要求し、復旧した全条件で my-web-2025、MultiSlicer、Aulymo、REEL 2025 の4件に正しくつながります。継続時は本文も再試行も残りました。文書を開き直すため、先頭から作品への移動は残ります。追加画像はセクションまで手動でスクロールしており、見出しが固定帯の下に来る例があります。直リンクそのものの着地とは区別します。
- 障害試験では外部通信を止めており、画像の取得は別判定です。#1610・#1743・#1679 を含む合成版（ツリー `5aa6346cc72f99c526d778432c75ff543e5a5f79`）でスクリプトと画像の取得を止めた場合は [1280 の代替文](tools/recovery/combined/1280-no-image.png) ／ [390 の代替文](tools/recovery/combined/390-no-image.png)。2つの表紙に説明、4作品に本文と詳細リンクがありました。[表紙との突き合わせ](GALLERY.md)は成功時を含む別の比較です。
