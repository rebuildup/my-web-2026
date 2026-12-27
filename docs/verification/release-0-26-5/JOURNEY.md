# 本人と作品を確かめて次のページへ進む

## Goal

[公開中の誤誘導 #1739](https://github.com/rebuildup/my-web-2026/issues/1739) を他の変更から切り離したまま、ほかの候補と一緒にも確認しました。最初に誰のサイトかを確かめ、作品や本人の掲載先を選び、読んでいる章や戻る位置を失わず移動できることを判定します。

## Proof

比較は [条件と追加時刻](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098719961)、[本番と #1743](IDENTITY.md)、[旧ヘッダー](NAVIGATION.md)、[通知](FEEDBACK.md)、[初期 HTML と横送り](PROFILE.md) を参照。既知の画面は事後監査です。mac 単独で版名と順を伏せて画像を先に読み、対応表と数値、コードを照合しました。独立した別人による利用試験や所要時間の推定ではありません。

基準は本番 87445e846f、次期枝 1d49e8068b。以下の「合成」は #1744 [d9ec8f4702](https://github.com/rebuildup/my-web-2026/commit/d9ec8f470276d4f0f8c011a466399aa54afaa80e) を含む #1660 [32ce3d59ca](https://github.com/rebuildup/my-web-2026/commit/32ce3d59ca324da419150c752bb99a2f9c79443c) に #1743 [ed2188a50e](https://github.com/rebuildup/my-web-2026/commit/ed2188a50ef85ea595b513056c96341c3ec8afce) を合わせた tree 6dc703c4102d155505b58719ca9e65ddf04945ae です。#1667・#1674 以降、後述する集計画像の修正はまだ含みません。Chromium、日本語、標準倍率、高さ 900、ライト。ローカルの読み取り専用ビルドの静的配信物と Worker バンドルが本番向けビルドと同一であることを確認。接続設定とビルドの識別子は別です。公開データを読み、外部リンクの選択は要求先の記録までで止めています。

### どの相手・何の用件か

| 幅 | Home | 自己紹介 | リンク集 |
| --- | --- | --- | --- |
| 390 | [拒否後の全体](journey/identity/390/home-full.png) · [作者の掲載先](journey/identity/390/home-accounts.png) · [共有との区切り](journey/identity/390/home-foot.png) | [拒否後の全体](journey/identity/390/about-full.png) · [末尾の本人欄](journey/identity/390/about-accounts.png) · [反応と共有](journey/identity/390/about-foot.png) | [同意前の全体](journey/identity/390/links-page.png) · [X の用途](journey/identity/390/links-purpose.png) · [店名](journey/identity/390/links-shop.png) · [競技](journey/identity/390/links-competition.png) |
| 1280 | [拒否後の全体](journey/identity/1280/home-full.png) · [作者の掲載先](journey/identity/1280/home-accounts.png) · [共有との区切り](journey/identity/1280/home-foot.png) | [拒否後の全体](journey/identity/1280/about-full.png) · [末尾の本人欄](journey/identity/1280/about-accounts.png) · [反応と共有](journey/identity/1280/about-foot.png) | [同意前の全体](journey/identity/1280/links-page.png) · [X の用途](journey/identity/1280/links-purpose.png) · [店名](journey/identity/1280/links-shop.png) · [競技](journey/identity/1280/links-competition.png) |

本人の活動先を技術の 361do_sleep と映像・デザインの 361do_design に分け、販売は 361do.booth.pm、競技は AtCoder の rebuild へ。本人・旧サイト・店舗側の根拠と未判定の範囲は [本人リンク](IDENTITY.md) に記録。初期 HTML・表示後のリンクと自己紹介の Person を照合し、キー・タップによる実際の行き先も Home 5、リンク集 4、自己紹介 3 ずつ確認。SNS のログイン後の状態や私信の受信可否を保証しません。

PC は作品の背景から本人の呼称、作例、出典、共有、本人の外部先へ進めます。SP は共有が白地、本人の X は罫線の下の samuido にまとまり、用途がその場で読めます。一方、左右に同じマスコットが出ると手掛かりが競合します。リンク集は長いアカウント行の右端が遠く、「verified channel 一覧」は送れるとの誤解を招きます。自己紹介では SP の英語目次と長い技術一覧が実例に先行し、PC は右列に情報が集中。旧サイトの「このサイトです」、予定の Active、内部用語も残ります。#1674・#1679 で再評価します。

### 同じヘッダーのまま往復できるか

| 幅 | 入口 → 深い位置 → 先頭 | 選択前後 | ページ間の往復 | 保存期間へ | 実測 |
| --- | --- | --- | --- | --- | --- |
| 390 | [Home](journey/steps/390/home.png) · [自己紹介](journey/steps/390/about.png) · [経歴](journey/steps/390/deep.png) · [先頭へ](journey/steps/390/return-top.png) | [開く](journey/steps/390/panel.png) · [次のフォーカス](journey/steps/390/panel-focus.png) · [Esc](journey/steps/390/escape.png) | [作品](journey/steps/390/portfolio.png) · [移動](journey/steps/390/scrolled.png) · [道具](journey/steps/390/tools.png) · [戻る](journey/steps/390/back.png) · [進む](journey/steps/390/forward.png) | [アンカー](journey/steps/390/hash.png) | 経歴 5108 → 0、作品 540 → 540、見出し上端 47px |
| 1280 | [Home](journey/steps/1280/home.png) · [自己紹介](journey/steps/1280/about.png) · [経歴](journey/steps/1280/deep.png) · [先頭へ](journey/steps/1280/return-top.png) | [Home](journey/steps/1280/home-hover.png) · [指す](journey/steps/1280/hover.png) · [外す](journey/steps/1280/leave.png) · [押す](journey/steps/1280/pressed.png) | [作品](journey/steps/1280/portfolio.png) · [移動](journey/steps/1280/scrolled.png) · [道具](journey/steps/1280/tools.png) · [戻る](journey/steps/1280/back.png) · [進む](journey/steps/1280/forward.png) | [アンカー](journey/steps/1280/hash.png) | 経歴 4057 → 0、作品 540 → 540、見出し上端 52px |
| 1440 | [Home](journey/steps/1440/home.png) · [自己紹介](journey/steps/1440/about.png) · [経歴](journey/steps/1440/deep.png) · [先頭へ](journey/steps/1440/return-top.png) | [Home](journey/steps/1440/home-hover.png) · [指す](journey/steps/1440/hover.png) · [外す](journey/steps/1440/leave.png) · [押す](journey/steps/1440/pressed.png) | [作品](journey/steps/1440/portfolio.png) · [移動](journey/steps/1440/scrolled.png) · [道具](journey/steps/1440/tools.png) · [戻る](journey/steps/1440/back.png) · [進む](journey/steps/1440/forward.png) | [アンカー](journey/steps/1440/hash.png) | 経歴 4057 → 0、作品 540 → 540、見出し上端 52px |

Home では主役と行き先が一緒に見え、下層からは共通の移動先を選べます。どの幅も通常の操作で文書再読込は 0、下層ヘッダーは同じ DOM 要素。最後に /privacy#data-notice の再読込を意図的に 1 回行いました。SP の経歴で開くと元の自己紹介に選択表示が残り、次に選ぶ作品はフォーカス枠、同意は最下部です。PC では表示中の場所を示す項目とポインターを置いた行き先を区別できます。作品一覧からの詳細復帰をこの 540px 試験で保証することはできません。

### 現在地を実際に読めるか

| 幅 | 経歴の修正前 → 合成 | 章の横位置 | 移動と戻り |
| --- | --- | --- | --- |
| 390 | [前](journey/index/390/old-career.png) → [後](journey/index/390/career.png) | 399–460 → 262–327（右端 374） | [最初](journey/index/390/identity.png) · [将来](journey/index/390/future.png) · [末尾](journey/index/390/elsewhere.png) · [幅変更](journey/index/390/resize.png) · [キー移動](journey/index/390/focus.png) · [決定](journey/index/390/key.png) · [上へ](journey/index/390/return.png) |
| 1280 | [前](journey/index/1280/old-career.png) → [後](journey/index/1280/career.png) | 623–684 → 651–716（右端 1040） | [最初](journey/index/1280/identity.png) · [将来](journey/index/1280/future.png) · [末尾](journey/index/1280/elsewhere.png) · [幅変更](journey/index/1280/resize.png) · [キー移動](journey/index/1280/focus.png) · [決定](journey/index/1280/key.png) · [上へ](journey/index/1280/return.png) |
| 320 | [前](journey/index/320/old-career.png) → [後](journey/index/320/career.png) | 399–460 → 227–292（右端 304） | [最初](journey/index/320/identity.png) · [将来](journey/index/320/future.png) · [末尾](journey/index/320/elsewhere.png) · [幅変更](journey/index/320/resize.png) · [キー移動](journey/index/320/focus.png) · [決定](journey/index/320/key.png) · [上へ](journey/index/320/return.png) |

現在地を示す属性が正しくても、390 では第 4 章までしか読めませんでした。前は [59e06def5a](https://github.com/rebuildup/my-web-2026/commit/59e06def5a877e71eca24504c3879cc6389e22f9) のローカル版、後は上の合成です。[3569b17d2c](https://github.com/rebuildup/my-web-2026/commit/3569b17d2c56b5bac1efc810bead42c2b0dc23fa) で操作中の項目か現在の章だけを横に表示。本人紹介の 7 章、末尾の 08、幅変更、キー操作、逆方向を同じ見出しで確認しました。PC は元から見えており、改善と数えません。

### 作品を選び直す、読み込みを待たずに進む

| 幅 | 起動しない時の選択 | 起動の途中で目標を失わないか | 作品ページで確認した題名 |
| --- | --- | --- | --- |
| 390 | [3番目](journey/selection/390/off-focus2.png) · [9番目](journey/selection/390/off-focus8.png) · [最後](journey/selection/390/off-last.png) · [Enter で遷移](journey/selection/390/off-detail.png) | [3番目](journey/selection/390/delayed-focus2.png) · [9番目](journey/selection/390/delayed-focus8.png) · [最後](journey/selection/390/delayed-last.png) · [再開後](journey/selection/390/delayed-hydrated.png) · [確定](journey/selection/390/delayed-detail.png) | 宇部高専キャンパスマップ |
| 1280 | [3番目](journey/selection/1280/off-focus2.png) · [9番目](journey/selection/1280/off-focus8.png) · [最後](journey/selection/1280/off-last.png) · [Enter で遷移](journey/selection/1280/off-detail.png) | [3番目](journey/selection/1280/delayed-focus2.png) · [9番目](journey/selection/1280/delayed-focus8.png) · [最後](journey/selection/1280/delayed-last.png) · [再開後](journey/selection/1280/delayed-hydrated.png) · [確定](journey/selection/1280/delayed-detail.png) | 宇部高専キャンパスマップ |
| 320 | [3番目](journey/selection/320/off-focus2.png) · [9番目](journey/selection/320/off-focus8.png) · [最後](journey/selection/320/off-last.png) · [Enter で遷移](journey/selection/320/off-detail.png) | [3番目](journey/selection/320/delayed-focus2.png) · [9番目](journey/selection/320/delayed-focus8.png) · [最後](journey/selection/320/delayed-last.png) · [再開後](journey/selection/320/delayed-hydrated.png) · [確定](journey/selection/320/delayed-detail.png) | 宇部高専キャンパスマップ |

[起動前の旧表示](journey/selection/390/old.png) は Tab でフォーカスが当たっても一部だけしか見えません。390 は 10 件中 4 件、1280 は 2 件で端が切れ、矩形が交差するかだけでは見逃します。[32ce3d59ca](https://github.com/rebuildup/my-web-2026/commit/32ce3d59ca324da419150c752bb99a2f9c79443c) では題名が見える幅を確保し、3 幅とも起動前と遅延時に題・リンク・可視範囲・フォーカスが 10 件ずつ一致。右端で初期化を再開してもフォーカスを維持。URL を先に読むと前のページの題名が残る例があったため本文でも照合しました。320 の起動停止時の最初の遷移は 35 秒以内に本文見出しを取得できず、原因未確定。再試行は全 3 幅で Home と詳細の両方が HTTP 200 で、題を確認できました。

| 幅 | 通常 → 横送り | 画像を遮断 | 初期化を遮断 | 題にフォーカス | 外部先にフォーカス |
| --- | --- | --- | --- | --- | --- |
| 390 | [前](journey/works/390/normal-open.png) → [後](journey/works/390/normal-second.png) | [前](journey/works/390/missing-open.png) → [後](journey/works/390/missing-second.png) | [前](journey/works/390/off-home.png) → [後](journey/works/390/off-open.png) | [前](journey/works/390/title-open.png) → [後](journey/works/390/title-moved.png) | [前](journey/works/390/external-open.png) → [後](journey/works/390/external-moved.png) |
| 1280 | [前](journey/works/1280/normal-open.png) → [後](journey/works/1280/normal-second.png) | [前](journey/works/1280/missing-open.png) → [後](journey/works/1280/missing-second.png) | [前](journey/works/1280/off-home.png) → [後](journey/works/1280/off-open.png) | [前](journey/works/1280/title-open.png) → [後](journey/works/1280/title-moved.png) | [前](journey/works/1280/external-open.png) → [後](journey/works/1280/external-moved.png) |

横送りの前は宇部高専祭ウェブサイト2025。中央の作品を MultiSlicer に動かしたとき、以前は古い作品の題と外部先が残りました。写真、選択された名前、説明欄、フォーカスを置いたリンクと BOOTH への行き先を確認。画像を意図的に遮断した条件では作品を鑑賞できた扱いにしません。

### プロフィール位置の復元と画像の中身

| 幅 | 起動停止 | 初回と移動後 | 画像 1 件失敗 | 別ページから戻る |
| --- | --- | --- | --- | --- |
| 390 | [直接](journey/github/390/off-direct.png) · [中段](journey/github/390/off-view.png) · [末尾](journey/github/390/off-last.png) | [直接](journey/github/390/normal-direct.png) · [中段](journey/github/390/normal-view.png) · [末尾](journey/github/390/normal-last.png) | [直接](journey/github/390/partial-direct.png) · [中段](journey/github/390/partial-view.png) · [末尾](journey/github/390/partial-last.png) | [前](journey/github/390/direct.png) → [後](journey/github/390/back.png)、縦 1239 → 1239 |
| 1280 | [直接](journey/github/1280/off-direct.png) · [中段](journey/github/1280/off-view.png) · [末尾](journey/github/1280/off-last.png) | [直接](journey/github/1280/normal-direct.png) · [中段](journey/github/1280/normal-view.png) · [末尾](journey/github/1280/normal-last.png) | [直接](journey/github/1280/partial-direct.png) · [中段](journey/github/1280/partial-view.png) · [末尾](journey/github/1280/partial-last.png) | [前](journey/github/1280/direct.png) → [後](journey/github/1280/back.png)、縦 1536 → 1536 |

直リンク /#github から別の文書 /about を開き、ブラウザの戻るで再訪。リンクをクリックするために先頭までスクロールしてしまう検査は除外しました。両幅とも本人へのリンクとプロフィール上端を復元。5 枚の初期 HTML、一部の画像が欠けた際に 4 枚と案内が残ることを確認しました。集計画像は遅れて現れ、通常でも復号直後の全体画面は PC で 3 枚が白いという反例を発見。見出しと自然寸法だけで合格とする判定を撤回します。

[画像が白くなる条件と再検査](FRAME.md) には同じデータ境界で読み込み直後と停止中を比べた結果を記録。外部データが新しいか、完全かは #1254 の判定です。

### 関連しない画面にも及ぶ最初の読み込み

個別ビルドが通っていても #1660 [d6de38dfc2](https://github.com/rebuildup/my-web-2026/commit/d6de38dfc23cc05dea0ad28c20ffe4c9d8730e92) と #1743 の合成 c599e455 は /activity 651,172 B、/projects/dotfiles 686,813 B で上限を超えていました。[59e06def5a](https://github.com/rebuildup/my-web-2026/commit/59e06def5a877e71eca24504c3879cc6389e22f9) でポインターを重ねたときに動きの処理を読みます。マウスで使うときは別途 37,379 B の JS が必要で、削除した費用ではありません。先に離れる、遅れて届く、取得が失敗する条件でも、文字、フォーカス、押下と行き先が残るかを確認しました。[再現する検査](https://github.com/rebuildup/my-web-2026/blob/32ce3d59ca324da419150c752bb99a2f9c79443c/tests/browser/public-shell/hover.spec.ts)。

| ルート | 変更前の初期 JS (KiB) | 合成の初期 JS (KiB) |
| --- | --- | --- |
| `/` | 677.7 | 641.3 |
| `/about` | 687.1 | 650.9 |
| `/activity` | 635.9 | 599.4 |
| `/commission` | 639.0 | 602.5 |
| `/contact` | 652.6 | 616.1 |
| `/design-system` | 695.1 | 658.6 |
| `/keyboard` | 654.0 | 617.5 |
| `/links` | 666.1 | 630.0 |
| `/now` | 643.2 | 606.8 |
| `/portfolio/` | 655.4 | 619.0 |
| `/portfolio/$slug` | 651.7 | 615.2 |
| `/privacy` | 631.1 | 594.6 |
| `/projects/dotfiles` | 670.7 | 634.2 |
| `/stack` | 648.9 | 612.4 |
| `/tools/` | 661.2 | 624.8 |
| `/tools/$slug` | 628.3 | 591.8 |

同じ pnpm run bundle:budget:check の配信物ごとの初回バイト数。端末の所要時間は測っていません。上限変更なし。

### 未解消

リンク集の連絡手段の案内、実績と予定、古い作例の説明、画像と数字の完全性の確認が必要です。ここに記録した合成は実際の統合・公開・受入を表しません。凍結時と配備後はこの経路と影響範囲を同条件で取り直します。
