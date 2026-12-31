# v0.26.11 公開候補の目視確認

2027-01-01 JST、Devin が [凍結実行](https://github.com/rebuildup/my-web-2026/actions/runs/52995202163) の `29b47f37edc539c20e7e5e88dcde4254a56f6cff` を確認した。再ビルドせず、配布された Cloudflare Build Output を転送後にもバイト照合し、隔離D1で配信した。比較対象は本番 v0.26.10。Windows・ヘッドレスChromium、日本語、東京、解析拒否。原画像はPNG、掲載版は可逆WebP。

|対象|390px|1280px|目視判定|
|---|---|---|---|
|Home|[SP](settled/frozen-390-home.webp)|[PC](settled/frozen-1280-home.webp)|PASS。Xを2つに分け、カウンターは記号と数字で表示。反応は9種。|
|作品選択|[SP](settled/frozen-390-home-gallery.webp)|[PC](settled/frozen-1280-home-gallery.webp)|PASS。選択枠・中央の絵・説明が一致。全ページ撮影でスクロール位置が異なる場合は操作時の画像を参照。|
|自己紹介|[SP](frozen/390-about.webp)|[PC](frozen/1280-about.webp)|PASS。作品と技術一覧、反応0件の案内が読める。|
|連絡先|[SP](frozen/390-contact.webp)|[PC](frozen/1280-contact.webp)|PASS。用途とハンドルが対応し、共有と混同しない。|
|リンク集|[SP](frozen/390-links.webp)|[PC](frozen/1280-links.webp)|PASS。本人リンクとショップ、AtCoderを区別できる。|
|作品一覧|[SP](frozen/390-portfolio.webp)|[PC](frozen/1280-portfolio.webp)|PASS。3作品と反応1種。狭幅では長い題名を折り返す。|
|宇部高専|[SP](frozen/390-portfolio-ube-kosen-map.webp)|[PC](frozen/1280-portfolio-ube-kosen-map.webp)|PASS。図版と本文、隣接リンクを確認。|
|動画2件|[動いたっ！](settled/frozen-390-ugoita-player.webp)・[REEL](settled/frozen-390-reel-2025-player.webp)|[動いたっ！](settled/frozen-1280-ugoita-player.webp)・[REEL](settled/frozen-1280-reel-2025-player.webp)|表示PASS。下記のとおり再生完了は未検証。|
|ツール|[SP](frozen/390-tools.webp)|[PC](frozen/1280-tools.webp)|PASS。公開1件と反応欄を確認。|
|文字数ツール|[SP](frozen/390-tools-text-counter.webp)|[PC](frozen/1280-tools-text-counter.webp)|PASS。入力、クリア、コピーと設定の初期配置を確認。|
|プライバシー|[SP](frozen/390-privacy.webp)|[PC](frozen/1280-privacy.webp)|PASS。目次と開閉見出しが収まる。|

## 比較条件と限界

- [本番](prod/)と[凍結版](frozen/)の初回撮影に加え、[表示待ち後](settled/)に作品と動画を再撮影した。初回の空欄は合格根拠にしていない。動画の `.ytp-large-play-button` 探索は両環境で不成立。画像では両作品にポスターと再生ボタンが表示される。外部プレイヤーの再生、外部SNSでの投稿は判定外。
- Homeの比較撮影では同じ幅で直前に取得した本番の公開GitHubカード画像を再利用した。同期器の検証ではない。カウンターは隔離環境の値で、本番と桁の構成を比較した。Windows対応は検証用D1ドライバーのパス変換と子プロセス変数の限定許可に限り、配布物は変更していない。
- [3版の比較](https://github.com/rebuildup/my-web-2026/tree/d0ab7f1bb/docs/verification/1813)と同じ反応を使用し、凍結版でも5面の初期表示と集計を照合した。820・1280では9種と追加操作が同じ段に収まる。390ではチップ単位で折り返す。[遷移先](frozen/links.json)はクリックで発生した要求を捕捉し、外部の応答は代替した。
- [名前の離脱](frozen/1280-home-profile-4-151.webp)・[フッター](frozen/1280-home-footer-4-138.webp)・[作品名](frozen/1280-home-work-4-148.webp)の連番で文字が隣の内容へ流れ出ないことを確認。ナビ・CTA・反応追加・共有を含む7対象の反復後の移動量は0、横倍率は1。[ピッカー](frozen/1280-home-picker.webp)は開いた状態で確認した。
