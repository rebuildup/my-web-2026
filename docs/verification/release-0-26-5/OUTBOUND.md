# 公開 HTML の遷移先分類

## Goal

誤った相手や停止した案内を見つけるための事後監査。本人と店舗の修正後は [PC・スマホでの操作](IDENTITY.md) を参照。

## Proof

本番 87445e846f の公開 103 文書（14 固定・74 作品・15 道具）。公開アンカーの絶対 HTTPS 584 箇所を、フラグメントを分けて 304 URL に照合。右欄の記載以上の達成は未判定。入力、購入、ログイン、送信、ファイルの実行はしていない。クリックで起動する共有は別検査。公開 HTML の本文・タイトルは一部を短縮し、追跡用のクエリは表示から省略。

カタログと全 slug を照合。動画埋込 32 件は同じ詳細に同じ動画 ID のリンクあり。ツール 15 件は slug とアプリパスが対応。対応だけでは再生や出力の証明にならない。GitHub README の節は dotfiles 固定版の5か所と ac-test、FlashBeat、Looker、react-compiler-marker-cli の計5か所を原典の見出しで照合。

取得範囲 2026-12-26T17:19:12.974Z 〜 2026-12-26T18:06:30.135Z。公開先の応答に変動あり。HTTP を受信しても相手を確認できない場合は明記。ページ名 × 数字は同じ入口の出現回数。権利・データ利用・掲載の承認判定は含まない。

### 本人

| 出発面 | 表示例・読み上げ | 目的地と転送先 | 応答・見出し抜粋 | 確認範囲 |
| --- | --- | --- | --- | --- |
| `/` `/links` | `X 開発 ／ X (Tech)@361do_sleep · x.com` | `x.com/361do_sleep` | 200 `X` | 本人 README と旧版の用途別指定。匿名取得は共通画面 |
| `/` `/links` | `X 映像 ／ X (Design)@361do_design · x.com` | `x.com/361do_design` | 200 `X` | 本人 README と旧版の用途別指定。匿名取得は共通画面 |
| `/`×2 `/links` `/about` | `GitHub rebuildup ／ GitHub` | `github.com/rebuildup` | 200 `rebuildup (samuido) · GitHub` | 旧版と公開見出し・IDを照合。連絡可否は別 |
| `/` `/links` `/about` | `X (samuido) ／ X (samuido)@samuido · x.com` | `x.com/samuido` | 200 `X` | 旧汎用枠。本人の用途別2件へ分離 |
| `/` `/links` | `YouTube ／ YouTube@361do_sleep · www.youtube.com` | `www.youtube.com/@361do_sleep` | 200 `samuido - YouTube` | 旧版と公開見出し・IDを照合。連絡可否は別 |
| `/` `/links` `/about` | `BOOTH ／ BOOTH361doのBOOTH · samuido.booth.pm` | `samuido.booth.pm/` → `booth.pm/ja` | 200 `BOOTH - 創作物の総合マーケット` | 総合トップ。店への遷移失敗 |
| `/links` | `LinkedInYusuke Kimura · www.linkedin.com` | `www.linkedin.com/in/yusuke-kimura-835055398/` → `www.linkedin.com/in/yusuke-kimura-835055398` | 999 | 旧版に本人指定。自動取得拒否。連絡可否未判定 |
| `/links` | `BlueSky361do · bsky.app` | `bsky.app/profile/361do.bsky.social` | 200 `@361do.bsky.social on Bluesky` | 旧版と公開見出し・IDを照合。連絡可否は別 |
| `/links` | `Zenn361do_sleep · zenn.dev` | `zenn.dev/361do_sleep` | 200 `samuidoさんのプロフィール   Zenn` | 旧版と公開見出し・IDを照合。連絡可否は別 |
| `/links` | `Qiitasamuido · qiita.com` | `qiita.com/samuido` | 200 `samuido's My Page - Qiita` | 旧版と公開見出し・IDを照合。連絡可否は別 |
| `/links` | `AtCoderrebuildup · atcoder.jp` | `atcoder.jp/users/rebuildup` | 404 `404 Not Found - AtCoder` | 旧ID。登録先は rebuild |
| `/links` | `Wantedlyrebuildup · www.wantedly.com` | `www.wantedly.com/id/rebuildup` | 503 `弊社サービスへの不正アクセスに関するお知らせ   ウォンテッドリー株式会社` | 現行の本人欄を確認できず除外 |
| `/links` | `notesamuido · note.com` | `note.com/alert_toad4443` | 404 `note ――つくる、つながる、とどける。` | 現行の本人欄を確認できず除外 |
| `/links` | `Gittyrebuildup · gitty-code.com` | `gitty-code.com/user/rebuildup` | 200 `Gitty - AI技術力解析プラットフォーム` | 旧版の指定。共通画面までで現在の相手は未確認 |
| `/links` | `Tetriosamuido · ch.tetr.io` | `ch.tetr.io/u/samuido` | 200 `USER &bull; TETRA CHANNEL - TETR.IO` | 旧版の指定。共通画面までで現在の相手は未確認 |
| `/links` | `osu!samuido · osu.ppy.sh` | `osu.ppy.sh/users/36986836` | 200 `samuido‬ · player info‬   ‭osu!‬` | 旧版と公開見出し・IDを照合。連絡可否は別 |
| `/links` | `Duolingosamuido · www.duolingo.com` | `www.duolingo.com/profile/samuido` | 200 `Duolingo` | 旧版の指定。共通画面までで現在の相手は未確認 |

### 公開資料・作品

| 出発面 | 表示例・読み上げ | 目的地と転送先 | 応答・見出し抜粋 | 確認範囲 |
| --- | --- | --- | --- | --- |
| `/` `/portfolio/kosen-fes-2025`×3 | `宇部高専祭2025 ／ Link — 宇部高専祭2025` | `www2.ube-k.ac.jp/fes2025/` | 200 `宇部高専祭2025` | 参照ページの標題を記録。内容の適合は別途照合 |
| `/portfolio/ac-test` | `AtCoder` | `atcoder.jp/` | 200 `AtCoder` | 参照ページの標題を記録。内容の適合は別途照合 |
| `/portfolio/ido-bata-website`×2 | `Website ／ LinkWebsite` | `ido-bata.github.io/` | 200 `ido-bata` | 参照ページの標題を記録。内容の適合は別途照合 |
| `/portfolio/ido-bata-website` | `デザイン基盤：Panda CSS` | `panda-css.com/` | 200 `Panda CSS - Build modern websites using build` | 参照ページの標題を記録。内容の適合は別途照合 |
| `/portfolio/isogasii-editor`×3 | `Link ／ LinkURL` | `rebuildup.github.io/` | 200 `忙しい人のための作文エディター` | 参照ページの標題を記録。内容の適合は別途照合 |
| `/portfolio/kosen-procon-pv`×2 | `LinkURL` | `www.procon.gr.jp/` | 200 `全国高等専門学校プログラミングコンテスト` | 参照ページの標題を記録。内容の適合は別途照合 |
| `/portfolio/my-web-2026`×2 | `Website ／ LinkWebsite` | `rebuildup.dev/` | 200 `my-web-2026 — rebuildup.dev` | 参照ページの標題を記録。内容の適合は別途照合 |
| `/portfolio/my-web-2026` | `作品一覧` | `rebuildup.dev/portfolio` | 200 `Portfolio — rebuildup.dev` | 参照ページの標題を記録。内容の適合は別途照合 |
| `/portfolio/pomodoroom` | `URL・図` | `www.reactbits.dev/components/dock` | 200 `Dock — React Component   React Bits` | 参照ページの標題を記録。内容の適合は別途照合 |

### 作品・出典

| 出発面 | 表示例・読み上げ | 目的地と転送先 | 応答・見出し抜粋 | 確認範囲 |
| --- | --- | --- | --- | --- |
| `/` `/portfolio/kosen-fes-2025`×2 | `GitHub ／ RepositoryGithubリポジトリ` | `github.com/rebuildup/kosen-fes-2025` | 200 `GitHub - rebuildup/kosen-fes-2025: 宇部高専 高専祭ウェブ` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/design-system` | `colors.md` | `github.com/rebuildup/my-web-2026/blob/main/src/editorial/colors.md` | 200 `my-web-2026/src/editorial/colors.md at main ·` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ac-test`×3 | `Repository — GitHub ／ GitHub` | `github.com/rebuildup/ac-test` | 200 `GitHub - rebuildup/ac-test · GitHub` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ac-test`×2 | `README：機能・利用方法 ／ 配置・利用方法` | `github.com/rebuildup/ac-test/blob/master/README.md` `#配置` | 200 `ac-test/README.md at master · rebuildup/ac-tes` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-a8n`×3 `/portfolio/ae-devtools` | `Repository — GitHub ／ GitHub` | `github.com/ido-bata/ae-a8n` | 200 `GitHub - ido-bata/ae-a8n · GitHub` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-a8n` | `README：機能・利用方法` | `github.com/ido-bata/ae-a8n/blob/main/README.md` | 200 `ae-a8n/README.md at main · ido-bata/ae-a8n · G` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-a8n` | `Quickstart` | `github.com/ido-bata/ae-a8n/blob/main/docs/quickstart.md` | 200 `ae-a8n/docs/quickstart.md at main · ido-bata/a` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-a8n` | `セッション管理` | `github.com/ido-bata/ae-a8n/blob/main/docs/sessions.md` | 200 `ae-a8n/docs/sessions.md at main · ido-bata/ae-` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-a8n` | `実機検証記録` | `github.com/ido-bata/ae-a8n/blob/main/docs/verification.md` | 200 `ae-a8n/docs/verification.md at main · ido-bata` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-a8n` | `レンダリング比較の実装例` | `github.com/ido-bata/ae-a8n/blob/main/examples/render-compare.ts` | 200 `ae-a8n/examples/render-compare.ts at main · id` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-devtools`×3 | `Repository — GitHub ／ GitHub` | `github.com/ido-bata/ae-devtools` | 200 `GitHub - ido-bata/ae-devtools · GitHub` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-devtools` | `README：機能・利用方法` | `github.com/ido-bata/ae-devtools/blob/main/README.md` | 200 `ae-devtools/README.md at main · ido-bata/ae-de` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-devtools` | `開発基盤の設計方針` | `github.com/ido-bata/ae-devtools/blob/main/docs/vision.md` | 200 `ae-devtools/docs/vision.md at main · ido-bata/` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-devtools` | `CLIの利用方法` | `github.com/ido-bata/ae-devtools/blob/main/packages/ae-devtools-cli/README.md` | 200 `ae-devtools/packages/ae-devtools-cli/README.md` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-devtools` `/portfolio/ae-test`×3 | `関連テスト基盤 ae-test ／ Repository — GitHub` | `github.com/ido-bata/ae-test` | 200 `GitHub - ido-bata/ae-test · GitHub` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-test` | `README：機能・利用方法` | `github.com/ido-bata/ae-test/blob/main/README.md` | 200 `ae-test/README.md at main · ido-bata/ae-test ·` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-test` | `APIリファレンス` | `github.com/ido-bata/ae-test/blob/main/docs/api.md` | 200 `ae-test/docs/api.md at main · ido-bata/ae-test` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-test` | `利用例` | `github.com/ido-bata/ae-test/blob/main/examples/consumer/README.md` | 200 `ae-test/examples/consumer/README.md at main ·` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-test` | `実機検証記録` | `github.com/ido-bata/ae-test/blob/main/docs/verification.md` | 200 `ae-test/docs/verification.md at main · ido-bat` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ae-test` | `ae-a8nとの依存関係` | `github.com/ido-bata/ae-test/blob/main/docs/dependency-on-ae-a8n.md` | 200 `ae-test/docs/dependency-on-ae-a8n.md at main ·` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/code-type`×2 | `RepositoryURL` | `github.com/rebuildup/CodeType_p5` | 200 `GitHub - rebuildup/CodeType_p5 · GitHub` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/flashbeat`×3 `/portfolio/flashbeat-v02`×3 | `Repository ／ RepositoryURL` | `github.com/rebuildup/FlashBeat` | 200 `GitHub - rebuildup/FlashBeat: 自作音ゲーFlashBeatのプ` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/flashbeat-v02`×2 | `README：機能・利用方法 ／ リポジトリ構成` | `github.com/rebuildup/FlashBeat/blob/main/README.md` `#リポジトリ構成` | 200 `FlashBeat/README.md at main · rebuildup/FlashB` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/flashbeat-v02` | `ゲームランタイムと譜面データの設計` | `github.com/rebuildup/FlashBeat/blob/main/docs/architecture/game-runtime.md` | 200 `FlashBeat/docs/architecture/game-runtime.md at` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/flashbeat-v02` | `展示・運用資料` | `github.com/rebuildup/FlashBeat/blob/main/docs/operations/README.md` | 200 `FlashBeat/docs/operations/README.md at main ·` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/foldlayers`×2 | `Repositorygithub` | `github.com/rebuildup/Ae_FoldLayers` | 200 `GitHub - rebuildup/Ae_FoldLayers: レイヤーグループを折りた` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/herdr-plugins`×3 `/portfolio/herdr-t3` | `Repository — GitHub ／ GitHub` | `github.com/rebuildup/herdr-plugins` → `github.com/rebuildup/hoxay-plugins` | 200 `GitHub - rebuildup/hoxay-plugins · GitHub` | 所有者は同じ。改称後へ転送、同一性を #1566 で再確認 |
| `/portfolio/herdr-plugins` | `README：機能・利用方法` | `github.com/rebuildup/herdr-plugins/blob/main/README.md` → `github.com/rebuildup/hoxay-plugins/blob/main/README.md` | 200 `hoxay-plugins/README.md at main · rebuildup/ho` | 所有者は同じ。改称後へ転送、同一性を #1566 で再確認 |
| `/portfolio/herdr-plugins` `/portfolio/herdr-t3` | `herdr本体` | `github.com/herdrdev/herdr` | 200 `GitHub - herdrdev/herdr: the runtime your codi` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/herdr-plugins` | `inboxプラグイン` | `github.com/rebuildup/herdr-plugins/tree/main/plugins/inbox` → `github.com/rebuildup/hoxay-plugins/tree/main/plugins/inbox` | 200 `hoxay-plugins/plugins/inbox at main · rebuildu` | 所有者は同じ。改称後へ転送、同一性を #1566 で再確認 |
| `/portfolio/herdr-plugins` `/portfolio/herdr-t3`×3 | `関連GUIクライアント ／ Repository — GitHub` | `github.com/rebuildup/herdr-t3` → `github.com/rebuildup/hoxay` | 200 `GitHub - rebuildup/hoxay: Herdr session GUI cl` | 所有者は同じ。改称後へ転送、同一性を #1566 で再確認 |
| `/portfolio/herdr-t3` | `README：機能・利用方法` | `github.com/rebuildup/herdr-t3/blob/main/README.md` → `github.com/rebuildup/hoxay/blob/main/README.md` | 200 `hoxay/README.md at main · rebuildup/hoxay · Gi` | 所有者は同じ。改称後へ転送、同一性を #1566 で再確認 |
| `/portfolio/herdr-t3` | `上流UI：T3 Code` | `github.com/pingdotgg/t3code` | 200 `GitHub - pingdotgg/t3code: The best way to con` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/herdr-t3` | `ブリッジの参考実装：Ovis` | `github.com/devswha/ovis` → `github.com/ovis-sh/ovis` | 200 `GitHub - ovis-sh/ovis: Your coding agents, on` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ido-bata-server-bot`×3 | `Repository — GitHub ／ GitHub` | `github.com/ido-bata/ido-bata-server-bot` | 200 `GitHub - ido-bata/ido-bata-server-bot · GitHub` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ido-bata-server-bot` | `README：機能・起動方法` | `github.com/ido-bata/ido-bata-server-bot/blob/main/README.md` | 200 `ido-bata-server-bot/README.md at main · ido-ba` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ido-bata-server-bot` | `リアクションロールの仕様・設定` | `github.com/ido-bata/ido-bata-server-bot/blob/main/src/features/reaction-roles/config.ts` | 200 `ido-bata-server-bot/src/features/reaction-role` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ido-bata-server-bot` | `タイムキーパーの仕様・設定` | `github.com/ido-bata/ido-bata-server-bot/blob/main/src/features/timekeeper/config.ts` | 200 `ido-bata-server-bot/src/features/timekeeper/co` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ido-bata-website`×3 | `Repository — GitHub ／ GitHub` | `github.com/ido-bata/ido-bata.github.io` | 200 `GitHub - ido-bata/ido-bata.github.io: ido-bata` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ido-bata-website` | `README：機能・利用方法` | `github.com/ido-bata/ido-bata.github.io/blob/main/README.md` | 200 `ido-bata.github.io/README.md at main · ido-bat` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ido-bata-website` | `ido-bataの公開リポジトリ` | `github.com/ido-bata` | 200 `いど端サーバー · GitHub` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ido-bata-website` | `アーキテクチャ` | `github.com/ido-bata/ido-bata.github.io/blob/main/docs/architecture.md` | 200 `ido-bata.github.io/docs/architecture.md at mai` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ido-bata-website` | `開発・配信手順` | `github.com/ido-bata/ido-bata.github.io/blob/main/docs/development.md` | 200 `ido-bata.github.io/docs/development.md at main` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/kosen-fes-2025` | `URL・図` | `github.com/rebuildup/kosen-fes-2025/blob/main/README.txt` | 200 `kosen-fes-2025/README.txt at main · rebuildup/` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/liteglow` | `URL・図` | `github.com/rebuildup/LiteGlow` | 200 `GitHub - rebuildup/LiteGlow: Aeでグローを実現するコードです` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/looker`×3 | `Repository — GitHub ／ GitHub` | `github.com/rebuildup/Looker` | 200 `GitHub - rebuildup/Looker: フォルダ管理用 Rustアプリ (自分` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/looker`×3 | `README：機能・利用方法 ／ 機能一覧` | `github.com/rebuildup/Looker/blob/master/README.md` `#できること` `#セットアップ` | 200 `Looker/README.md at master · rebuildup/Looker` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/m5-clock`×3 | `Repository — github ／ Repositorygithub` | `github.com/rebuildup/M5_Clock` | 200 `GitHub - rebuildup/M5_Clock: M5 Stackを使用したデジタル` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/multislicer` | `URL・図` | `github.com/rebuildup/Ae_MultiSlicer` | 200 `GitHub - rebuildup/Ae_MultiSlicer: Ae版MultiSli` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/my-web-2025` | `URL・図` | `github.com/rebuildup/my-web-2025` | 200 `GitHub - rebuildup/my-web-2025: 私のウェブサイトです · G` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/my-web-2026` | `README：機能・利用方法` | `github.com/rebuildup/my-web-2026/blob/main/README.md` | 200 `my-web-2026/README.md at main · rebuildup/my-w` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/my-web-2026` | `設計判断の記録` | `github.com/rebuildup/my-web-2026/tree/main/docs/adr` | 200 `my-web-2026/docs/adr at main · rebuildup/my-we` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/my-web-2026` | `リリース履歴` | `github.com/rebuildup/my-web-2026/releases` | 200 `Releases · rebuildup/my-web-2026 · GitHub` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/pomodoroom` | `URL・図` | `pomodoro.yusuke-kim.com/` | 522 `yusuke-kim.com   522: Connection timed out` | 旧配信先で停止。#1566 で実物を突合 |
| `/portfolio/prototype`×3 `/portfolio/prototype-brochure`×2 | `Link ／ LinkURL` | `prototype.yusuke-kim.com/` | 522 `yusuke-kim.com   522: Connection timed out` | 旧配信先で停止。#1566 で実物を突合 |
| `/portfolio/prototype`×2 | `RepositoryURL` | `github.com/rebuildup/ProtoType` | 200 `GitHub - rebuildup/ProtoType: タイピングゲームです · Git` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/react-compiler-marker-cli`×3 | `Repository — GitHub ／ GitHub` | `github.com/rebuildup/react-compiler-marker-cli` | 200 `GitHub - rebuildup/react-compiler-marker-cli ·` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/react-compiler-marker-cli`×2 | `README：機能・利用方法 ／ CLIの導入方法` | `github.com/rebuildup/react-compiler-marker-cli/blob/main/README.md` `#installation` | 200 `react-compiler-marker-cli/README.md at main ·` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/rgbdelay`×2 | `Repositorygithub` | `github.com/rebuildup/Ae_RGBDelay` | 200 `GitHub - rebuildup/Ae_RGBDelay: AeでRGBDelayを実現` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/sep-color` | `URL・図` | `github.com/rebuildup/Ae_sep_color` | 200 `GitHub - rebuildup/Ae_sep_color · GitHub` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ty-plus`×3 | `Repository — GitHub ／ GitHub` | `github.com/ido-bata/ty-plus` | 200 `GitHub - ido-bata/ty-plus: After Effects exten` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ty-plus` | `README：機能・利用方法` | `github.com/ido-bata/ty-plus/blob/main/README.md` | 200 `ty-plus/README.md at main · ido-bata/ty-plus ·` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ty-plus` | `日本語README` | `github.com/ido-bata/ty-plus/blob/main/README.ja.md` | 200 `ty-plus/README.ja.md at main · ido-bata/ty-plu` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ty-plus` | `利用ガイド` | `github.com/ido-bata/ty-plus/blob/main/docs/user-guide/index.md` | 200 `ty-plus/docs/user-guide/index.md at main · ido` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ty-plus` | `インストール手順` | `github.com/ido-bata/ty-plus/blob/main/docs/user-guide/installation/index.md` | 404 `File not found · GitHub` | #1566 現行は installation.md |
| `/portfolio/ty-plus` | `実機での公開版検証記録` | `github.com/ido-bata/ty-plus/issues/10` | 200 `test(r0): 実機/回帰/公開ゲートを実施する · Issue #10 · ido-b` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ty-plus` | `リリース履歴` | `github.com/ido-bata/ty-plus/releases` | 200 `Releases · ido-bata/ty-plus · GitHub` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ube-kosen-map`×3 | `Repository — GitHub ／ GitHub` | `github.com/rebuildup/ube-kosen-map` | 200 `GitHub - rebuildup/ube-kosen-map: 宇部高等専門学校の構内を` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ube-kosen-map` | `README：機能・利用方法` | `github.com/rebuildup/ube-kosen-map/blob/main/README.md` | 200 `ube-kosen-map/README.md at main · rebuildup/ub` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ube-kosen-map` | `地図データの由来・公開範囲` | `github.com/rebuildup/ube-kosen-map/blob/main/docs/data-provenance.md` | 200 `ube-kosen-map/docs/data-provenance.md at main` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |
| `/portfolio/ube-kosen-map` | `3Dキャンパスの表示例` | `github.com/rebuildup/ube-kosen-map/blob/main/docs/evidence/readme/readme-01-campus.png` | 未取得 | 画像本体未取得。公開 Git ツリーで blob 確認 |
| `/portfolio/ube-kosen-map` | `フロア分離の表示例` | `github.com/rebuildup/ube-kosen-map/blob/main/docs/evidence/readme/readme-03-floor.png` | 未取得 | 画像本体未取得。公開 Git ツリーで blob 確認 |
| `/portfolio/ube-kosen-map` | `実機操作デモ` | `github.com/rebuildup/ube-kosen-map/blob/main/docs/evidence/campus3d-demo.gif` | 200 `ube-kosen-map/docs/evidence/campus3d-demo.gif` | リポジトリ・資料の見出し取得。役割や動作の根拠にはしない |

### コミュニティ

| 出発面 | 表示例・読み上げ | 目的地と転送先 | 応答・見出し抜粋 | 確認範囲 |
| --- | --- | --- | --- | --- |
| `/links` | `Discord Serverいど端 · discord.gg` | `discord.gg/qmCGSBmc28` → `discord.com/invite/qmCGSBmc28` | 200 `いど端` | いど端への招待。個人への非公開連絡ではない |

### 問い合わせ

| 出発面 | 表示例・読み上げ | 目的地と転送先 | 応答・見出し抜粋 | 確認範囲 |
| --- | --- | --- | --- | --- |
| `/about`×10 `/contact` `/stack` `/portfolio/my-web-2026`×3 | `my-web-2026 ／ Repository` | `github.com/rebuildup/my-web-2026` | 200 `GitHub - rebuildup/my-web-2026 · GitHub` | 開発リポジトリのトップ。非公開窓口ではない |

### 過去の経歴

| 出発面 | 表示例・読み上げ | 目的地と転送先 | 応答・見出し抜粋 | 確認範囲 |
| --- | --- | --- | --- | --- |
| `/about`×6 | `過去の制作 ／ 旧サイト 経歴` | `yusuke-kim.com/about/` | 200 `About - samuido` | 旧版の本人紹介。時点を分離 |

### 設定の出典

| 出発面 | 表示例・読み上げ | 目的地と転送先 | 応答・見出し抜粋 | 確認範囲 |
| --- | --- | --- | --- | --- |
| `/keyboard` | `rebuildup/key-map-kanata` | `github.com/rebuildup/key-map-kanata/blob/0c02df504029d84bdaa145a70b2ac9719f5e9956/mac/kanata-us.kbd` | 200 `key-map-kanata/mac/kanata-us.kbd at 0c02df5040` | ページ取得。参照版と記述は各担当で照合 |
| `/keyboard` | `rebuildup/key-map-kanata` | `github.com/rebuildup/key-map-kanata/blob/b1ed567b824fdc595a1bd13f1aac0f71ec3a4554/win/kay-map.kbd` | 404 `File not found · GitHub` | #719 旧パス |
| `/keyboard` | `rebuildup/pc-setup` | `github.com/rebuildup/pc-setup/blob/2b0da431f92d2b32965fed22549d42fd9a7adef5/platforms/macos/keyboard/onishi.json` | 200 `pc-setup/platforms/macos/keyboard/onishi.json` | ページ取得。参照版と記述は各担当で照合 |
| `/keyboard` | `rebuildup/pc-setup` | `github.com/rebuildup/pc-setup/blob/2b0da431f92d2b32965fed22549d42fd9a7adef5/platforms/macos/kanata/install-kanata.sh` | 200 `pc-setup/platforms/macos/kanata/install-kanata` | ページ取得。参照版と記述は各担当で照合 |
| `/stack`×4 | `cloudflare.config.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/cloudflare.config.ts` | 200 `my-web-2026/cloudflare.config.ts at main · reb` | ページ取得。参照版と記述は各担当で照合 |
| `/stack`×6 `/portfolio/my-web-2026` | `architecture.md↗ ／ アーキテクチャ` | `github.com/rebuildup/my-web-2026/blob/main/docs/architecture.md` | 200 `my-web-2026/docs/architecture.md at main · reb` | ページ取得。参照版と記述は各担当で照合 |
| `/stack`×13 | `package.json↗` | `github.com/rebuildup/my-web-2026/blob/main/package.json` | 200 `my-web-2026/package.json at main · rebuildup/m` | ページ取得。参照版と記述は各担当で照合 |
| `/stack`×2 | `AGENTS.md↗` | `github.com/rebuildup/my-web-2026/blob/main/AGENTS.md` | 200 `my-web-2026/AGENTS.md at main · rebuildup/my-w` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `tsconfig.json↗` | `github.com/rebuildup/my-web-2026/blob/main/tsconfig.json` | 200 `my-web-2026/tsconfig.json at main · rebuildup/` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `hono.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/src/http/hono.ts` | 200 `my-web-2026/src/http/hono.ts at main · rebuild` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `server.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/src/server.ts` | 200 `my-web-2026/src/server.ts at main · rebuildup/` | ページ取得。参照版と記述は各担当で照合 |
| `/stack`×2 | `vite.config.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/vite.config.ts` | 200 `my-web-2026/vite.config.ts at main · rebuildup` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `migrations/↗` | `github.com/rebuildup/my-web-2026/tree/main/migrations` | 200 `my-web-2026/migrations at main · rebuildup/my-` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `panda.config.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/panda.config.ts` | 200 `my-web-2026/panda.config.ts at main · rebuildu` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `tokens.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/src/editorial/tokens.ts` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `editorial/↗` | `github.com/rebuildup/my-web-2026/tree/main/src/editorial` | 200 `my-web-2026/src/editorial at main · rebuildup/` | ページ取得。参照版と記述は各担当で照合 |
| `/stack`×4 | `biome.json↗` | `github.com/rebuildup/my-web-2026/blob/main/biome.json` | 200 `my-web-2026/biome.json at main · rebuildup/my-` | ページ取得。参照版と記述は各担当で照合 |
| `/stack`×7 | `profile.yaml↗` | `github.com/rebuildup/my-web-2026/blob/main/quality/profile.yaml` | 200 `my-web-2026/quality/profile.yaml at main · reb` | ページ取得。参照版と記述は各担当で照合 |
| `/stack`×2 | `vitest.config.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/vitest.config.ts` | 200 `my-web-2026/vitest.config.ts at main · rebuild` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `tests/browser/↗` | `github.com/rebuildup/my-web-2026/tree/main/browser` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack`×2 | `ci.yml↗` | `github.com/rebuildup/my-web-2026/blob/main/.github/workflows/ci.yml` | 200 `my-web-2026/.github/workflows/ci.yml at main ·` | ページ取得。参照版と記述は各担当で照合 |
| `/stack`×2 | `biome-formatting.md↗` | `github.com/rebuildup/my-web-2026/blob/main/docs/verification/stack/biome-formatting.md` | 200 `my-web-2026/docs/verification/stack/biome-form` | ページ取得。参照版と記述は各担当で照合 |
| `/stack`×2 | `cloudflare-workers-builds.md↗` | `github.com/rebuildup/my-web-2026/blob/main/docs/runbook/cloudflare-workers-builds.md` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `release.md↗` | `github.com/rebuildup/my-web-2026/blob/main/docs/release.md` | 200 `my-web-2026/docs/release.md at main · rebuildu` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `cloudflare-config-drift.json↗` | `github.com/rebuildup/my-web-2026/blob/main/quality/cloudflare-config-drift.json` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `quality-gates.mjs↗` | `github.com/rebuildup/my-web-2026/blob/main/scripts/run/quality-gates.mjs` | 200 `my-web-2026/scripts/run/quality-gates.mjs at m` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `prod-smoke.yml↗` | `github.com/rebuildup/my-web-2026/blob/main/.github/workflows/prod-smoke.yml` | 200 `my-web-2026/.github/workflows/prod-smoke.yml a` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `infisical-secrets.md↗` | `github.com/rebuildup/my-web-2026/blob/main/docs/runbook/infisical-secrets.md` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `ADR-0015-infisical-env-management.md↗` | `github.com/rebuildup/my-web-2026/blob/main/docs/adr/ADR-0015-infisical-env-management.md` | 200 `my-web-2026/docs/adr/ADR-0015-infisical-env-ma` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `with-secrets.mjs↗` | `github.com/rebuildup/my-web-2026/blob/main/scripts/deploy/with-secrets.mjs` | 200 `my-web-2026/scripts/deploy/with-secrets.mjs at` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `CurrentProjects.stories.tsx↗` | `github.com/rebuildup/my-web-2026/blob/main/src/home/current/CurrentProjects.stories.tsx` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `loader.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/src/home/current/loader.ts` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `git-facts.test.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/src/home/current/git-facts.test.ts` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `parity.test.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/src/home/current/parity.test.ts` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `types.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/src/home/current/types.ts` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `source.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/src/home/current/source.ts` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `CurrentProjects.tsx↗` | `github.com/rebuildup/my-web-2026/blob/main/src/home/current/CurrentProjects.tsx` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `current/↗` | `github.com/rebuildup/my-web-2026/tree/main/src/home/current` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `index.tsx↗` | `github.com/rebuildup/my-web-2026/blob/main/src/routes/index.tsx` | 200 `my-web-2026/src/routes/index.tsx at main · reb` | ページ取得。参照版と記述は各担当で照合 |
| `/stack` | `load.ts↗` | `github.com/rebuildup/my-web-2026/blob/main/src/home/current/load.ts` | 404 `File not found · GitHub` | #1595 旧パス |
| `/stack` | `composer.tsx↗` | `github.com/rebuildup/my-web-2026/blob/main/src/home/composer.tsx` | 404 `File not found · GitHub` | #1595 旧パス |
| `/projects/dotfiles`×3 | `rebuildup/pc-setup` | `github.com/rebuildup/pc-setup` | 200 `GitHub - rebuildup/pc-setup · GitHub` | ページ取得。参照版と記述は各担当で照合 |
| `/projects/dotfiles`×9 | `rebuildup/dotfiles ／ この snapshot の README` | `github.com/rebuildup/dotfiles/blob/237af590cca2afe48ccd47ff3f81538d2297899c/README.md` `#principles` `#layout` `#agent-launcher-agent` `#agent-configuration` `#decisions-and-research` | 200 `dotfiles/README.md at 237af590cca2afe48ccd47ff` | ページ取得。参照版と記述は各担当で照合 |
| `/projects/dotfiles` | `GitHub で見る` | `github.com/rebuildup/dotfiles` | 200 `GitHub - rebuildup/dotfiles · GitHub` | ページ取得。参照版と記述は各担当で照合 |
| `/projects/dotfiles` | `ADR-0001` | `github.com/rebuildup/dotfiles/blob/237af590cca2afe48ccd47ff3f81538d2297899c/docs/adr/ADR-0001.md` | 200 `dotfiles/docs/adr/ADR-0001.md at 237af590cca2a` | ページ取得。参照版と記述は各担当で照合 |
| `/projects/dotfiles` | `ADR-0002` | `github.com/rebuildup/dotfiles/blob/237af590cca2afe48ccd47ff3f81538d2297899c/docs/adr/ADR-0002.md` | 200 `dotfiles/docs/adr/ADR-0002.md at 237af590cca2a` | ページ取得。参照版と記述は各担当で照合 |
| `/projects/dotfiles` | `ADR-0003` | `github.com/rebuildup/dotfiles/blob/237af590cca2afe48ccd47ff3f81538d2297899c/docs/adr/ADR-0003.md` | 200 `dotfiles/docs/adr/ADR-0003.md at 237af590cca2a` | ページ取得。参照版と記述は各担当で照合 |
| `/projects/dotfiles` | `ADR-0004` | `github.com/rebuildup/dotfiles/blob/237af590cca2afe48ccd47ff3f81538d2297899c/docs/adr/ADR-0004.md` | 200 `dotfiles/docs/adr/ADR-0004.md at 237af590cca2a` | ページ取得。参照版と記述は各担当で照合 |
| `/projects/dotfiles` | `ADR-0005` | `github.com/rebuildup/dotfiles/blob/237af590cca2afe48ccd47ff3f81538d2297899c/docs/adr/ADR-0005.md` | 200 `dotfiles/docs/adr/ADR-0005.md at 237af590cca2a` | ページ取得。参照版と記述は各担当で照合 |
| `/projects/dotfiles` | `ADR-0006` | `github.com/rebuildup/dotfiles/blob/237af590cca2afe48ccd47ff3f81538d2297899c/docs/adr/ADR-0006.md` | 200 `dotfiles/docs/adr/ADR-0006.md at 237af590cca2a` | ページ取得。参照版と記述は各担当で照合 |
| `/projects/dotfiles` | `ADR-0007` | `github.com/rebuildup/dotfiles/blob/237af590cca2afe48ccd47ff3f81538d2297899c/docs/adr/ADR-0007.md` | 200 `dotfiles/docs/adr/ADR-0007.md at 237af590cca2a` | ページ取得。参照版と記述は各担当で照合 |
| `/projects/dotfiles` | `ADR-0008` | `github.com/rebuildup/dotfiles/blob/237af590cca2afe48ccd47ff3f81538d2297899c/docs/adr/ADR-0008.md` | 200 `dotfiles/docs/adr/ADR-0008.md at 237af590cca2a` | ページ取得。参照版と記述は各担当で照合 |
| `/projects/dotfiles` | `237af590cca2afe48ccd47ff3f81538d2297899c` | `github.com/rebuildup/dotfiles/commit/237af590cca2afe48ccd47ff3f81538d2297899c` | 200 `Merge pull request #69 from rebuildup/chore/pi` | ページ取得。参照版と記述は各担当で照合 |

### 入手

| 出発面 | 表示例・読み上げ | 目的地と転送先 | 応答・見出し抜粋 | 確認範囲 |
| --- | --- | --- | --- | --- |
| `/portfolio/ae-a8n`×2 | `npm ／ Linknpm` | `www.npmjs.com/package/@ido-bata/ae-a8n` | 403 `Just a moment...` | Web 側が拒否。レジストリの配布名とリポジトリは一致 |
| `/portfolio/ae-devtools`×2 | `npm ／ Linknpm` | `www.npmjs.com/package/@ido-bata/ae-devtools-cli` | 403 `Just a moment...` | Web 側が拒否。レジストリの配布名とリポジトリは一致 |
| `/portfolio/ae-test`×2 | `npm ／ Linknpm` | `www.npmjs.com/package/@ido-bata/ae-test` | 403 `Just a moment...` | Web 側が拒否。レジストリの配布名とリポジトリは一致 |
| `/portfolio/ty-plus`×2 | `Download ／ LinkDownload` | `github.com/ido-bata/ty-plus/releases/latest` → `github.com/ido-bata/ty-plus/releases/tag/v0.13.1` | 200 `Release ty-plus 0.13.1 · ido-bata/ty-plus · Gi` | リリースへ転送。インストール未実施 |

### 出典・投稿

| 出発面 | 表示例・読み上げ | 目的地と転送先 | 応答・見出し抜粋 | 確認範囲 |
| --- | --- | --- | --- | --- |
| `/portfolio/alice`×3 `/portfolio/moumoku`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1837100915419140131` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/aulymo-v03`×2 | `Link — X ／ LinkX` | `x.com/361do_sleep/status/1955248758243070349` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/bansankai` | `URL・図` | `x.com/susuyo_soot` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/bansankai` | `URL・図` | `x.com/PA_Ru6` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/baramoji` | `URL・図` | `x.com/361do_sleep/status/1995074984331645045/video/1` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/border`×2 | `LinkURL` | `x.com/361do_sleep/status/1923332601713918423` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/cclub-brochure-2024`×3 `/portfolio/cclub-brochure-2025`×3 | `Link ／ LinkURL` | `x.com/ube_k_cclub` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/ch4nge` `/portfolio/propose` | `URL・図` | `x.com/snzkuo` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/ch4nge` | `URL・図` | `twitter.com/snzkuo/status/1962833748761976865` → `x.com/snzkuo/status/1962833748761976865` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/code-type`×3 | `Link ／ LinkURL` | `x.com/361do_design/status/1904339929557266477` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/design-001`×3 | `Link ／ LinkURL` | `x.com/361do_design/status/1911047618324795838` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/dounika`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1815006753144381874` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/foldlayers` | `URL・図` | `x.com/361do_sleep/status/2017669205781581891` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/homura`×2 | `Link — X投稿 ／ LinkX投稿` | `x.com/361do_design/status/1974102198364876878` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/homura`×2 | `Linkひよりひよこ 様` | `x.com/piyopiyo2424V` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/homura` | `URL・図` | `twitter.com/361do_design/status/1974102198364876878` → `x.com/361do_design/status/1974102198364876878` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/hurahu`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1838567775390044294` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/kaben`×3 | `Link ／ LinkURL` | `x.com/361do_design/status/1893620585491792320` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/kakumei`×2 | `Link — X投稿 ／ LinkX投稿` | `x.com/361do_design/status/1984262322828067072` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/kakumei`×2 | `Link蝶羽ヘレナ 様` | `x.com/morpho_88` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/kakumei` | `URL・図` | `x.com/takeshi__310` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/kakumei` | `URL・図` | `twitter.com/361do_design/status/1984262322828067072` → `x.com/361do_design/status/1984262322828067072` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/kosen-fes-2025` | `URL・図` | `x.com/watasuke1024` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/kosen-fes-2025` | `URL・図` | `twitter.com/361do_sleep/status/1935259157881569753` → `x.com/361do_sleep/status/1935259157881569753` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/kosen-procon-pv`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1845653703463989526` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/kosen-procon-pv`×2 | `LinkURL` | `x.com/complexivetunes/status/1842760522137297009` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/kosen-procon-pv` | `URL・図` | `twitter.com/361do_sleep/status/1845653703463989526` → `x.com/361do_sleep/status/1845653703463989526` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/kosen-procon-pv` | `URL・図` | `twitter.com/complexivetunes/status/1842760522137297009` → `x.com/complexivetunes/status/1842760522137297009` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/lhaplus`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1873992217502900284` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/liteglow`×2 | `LinkURL` | `x.com/361do_sleep/status/1924057386731655327` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/mawaru`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1852638050976751749` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/meikai`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1850405797592973597` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/multislicer`×2 | `LinkURL` | `x.com/361do_sleep/status/1918615732939575763` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/my-first-blender`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1832734742124609779` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/netu`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1840369939967840508` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/oneself`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1878220390595453260` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/rgbdelay` | `URL・図` | `x.com/361do_sleep/status/2000158683737768405` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/seishun` | `URL・図` | `x.com/markkuwu` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/seishun` | `URL・図` | `x.com/Lookeong_Works` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/seishun` | `URL・図` | `x.com/scalegif` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/seishun` | `URL・図` | `x.com/361do_design/status/2079195581831156023` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/sep-color`×2 | `LinkURL` | `x.com/361do_sleep/status/1882412041526477277` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/shinkansen`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1844685698991067303` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/stretch-v01`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1877667236900479412` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/stretch-v02`×2 | `LinkURL` | `x.com/361do_sleep/status/1901612081641910556` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/tegaki-anime`×3 | `Link ／ LinkURL` | `x.com/361do_design/status/1905491397169611125` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/tegaki-anime` | `URL・図` | `twitter.com/361do_design/status/1905290284763857355` → `x.com/361do_design/status/1905290284763857355` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/tegaki-anime` | `URL・図` | `twitter.com/361do_design/status/1905491397169611125` → `x.com/361do_design/status/1905491397169611125` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/tokimeki` | `URL・図` | `x.com/darupoi_` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/tokimeki` | `URL・図` | `x.com/82_yagi` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/usoto`×3 | `Link ／ LinkURL` | `x.com/361do_sleep/status/1790691816637157444` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |
| `/portfolio/yukikate`×3 | `Link ／ LinkURL` | `x.com/361do_design/status/1895423219542466819` | 200 `X` | 匿名取得は共通画面。投稿内容は未確認 |

### 動画・配信先

| 出発面 | 表示例・読み上げ | 目的地と転送先 | 応答・見出し抜粋 | 確認範囲 |
| --- | --- | --- | --- | --- |
| `/portfolio/alice`×2 | `URL・図` | `www.youtube.com/watch?v=syScwjPw57U` | 200 `Alice in 冷凍庫 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/alice`×2 | `VideoURL` | `youtu.be/syScwjPw57U` → `www.youtube.com/watch` | 200 `Alice in 冷凍庫 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/alice`×2 | `VideoURL` | `www.youtube.com/watch?v=MDcfP97NVpY` | 200 `Alice in 冷凍庫 / Orangestar -Cover-ウォルピスカーター - Y` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/aulymo-v01` | `VideoURL` | `youtu.be/SewXH0Bbm-c` → `www.youtube.com/watch` | 200 `Aulymo - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/aulymo-v02`×2 | `VideoURL` | `www.youtube.com/watch?v=EbtybmiN5pM` | 200 `【Aeスクリプト】Aulymo 動作説明動画 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/bansankai` | `URL・図` | `www.youtube.com/watch?v=j-Ja7kV_S-I` | 200 `わたし晩餐会 / 裏命(the last dinner / rime) - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/bansankai`×2 | `VideoURL` | `youtu.be/j-Ja7kV_S-I` → `www.youtube.com/watch` | 200 `わたし晩餐会 / 裏命(the last dinner / rime) - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/bansankai` | `URL・図` | `www.youtube.com/@susuyo_soot` | 200 `煤夜 / susuyo - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/ch4nge`×2 | `URL・図` | `www.youtube.com/watch?v=rKprmWQP7l0` | 200 `CH4NGE 【三途くお】#新人vtuber - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/ch4nge` | `URL・図` | `www.youtube.com/@snzkuo` | 200 `三途くお / snz kuo - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/code-type`×2 | `VideoURL` | `youtube.com/shorts/rq2WlOQa9zE` → `www.youtube.com/shorts/rq2WlOQa9zE` | 200 `コードタイプ風映像素材 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/dounika`×2 | `URL・図` | `www.youtube.com/watch?v=Rdrylnr6Vdc` | 200 `どうにかなっちゃいそう 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/dounika`×2 | `VideoURL` | `youtu.be/Rdrylnr6Vdc` → `www.youtube.com/watch` | 200 `どうにかなっちゃいそう 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/flashbeat`×2 | `VideoURL` | `youtu.be/D0pItdcPWqE` → `www.youtube.com/watch` | 200 `FlashBeat - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/flashbeat-bgm`×2 | `URL・図` | `www.youtube.com/watch?v=9pNjS_Ahfjc` | 200 `FlashBeatテーマ曲(BGM) - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/flashbeat-bgm`×2 | `VideoURL` | `youtu.be/9pNjS_Ahfjc` → `www.youtube.com/watch` | 200 `FlashBeatテーマ曲(BGM) - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/flashbeat-op` | `URL・図` | `www.youtube.com/watch?v=yr2bwYk0wAk` | 200 `lashBeatオープニング - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/flashbeat-op`×2 | `VideoURL` | `youtu.be/yr2bwYk0wAk` → `www.youtube.com/watch` | 200 `lashBeatオープニング - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/foldlayers`×3 | `Videoyoutube` | `www.youtube.com/watch?v=7Qo75j_1X6Y` | 200 `【Aeプラグイン】レイヤー折りたたみ「FoldLayers」PV - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/homura` | `URL・図` | `www.youtube.com/watch?v=NjRVa41kHBs` | 200 `【 #アエギス 第零楽章「焔」】写経芸人系Vtuberが #歌ってみた 【ひよりひよこ】 -` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/homura`×2 | `Videoyoutube` | `youtu.be/NjRVa41kHBs` → `www.youtube.com/watch` | 200 `【 #アエギス 第零楽章「焔」】写経芸人系Vtuberが #歌ってみた 【ひよりひよこ】 -` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/homura` | `URL・図` | `www.youtube.com/@hiyori_hiyoko` | 200 `ひよりひよこ θ Hiyori Hiyoko θ PiYO Ch - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/hurahu` | `URL・図` | `www.youtube.com/watch?v=KYRbEEMCam0` | 200 `フラフープハレーション 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/hurahu`×2 | `VideoURL` | `youtu.be/KYRbEEMCam0` → `www.youtube.com/watch` | 200 `フラフープハレーション 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/hurahu`×2 | `VideoURL` | `www.youtube.com/watch?v=llftGyEqH_4` | 200 `フラフープハレーション /Twinfield FEAT. 初音ミク - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/isogasii-demo`×2 | `URL・図` | `www.youtube.com/watch?v=RGKhatEchrI` | 200 `忙しい人のための作文エディター 試作 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/isogasii-demo`×2 | `VideoURL` | `youtu.be/RGKhatEchrI` → `www.youtube.com/watch` | 200 `忙しい人のための作文エディター 試作 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/isogasii-editor`×2 | `URL・図` | `www.youtube.com/watch?v=szUAV_gMLQY` | 200 `忙しい人のための作文エディター 完成版 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/isogasii-editor`×2 | `VideoURL` | `youtu.be/szUAV_gMLQY` → `www.youtube.com/watch` | 200 `忙しい人のための作文エディター 完成版 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/isogasii-editor`×2 | `VideoURL` | `www.youtube.com/watch?v=wtw0tXAqRKE` | 200 `「忙しい人のための作文エディター」機能説明 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/kaben` | `URL・図` | `www.youtube.com/watch?v=ay5stCLI9v4` | 200 `【二次創作】花弁、それにまつわる音声 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/kaben`×2 | `VideoURL` | `youtu.be/ay5stCLI9v4` → `www.youtube.com/watch` | 200 `【二次創作】花弁、それにまつわる音声 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/kaben`×2 | `VideoURL` | `www.youtube.com/watch?v=LW1KBCgvEPQ` | 200 `花弁、それにまつわる音声 / 初音ミク - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/kakumei`×3 | `Videoyoutube` | `www.youtube.com/watch?v=BQEQMC1sL1M` | 200 `【ダンダダン第2期OP】革命道中 / 蝶羽 ヘレナ(Cover)【オリジナルMV】 - Yo` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/kakumei` | `URL・図` | `www.youtube.com/@%E8%9D%B6%E7%BE%BD%E3%83%98%E3%83%AC%E3%83%8A` | 200 `蝶羽 ヘレナ / ageha helena - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/kosen-procon-pv` | `URL・図` | `www.youtube.com/watch?v=c02NG9I1iO8` | 200 `高専プロコン 非公式pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/kosen-procon-pv`×2 | `VideoURL` | `youtu.be/c02NG9I1iO8` → `www.youtube.com/watch` | 200 `高専プロコン 非公式pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/lhaplus` | `URL・図` | `www.youtube.com/watch?v=R1nFXZB9lG8` | 200 `ラプラスショコラ 二次創作 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/lhaplus`×2 | `VideoURL` | `youtu.be/R1nFXZB9lG8` → `www.youtube.com/watch` | 200 `ラプラスショコラ 二次創作 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/lhaplus`×2 | `VideoURL` | `www.youtube.com/watch?v=easT0DZDAs8` | 200 `ラプラスショコラ / 初音ミク - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/liteglow` | `URL・図` | `www.youtube.com/watch?v=V15m8WLGVwg` | 200 `【Aeエフェクトプラグイン】LiteGlow - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/liteglow`×2 | `VideoURL` | `youtu.be/V15m8WLGVwg` → `www.youtube.com/watch` | 200 `【Aeエフェクトプラグイン】LiteGlow - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/mawaru` | `URL・図` | `www.youtube.com/watch?v=o4yKnfV2YVs` | 200 `まわる世界 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/mawaru`×2 | `VideoURL` | `youtu.be/o4yKnfV2YVs` → `www.youtube.com/watch` | 200 `まわる世界 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/mawaru`×2 | `LinkURL` | `www.tiktok.com/@harutoiizawa/video/7421877342030597384` | 200 `TikTok - Make Your Day` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/meikai` | `URL・図` | `www.youtube.com/watch?v=H-jr6SpAaE8` | 200 `冥界 二次創作pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/meikai`×2 | `VideoURL` | `youtu.be/H-jr6SpAaE8` → `www.youtube.com/watch` | 200 `冥界 二次創作pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/meikai`×2 | `VideoURL` | `youtu.be/6vkz64v4IRc` → `www.youtube.com/watch` | 200 `Kabanagu - 冥界 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/moumoku`×2 | `URL・図` | `www.youtube.com/watch?v=Inr6kNzWMcA` | 200 `盲目の怪物 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/moumoku`×2 | `VideoURL` | `youtu.be/Inr6kNzWMcA` → `www.youtube.com/watch` | 200 `盲目の怪物 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/moumoku`×2 | `VideoURL` | `www.youtube.com/watch?v=aLBMEIOSxdE` | 200 `盲目の怪物 / ひらぎ feat.初音ミク - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/multislicer` | `URL・図` | `www.youtube.com/watch?v=X7XddKpTolw` | 200 `Ae版MultiSlicer PV - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/multislicer`×2 | `VideoURL` | `youtu.be/X7XddKpTolw` → `www.youtube.com/watch` | 200 `Ae版MultiSlicer PV - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/my-first-blender`×2 | `VideoURL` | `youtube.com/shorts/o9GxF_FLSQA` → `www.youtube.com/shorts/o9GxF_FLSQA` | 200 `初めてのBlender - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/netu`×2 | `URL・図` | `www.youtube.com/watch?v=IcknittbbFw` | 200 `熱異常 テキストモーション - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/netu`×2 | `VideoURL` | `youtu.be/IcknittbbFw` → `www.youtube.com/watch` | 200 `熱異常 テキストモーション - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/netu`×2 | `VideoURL` | `www.youtube.com/watch?v=b2NTglk9tvI` | 200 `熱異常 / いよわ feat.足立レイ（Heat abnormal / Iyowa feat` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/oneself` | `URL・図` | `www.youtube.com/watch?v=aSjeoaoBKPc` | 200 `ONESELF 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/oneself`×2 | `VideoURL` | `youtu.be/aSjeoaoBKPc` → `www.youtube.com/watch` | 200 `ONESELF 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/ooame`×2 | `URL・図` | `www.youtube.com/watch?v=6xtoFf0h8x4` | 200 `大雨警報発令中 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/ooame`×2 | `VideoURL` | `youtu.be/6xtoFf0h8x4` → `www.youtube.com/watch` | 200 `大雨警報発令中 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/propose`×2 | `URL・図` | `www.youtube.com/watch?v=bTUbyDqVzIs` | 200 `プロポーズ【三途くお】#新人vtuber - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/propose` | `URL・図` | `www.youtube.com/@snzkuo/` | 200 `三途くお / snz kuo - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/prototype` | `URL・図` | `www.youtube.com/watch?v=ZJsJ2ss4IBw` | 200 `タイピングゲーム ProtoType - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/prototype`×2 | `VideoURL` | `youtu.be/ZJsJ2ss4IBw` → `www.youtube.com/watch` | 200 `タイピングゲーム ProtoType - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/reel-2024`×3 | `VideoURL` | `www.youtube.com/watch?v=oqfjwzVYDc8` | 200 `samuido reel 2024 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/reel-2024`×2 | `VideoURL` | `youtu.be/oqfjwzVYDc8` → `www.youtube.com/watch` | 200 `samuido reel 2024 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/reel-2025` | `URL・図` | `www.youtube.com/watch?v=8erghVxQKgg` | 200 `REEL 2025.mp4 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/seishun`×2 | `URL・図` | `www.youtube.com/watch?v=B0qWZH3e5ik` | 200 `[３ヶ国語で（英語、韓国語、日本語）歌ってみた] 青春コンプレックス / 結束バンド (ぼっ` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/seishun` `/portfolio/tokimeki` | `URL・図` | `www.youtube.com/@darupoi_` | 200 `darupoi - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/shinkansen` | `URL・図` | `www.youtube.com/watch?v=73KhhTBE3Mk` | 200 `シンカンセンスゴイカタイアイス p5js練習 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/shinkansen`×2 | `VideoURL` | `youtu.be/73KhhTBE3Mk` → `www.youtube.com/watch` | 200 `シンカンセンスゴイカタイアイス p5js練習 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/shinkansen`×2 | `VideoURL` | `www.youtube.com/watch?v=O_VRIuKM9gw` | 200 `シンカンセンスゴイカタイアイス - 東海道新幹線60周年フアンメイドムービー / Shann` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/stretch-v01`×2 | `VideoURL` | `youtu.be/-_uzbG410Cg` → `www.youtube.com/watch` | 200 `Aeエフェクトプラグイン 「Stretch」 - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/tokimeki`×2 | `URL・図` | `www.youtube.com/watch?v=Z_UAvUt4scU` | 200 `Tokimeki / Vaundy - darupoi [歌ってみた] - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/tokimeki` | `URL・図` | `www.youtube.com/watch?v=-_PKhPMXMDY` | 200 `Tokimeki / Vaundy：MUSIC VIDEO - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/ugoita`×2 | `URL・図` | `www.youtube.com/watch?v=vcUXmDwI7PQ` | 200 `動いたっ！ イラストアニメーション - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/ugoita`×2 | `VideoURL` | `youtu.be/vcUXmDwI7PQ` → `www.youtube.com/watch` | 200 `動いたっ！ イラストアニメーション - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/usoto` | `URL・図` | `www.youtube.com/watch?v=qwlAC0qPMXI` | 200 `嘘と未来 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/usoto`×4 | `VideoURL` | `youtu.be/qwlAC0qPMXI` → `www.youtube.com/watch` | 200 `嘘と未来 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/usoto`×2 | `VideoURL` | `www.youtube.com/watch?v=LNnxiVA9Idw` | 200 `嘘と未来 / 足立レイ - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/yukikate` | `URL・図` | `www.youtube.com/watch?v=A1r3QpnS3GA` | 200 `【二次創作】雪糅 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/yukikate`×2 | `VideoURL` | `youtu.be/A1r3QpnS3GA` → `www.youtube.com/watch` | 200 `【二次創作】雪糅 文字pv - YouTube` | 公開ページの標題まで。再生・権利は未認定 |
| `/portfolio/yukikate`×2 | `LinkURL` | `www.nicovideo.jp/watch/sm44678796` | 200 `雪糅 - ニコニコ動画` | 公開ページの標題まで。再生・権利は未認定 |

### 購入・入手

| 出発面 | 表示例・読み上げ | 目的地と転送先 | 応答・見出し抜粋 | 確認範囲 |
| --- | --- | --- | --- | --- |
| `/portfolio/aulymo-v01`×3 `/portfolio/aulymo-v02`×3 | `Link ／ LinkURL` | `361do.booth.pm/items/6403113` | 200 `【After Effects Script】「Aulymo」全自動リリックモーション/Aut` | 361do の商品名とダウンロード表記あり。未購入 |
| `/portfolio/baramoji`×2 | `Link — booth ／ Linkbooth` | `361do.booth.pm/items/6759404` | 200 `【Aeスクリプト】書式維持BaraMoji - 361doのbooth - BOOTH` | 361do の商品名とダウンロード表記あり。未購入 |
| `/portfolio/border`×3 | `Link ／ LinkURL` | `361do.booth.pm/items/6932001` | 200 `【Aeエフェクトプラグイン】縁取り「Border」 - 361doのbooth - BOOT` | 361do の商品名とダウンロード表記あり。未購入 |
| `/portfolio/foldlayers`×2 | `Link — booth ／ Linkbooth` | `361do.booth.pm/items/7935112` | 200 `【Aeプラグイン】レイヤー折りたたみ「FoldLayers」 - 361doのbooth -` | 361do の商品名とダウンロード表記あり。未購入 |
| `/portfolio/liteglow`×3 | `Link ／ LinkURL` | `361do.booth.pm/items/6939869` | 200 `【Aeエフェクトプラグイン】LiteGlow - 361doのbooth - BOOTH` | 361do の商品名とダウンロード表記あり。未購入 |
| `/portfolio/multislicer`×3 | `Link ／ LinkURL` | `361do.booth.pm/items/6872180` | 200 `【Aeエフェクトプラグイン】ランダムスライス「MultiSlicer」 - 361doのbo` | 361do の商品名とダウンロード表記あり。未購入 |
| `/portfolio/rgbdelay`×3 | `Link — booth ／ Linkbooth` | `361do.booth.pm/items/7758823` | 200 `【Aeエフェクトプラグイン】RGB時間差ずれ「RGBDelay」 - 361doのbooth` | 361do の商品名とダウンロード表記あり。未購入 |
| `/portfolio/sep-color`×3 | `Link ／ LinkURL` | `361do.booth.pm/items/6520211` | 200 `【Aeエフェクトプラグイン】範囲塗り「sep_color」 - 361doのbooth -` | 361do の商品名とダウンロード表記あり。未購入 |
| `/portfolio/stretch-v01`×2 `/portfolio/stretch-v02`×3 | `LinkURL ／ Link` | `361do.booth.pm/items/6472931` | 200 `【Aeエフェクトプラグイン】引き伸ばし「Stretch」 - 361doのbooth - B` | 361do の商品名とダウンロード表記あり。未購入 |
