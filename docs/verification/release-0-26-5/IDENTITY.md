# 本人と作品の行き先を確かめる

## Goal

開発・技術と映像・デザインを取り違えず、本人の店、競技プロフィールへ辿れること。PC とスマホで対象の修正を確認。本番と release では未解決。公開判定は保留です。

## Proof

本番 [rebuildup.dev](https://rebuildup.dev/)（記録時 main [87445e846f](https://github.com/rebuildup/my-web-2026/commit/87445e846f666e0f57e0bd334a3810e255800136)）と、[修正 #1743](https://github.com/rebuildup/my-web-2026/pull/1743) [ed2188a50e](https://github.com/rebuildup/my-web-2026/commit/ed2188a50ef85ea595b513056c96341c3ec8afce)（親 [1d49e8068b](https://github.com/rebuildup/my-web-2026/commit/1d49e8068b9e3c65d3824c0d7cf55d17a4057377)）を比べました。先に [本人の明示と判定基準](https://github.com/rebuildup/my-web-2026/issues/1739#issuecomment-8098720317) を固定。比較したのは既知の表示を含む mac の事後評価で、個別候補です。合成・凍結・配備の証明は含みません。

| 訪問者の目的 | 公開中の失敗 | 変更後の到達先と照合 |
| --- | --- | --- |
| 開発者、映像作者を選ぶ | Home 上部は正しい。末尾と自己紹介は汎用 X のみ、リンク集は3つの X が並び、検索情報にも旧 ID | 上部を維持して下部とリンク集にも [開発 361do_sleep](https://x.com/361do_sleep) と [映像 361do_design](https://x.com/361do_design) を表示。[本人の README](https://github.com/rebuildup/rebuildup#readme) と [2025 の用途](https://github.com/rebuildup/my-web-2025/blob/ed1b9dff8d1e2c8df33dd747a0f5cdae3d7d00c2/src/app/about/links/data.ts#L80-L128) が根拠。X 自身は匿名取得では共通タイトルまで |
| 作者の店を開く | samuido.booth.pm は 200 でも総合トップへの転送 | [361do の店](https://361do.booth.pm/) に一致。作品からの個別商品9件は店名とダウンロード表記まで。購入なし |
| 競技実績を読む | /users/rebuildup は 404 | [rebuild](https://atcoder.jp/users/rebuild) の X が開発先と一致 |
| 別の発表先を探す | note は 404、Wantedly は 503 で案内先を特定できない | リンク集から両方を外した。LinkedIn は旧本人指定、匿名取得は 999。Gitty、TETR.IO、Duolingo は旧版の指定と共通ページまで。現時点の相手・連絡可否は未確認。本人への相談先として扱わない |

[公開 HTML 全件の抽出・分類](OUTBOUND.md) では管理外16パターンを基に、固定14・作品74・道具15、計103ページを確認。配信 HTML から見つかった旧プロフィールのある面は /、/links、/about。/contact、/commission に同じ旧宛先はなく、5面とも候補で再照合。自己紹介の Person は GitHub rebuildup、用途別 X 2件、361do の店と一致。競技 ID は本来のリンク集だけで検証しました。

### 見逃した条件と新しい検査

旧検査はプロフィール定義から正解を作り、誤った表示と検索情報の一致を通していました。初期 HTML の解析と表示後 DOM を別々に採取し、用途ごとの外部根拠から作った期待値で検査。候補の PC はフォーカス後に Enter、スマホはタップ。芯の位置のヒットテストと、ブラウザが別タブへ要求した実 URL を突合。要求は外部通信の直前に中止し、相手の確認は別の匿名 GET です。本人確認を HTTP 成功だけに依存させていません。

| 対照 | 検査が指摘した箇所 |
| --- | --- |
| 本番の Home 上部だけ正しい | 末尾の X 数、用途2つとショップを検出。上部は誤検出なし |
| 本番のリンク集 | X の重複と誤った店・競技プロフィールを初期 HTML と表示後で検出 |
| 本番の自己紹介 | X と店に加え Person も不一致 |
| 候補で得た DOM の記録を複製し X を旧 ID または別人 github に置換 | 上部が正しくても対象の開発リンクで失敗 |
| 2アカウントを逆に配置 | 用途両方で失敗 |
| 200 を返す総合トップ・AtCoder の旧 ID へ差し戻す | 店または競技 ID だけが失敗 |
| 検索情報だけ旧 ID に差し戻す | 表示側は一致、Person だけが失敗 |

これらの変異は取得した記録に対する非通信試験。実サービスに誤った値を書き込んでいません。初期 HTML、DOM、検索用の通常 CI 検査は [ブラウザ](https://github.com/rebuildup/my-web-2026/blob/ed2188a50ef85ea595b513056c96341c3ec8afce/tests/browser/links.spec.ts) と [SSR](https://github.com/rebuildup/my-web-2026/blob/ed2188a50ef85ea595b513056c96341c3ec8afce/tests/contract/seo/structured-data.test.ts) に実装。

### 版名を伏せた再読と未達

撮影順の説明を外し、順を入れ替えて画像を読み、後で対応を確認しました。既に実装を知る担当者の再点検です。ブラインドの被験者試験や人間の操作時間測定ではありません。

- PC Home の順は候補、本番、自己紹介は本番、候補。1の Home は本人名の下に「開発」「映像」と BOOTH の文字。2は配置の近い共有用 X と本人用 X が両方とも図だけで、用途も分からない。4の自己紹介ではショップと用途別二つの X が同じ段、3の汎用 X からは相手が分からない。1と2で反応とカウンタに差があるため、集計結果を同条件とは扱わない。両方で共有と本人の区別はなお必要。
- SP の順は Home 候補、自己紹介候補、Home 本番、自己紹介本番。1は本人名・開発・映像・店を同時に読める。3は共有と本人双方が X の図だけ。2は二つの目的別 X と店を縦に辿れる。一方 2 と 4 の「右のボタン」の実体は下段で、右下のキャラクターがデータ利用の文章にかかる。
- SP リンク集の順は店の候補と本番、X の本番と候補。1は店名と 361do.booth.pm、競技ID rebuild を各行で対応づけられる。2は店名と samuido.booth.pm が食い違い、競技IDも rebuildup。3は三つの X が並び汎用の一番上が用途選択を妨げる。4では映像・開発と固有 ID の対だけが残る。両方とも「verified channel 一覧」から非公開で相談できるかは読めない。
- PC は競技の候補、X の候補と本番、競技の本番。1は rebuild が明瞭。2は用途別の選択先が優先されるが、初回表示の同意欄に BOOTH の識別情報が隠れる。3と4では不要な汎用宛先と停止先が目に入る。両版とも項目と右端の外部アイコンが PC では離れ、右端だけでは行を選びにくい。

リンク集の事前再読には通常ローカルで同じ静的リンク集を使用。下の候補原画像は全て本番データ読み取り専用で再採取。画面の配信物と Worker バンドルは通常ビルドとバイト一致。原画像で Home の反応は本番で呼出元別、読み取り専用で全体集計、閲覧数や動的表示にも差があります。本人への行き先だけを比較。#1741 の失敗時の表示、#1742 の直リンク、#1679 の連絡目的、#1699 の依頼可否、[停止した作品の入口](https://github.com/rebuildup/my-web-2026/issues/1566#issuecomment-8100107429) は別判定です。

### 原画像と遷移

Chromium、明色、ja-JP、DPR 1、高さ 900、390 はタッチ、解析同意は未選択。リンク集の全長は所在の索引で、同意欄による遮蔽は各 viewport で判断。スマホ自己紹介は初回に waving.webp の decode が遅れたため、同条件で撮り直しました。

| 画面・幅 | 公開中 | 修正候補 |
| --- | --- | --- |
| Home 1280 | [先頭](identity/home/production/1280/top.png) ／ [本人](identity/home/production/1280/accounts.png) ／ [末尾](identity/home/production/1280/foot.png) | [先頭](identity/home/candidate/1280/top.png) ／ [本人](identity/home/candidate/1280/accounts.png) ／ [末尾](identity/home/candidate/1280/foot.png) |
| Home 390 | [先頭](identity/home/production/390/top.png) ／ [本人](identity/home/production/390/accounts.png) ／ [末尾](identity/home/production/390/foot.png) | [先頭](identity/home/candidate/390/top.png) ／ [本人](identity/home/candidate/390/accounts.png) ／ [末尾](identity/home/candidate/390/foot.png) |
| リンク集 1280 | [先頭](identity/links/production/1280/top.png) ／ [X](identity/links/production/1280/purpose.png) ／ [店](identity/links/production/1280/shop.png) ／ [競技](identity/links/production/1280/competition.png) ／ [末尾](identity/links/production/1280/foot.png) ／ [全長](identity/links/production/1280/page.png) | [先頭](identity/links/candidate/1280/top.png) ／ [X](identity/links/candidate/1280/purpose.png) ／ [店](identity/links/candidate/1280/shop.png) ／ [競技](identity/links/candidate/1280/competition.png) ／ [末尾](identity/links/candidate/1280/foot.png) ／ [全長](identity/links/candidate/1280/page.png) |
| リンク集 390 | [先頭](identity/links/production/390/top.png) ／ [X](identity/links/production/390/purpose.png) ／ [店](identity/links/production/390/shop.png) ／ [競技](identity/links/production/390/competition.png) ／ [末尾](identity/links/production/390/foot.png) ／ [全長](identity/links/production/390/page.png) | [先頭](identity/links/candidate/390/top.png) ／ [X](identity/links/candidate/390/purpose.png) ／ [店](identity/links/candidate/390/shop.png) ／ [競技](identity/links/candidate/390/competition.png) ／ [末尾](identity/links/candidate/390/foot.png) ／ [全長](identity/links/candidate/390/page.png) |
| 自己紹介 1280 | [先頭](identity/about/production/1280/top.png) ／ [本人](identity/about/production/1280/accounts.png) ／ [末尾](identity/about/production/1280/foot.png) | [先頭](identity/about/candidate/1280/top.png) ／ [本人](identity/about/candidate/1280/accounts.png) ／ [末尾](identity/about/candidate/1280/foot.png) |
| 自己紹介 390 | [先頭](identity/about/production/390/top.png) ／ [本人](identity/about/production/390/accounts.png) ／ [末尾](identity/about/production/390/foot.png) | [先頭](identity/about/candidate/390/top.png) ／ [本人](identity/about/candidate/390/accounts.png) ／ [末尾](identity/about/candidate/390/foot.png) |

| 候補画面・幅 | 位置と読み上げ名 → ブラウザが開こうとした URL |
| --- | --- |
| Home 1280 | 上部 X（開発・技術） @361do_sleep → x.com/361do_sleep<br>上部 X（映像・デザイン） @361do_design → x.com/361do_design<br>末尾 X（開発・技術） @361do_sleep → x.com/361do_sleep<br>末尾 X（映像・デザイン） @361do_design → x.com/361do_design<br>末尾 BOOTH 361doのBOOTH → 361do.booth.pm/ |
| Home 390 | 上部 X（開発・技術） @361do_sleep → x.com/361do_sleep<br>上部 X（映像・デザイン） @361do_design → x.com/361do_design<br>末尾 X（開発・技術） @361do_sleep → x.com/361do_sleep<br>末尾 X（映像・デザイン） @361do_design → x.com/361do_design<br>末尾 BOOTH 361doのBOOTH → 361do.booth.pm/ |
| リンク集 1280 | 一覧 X（開発・技術）@361do_sleep · x.com → x.com/361do_sleep<br>一覧 X（映像・デザイン）@361do_design · x.com → x.com/361do_design<br>一覧 BOOTH361doのBOOTH · 361do.booth.pm → 361do.booth.pm/<br>一覧 AtCoderrebuild · atcoder.jp → atcoder.jp/users/rebuild |
| リンク集 390 | 一覧 X（開発・技術）@361do_sleep · x.com → x.com/361do_sleep<br>一覧 X（映像・デザイン）@361do_design · x.com → x.com/361do_design<br>一覧 BOOTH361doのBOOTH · 361do.booth.pm → 361do.booth.pm/<br>一覧 AtCoderrebuild · atcoder.jp → atcoder.jp/users/rebuild |
| 自己紹介 1280 | 末尾 X（開発・技術）↗ → x.com/361do_sleep<br>末尾 X（映像・デザイン）↗ → x.com/361do_design<br>末尾 BOOTH (361do)↗ → 361do.booth.pm/ |
| 自己紹介 390 | 末尾 X（開発・技術）↗ → x.com/361do_sleep<br>末尾 X（映像・デザイン）↗ → x.com/361do_design<br>末尾 BOOTH (361do)↗ → 361do.booth.pm/ |
