# 本人の名前から作品と役割を確かめる

## Goal

木村友亮（samuido）さんの所属・現在の活動・本人の制作範囲を知り、具体的な作品を開いて続きを読めること。#1551・#1555・#1616・#1740。公開、本人の文言承認、凍結版の受入は未了です。

## Proof

[比較条件](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098719961) を用いた mac 単独の事後監査です。公開中は [87445e846f](https://github.com/rebuildup/my-web-2026/commit/87445e846f666e0f57e0bd334a3810e255800136) の期間、旧案は #1674 の [785782a2d2](https://github.com/rebuildup/my-web-2026/commit/785782a2d244818739b06c09dcf674791226da75)。既存案を読んだ担当者が、画像の版名を伏せて順番を入れ替え、先に人物・作例・役割・余白を読みました。第三者の利用試験や人間の発見時間の測定ではありません。

修正は [4086f01baa](https://github.com/rebuildup/my-web-2026/commit/4086f01baa2aabcba3e5ad1c4b830242a2a1d6b5) と [1d20761291](https://github.com/rebuildup/my-web-2026/commit/1d207612912a3ca0bfcd17b9a4e2ad401f57903a)。撮影したものは後者に #1610 [59d97edb6a](https://github.com/rebuildup/my-web-2026/commit/59d97edb6a69c29fd6ec8bdf37aefaffafc9e1e7) と #1743 [ed2188a50e](https://github.com/rebuildup/my-web-2026/commit/ed2188a50ef85ea595b513056c96341c3ec8afce) を重ねた一時的な tree `6edb335a26bd232352d4b37031898163e6b1f8c5` です。公開用のビルドと読み取り専用プレビューで静的ファイルと Worker 本体の一致を確認。外部送信と更新を遮断し、掲載画像は公開先で取得し照合した同一ファイルを利用。後続の同意・拡大表示・出典記録の更新はこの撮影より後です。

### 本人を選ぶ

Home の顔と名前のリンクに「自己紹介」を添えました。拡大したときに顔と「時間」の字が重なる箇所を分け、絵と文字の両方から移動可能にしました。公開中は Home から本人を選ぶと文書を再取得。合成では PC・SP の標準と拡大の4条件で同じ文書から氏名の見出しへ移動できました。Home は入口に下層のナビゲーションがないので、存在しないナビが一致したという比較では判定していません。

| 入口 | 公開中の Home | 合成した Home | 移動後の自己紹介 |
| --- | --- | --- | --- |
| 1280 標準 | [<img src="person/home-before/1280-standard-home.png" alt="1280 公開中の本人名" width="269">](person/home-before/1280-standard-home.png) | [<img src="person/home-after/1280-standard-home.png" alt="1280 合成した本人名" width="269">](person/home-after/1280-standard-home.png) | [<img src="person/home-after/1280-standard-about.png" alt="1280 作例への出発点" width="269">](person/home-after/1280-standard-about.png) |
| 1280 文字200% | [1280 公開中の本人名](person/home-before/1280-text-home.png) | [1280 合成した本人名](person/home-after/1280-text-home.png) | [1280 作例への出発点](person/home-after/1280-text-about.png) |
| 390 標準 | [<img src="person/home-before/390-standard-home.png" alt="390 公開中の本人名" width="143">](person/home-before/390-standard-home.png) | [<img src="person/home-after/390-standard-home.png" alt="390 合成した本人名" width="143">](person/home-after/390-standard-home.png) | [<img src="person/home-after/390-standard-about.png" alt="390 作例への出発点" width="143">](person/home-after/390-standard-about.png) |
| 390 文字200% | [390 公開中の本人名](person/home-before/390-text-home.png) | [390 合成した本人名](person/home-after/390-text-home.png) | [390 作例への出発点](person/home-after/390-text-about.png) |

### 紹介を読み、作品を選ぶ

| 幅と場面 | 公開中 | 旧案 | 修正を合成 |
| --- | --- | --- | --- |
| 1280 同意前 | [<img src="person/public/1280-first.png" alt="1280 公開中同意前" width="290">](person/public/1280-first.png) | [<img src="person/earlier/1280-first.png" alt="1280 旧案同意前" width="290">](person/earlier/1280-first.png) | [<img src="person/visit/1280-first.png" alt="1280 合成同意前" width="290">](person/visit/1280-first.png) |
| 1280 同意拒否後の全景 | [1280 公開中同意拒否後の全景](person/public/1280-whole.png) | [1280 旧案同意拒否後の全景](person/earlier/1280-whole.png) | [1280 合成同意拒否後の全景](person/visit/1280-whole.png) |
| 1280 技術と根拠 | [1280 公開中技術と根拠](person/public/1280-skills.png) | [1280 旧案技術と根拠](person/earlier/1280-skills.png) | [1280 合成技術と根拠](person/visit/1280-skills.png) |
| 1280 次の行き先 | [1280 公開中次の行き先](person/public/1280-foot.png) | [1280 旧案次の行き先](person/earlier/1280-foot.png) | [1280 合成次の行き先](person/visit/1280-foot.png) |
| 390 同意前 | [<img src="person/public/390-first.png" alt="390 公開中同意前" width="150">](person/public/390-first.png) | [<img src="person/earlier/390-first.png" alt="390 旧案同意前" width="150">](person/earlier/390-first.png) | [<img src="person/visit/390-first.png" alt="390 合成同意前" width="150">](person/visit/390-first.png) |
| 390 同意拒否後の全景 | [390 公開中同意拒否後の全景](person/public/390-whole.png) | [390 旧案同意拒否後の全景](person/earlier/390-whole.png) | [390 合成同意拒否後の全景](person/visit/390-whole.png) |
| 390 技術と根拠 | [390 公開中技術と根拠](person/public/390-skills.png) | [390 旧案技術と根拠](person/earlier/390-skills.png) | [390 合成技術と根拠](person/visit/390-skills.png) |
| 390 次の行き先 | [390 公開中次の行き先](person/public/390-foot.png) | [390 旧案次の行き先](person/earlier/390-foot.png) | [390 合成次の行き先](person/visit/390-foot.png) |

- 本番は目次から「人物像」を読み、技術の一覧を経て作品に着きます。旧案は略称が説明に先行し、上の大きな絵を中盤でも再掲。画像のない二作に空の枠があり、何を押せるのか判断材料が不足していました。
- 合成では顔と本人名の横に学年、その下に Web と映像の活動が続きます。PC では前サイトと青いプラグインが並び、説明から次に選ぶ作品を比較できます。390 では前サイトの題名と絵が先に揃い、次のプラグインの題はスクロール後です。Aulymo と REEL は題と具体的な成果を先に読み、そのまま開けます。絵は補作していません。
- 経歴と「これから」を分け、NullOto はチーム制作のうち画面を担当したことが読めます。PC の経歴の左側には余白が残ります。各時点の出来事と説明が並ぶ配置を優先しました。縦の短縮量は受入根拠にしていません。

### 作例を開き、同じ場所へ戻る

従来の検査では同じ URL と題名、復帰位置が一致しても文書を破棄できました。[4086f01baa](https://github.com/rebuildup/my-web-2026/commit/4086f01baa2aabcba3e5ad1c4b830242a2a1d6b5) に #1610 と #1743 を重ねた段階でも、PC と SP で4件ずつ作品詳細の文書リクエストが発生。新しい検査で MultiSlicer のヘッダー保持に失敗した後、作例を共通の内部リンクへ変更。[1d20761291](https://github.com/rebuildup/my-web-2026/commit/1d207612912a3ca0bfcd17b9a4e2ad401f57903a) で同じ操作検査5件が通りました。

| 掲載名 | 一覧内の位置 | 遷移先の見出し | 戻った位置 |
| --- | --- | --- | --- |
| 390 my-web-2025 | [390 開く前](person/visit/390-work-my-web-2025.png) | [390 開いた後](person/visit/390-detail-my-web-2025.png) | [390 履歴で戻る](person/visit/390-back-my-web-2025.png) |
| 390 MultiSlicer | [390 開く前](person/visit/390-work-multislicer.png) | [390 開いた後](person/visit/390-detail-multislicer.png) | [390 履歴で戻る](person/visit/390-back-multislicer.png) |
| 390 Aeスクリプト Aulymo_v03 | [390 開く前](person/visit/390-work-aulymo-v03.png) | [390 開いた後](person/visit/390-detail-aulymo-v03.png) | [390 履歴で戻る](person/visit/390-back-aulymo-v03.png) |
| 390 REEL 2025 | [390 開く前](person/visit/390-work-reel-2025.png) | [390 開いた後](person/visit/390-detail-reel-2025.png) | [390 履歴で戻る](person/visit/390-back-reel-2025.png) |
| 1280 my-web-2025 | [1280 開く前](person/visit/1280-work-my-web-2025.png) | [1280 開いた後](person/visit/1280-detail-my-web-2025.png) | [1280 履歴で戻る](person/visit/1280-back-my-web-2025.png) |
| 1280 MultiSlicer | [1280 開く前](person/visit/1280-work-multislicer.png) | [1280 開いた後](person/visit/1280-detail-multislicer.png) | [1280 履歴で戻る](person/visit/1280-back-multislicer.png) |
| 1280 Aeスクリプト Aulymo_v03 | [1280 開く前](person/visit/1280-work-aulymo-v03.png) | [1280 開いた後](person/visit/1280-detail-aulymo-v03.png) | [1280 履歴で戻る](person/visit/1280-back-aulymo-v03.png) |
| 1280 REEL 2025 | [1280 開く前](person/visit/1280-work-reel-2025.png) | [1280 開いた後](person/visit/1280-detail-reel-2025.png) | [1280 履歴で戻る](person/visit/1280-back-reel-2025.png) |

新しい合成では画面内の題を押す → 各 slug と作品名を確認 → ブラウザーで戻る順に操作。PC はクリック、SP はタップ。各幅4件とも到達と復帰で文書を維持し、復帰後のヘッダー要素も同じでした。各回の元の位置と復帰後の差は0pxで中心のヒットテストも成功。初回の /about 以外に文書リクエストなし。画像のある二作では読込済みの絵を、ない二作では説明から選べることを区別しました。到達先の配布・再生は別判定です。

| 外部から直接開くリンク | 390 | 1280 |
| --- | --- | --- |
| `/about#about-section-career` | [390 到達した見出し](person/visit/390-about-section-career.png) | [1280 到達した見出し](person/visit/1280-about-section-career.png) |
| `/about#about-record` | [390 到達した見出し](person/visit/390-about-record.png) | [1280 到達した見出し](person/visit/1280-about-record.png) |
| `/about#about-section-experience` | [390 到達した見出し](person/visit/390-about-section-experience.png) | [1280 到達した見出し](person/visit/1280-about-section-experience.png) |
| `/about#about-section-skills` | [390 到達した見出し](person/visit/390-about-section-skills.png) | [1280 到達した見出し](person/visit/1280-about-section-skills.png) |

修正前の旧案では経歴と作例に該当する旧アンカーがなく、既存リンクを開いても該当箇所が出ませんでした。合成の再試行では4箇所とも390で上から72px、1280で77pxに見出しがあり、読み出し位置を押せました。

### 出典をたどる

技術の名前が表示されたことだけで習得・実績の証明とはしません。Tastile のデスクトップ版は C#、Web は Next.js、Android は Kotlin。Rust の実例は ac-test に移しました。古い制作物の記録は旧版の [自己紹介](https://github.com/rebuildup/my-web-2025/blob/ed1b9dff8d1e2c8df33dd747a0f5cdae3d7d00c2/src/app/about/data.ts#L195) と照合。未確定の表彰や制作範囲は付け足していません。

| 技術 | 照合した箇所 |
| --- | --- |
| TypeScript | [型検査の設定](https://github.com/rebuildup/my-web-2026/blob/87445e846f666e0f57e0bd334a3810e255800136/tsconfig.json) |
| TypeScript | [Tastile Web](https://github.com/tastile/tastile-web/blob/8b51c4303f9fab43fe0f820fff228d0502413a5b/README.md#L31-L45) |
| React | [画面の組み立て](https://github.com/rebuildup/my-web-2026/blob/87445e846f666e0f57e0bd334a3810e255800136/src/routes/index.tsx) |
| React | [Tastile Web](https://github.com/tastile/tastile-web/blob/8b51c4303f9fab43fe0f820fff228d0502413a5b/README.md#L31-L45) |
| TanStack Start | [描画とルーティング](https://github.com/rebuildup/my-web-2026/blob/87445e846f666e0f57e0bd334a3810e255800136/vite.config.ts#L3-L17) |
| Hono | [公開 API の入口](https://github.com/rebuildup/my-web-2026/blob/87445e846f666e0f57e0bd334a3810e255800136/src/http/hono.ts#L1) |
| Panda CSS | [スタイルの設定](https://github.com/rebuildup/my-web-2026/blob/87445e846f666e0f57e0bd334a3810e255800136/panda.config.ts#L1-L16) |
| Cloudflare Workers | [D1 と R2 の接続](https://github.com/rebuildup/my-web-2026/blob/87445e846f666e0f57e0bd334a3810e255800136/cloudflare.config.ts#L230-L242) |
| Vite | [ビルドの設定](https://github.com/rebuildup/my-web-2026/blob/87445e846f666e0f57e0bd334a3810e255800136/vite.config.ts#L3-L17) |
| Biome | [書式と検査の設定](https://github.com/rebuildup/my-web-2026/blob/87445e846f666e0f57e0bd334a3810e255800136/biome.json) |
| Next.js | [Web 版の構成](https://github.com/tastile/tastile-web/blob/8b51c4303f9fab43fe0f820fff228d0502413a5b/README.md#L31-L45) |
| Kotlin | [Android 版のビルド設定](https://github.com/tastile/tastile-android/blob/8bef645246ead1c9720165f74867943f328fb945/app/build.gradle.kts#L1-L7) |
| C# | [Windows 版のプロジェクト](https://github.com/tastile/tastile-desktop/blob/b182c39ac72830ca13022140bd201273cdc10ee7/src/TastileDesktop/TastileDesktop.csproj) |
| C++ | [MultiSlicer の処理](https://github.com/rebuildup/Ae_MultiSlicer/blob/c5bf994b6de6f562564037aed00902ef50e51fd7/MultiSlicer.cpp) |
| After Effects SDK | [MultiSlicer の仕様](https://github.com/rebuildup/Ae_MultiSlicer/blob/c5bf994b6de6f562564037aed00902ef50e51fd7/README.md#L1-L4) |
| Rust | [テスト補助ツール ac-test](https://github.com/rebuildup/ac-test/blob/1553e038a0ab77fcdbfb23aa24ae03c7ff861ab7/src/main.rs) |
| Scratch | [掛け算ゲーム](https://github.com/rebuildup/my-web-2025/blob/ed1b9dff8d1e2c8df33dd747a0f5cdae3d7d00c2/src/app/about/data.ts#L64) |
| Unity | [リズムゲーム](https://github.com/rebuildup/my-web-2025/blob/ed1b9dff8d1e2c8df33dd747a0f5cdae3d7d00c2/src/app/about/data.ts#L95) |
| Flask | [文書エディターの試作](https://github.com/rebuildup/my-web-2025/blob/ed1b9dff8d1e2c8df33dd747a0f5cdae3d7d00c2/src/app/about/data.ts#L124-L126) |

### 未解消・未確認

負荷が高い時の初回に両幅で Aulymo の見出しが20秒以内に出ず、[390 390の待機表示](person/waiting/390-fail-aulymo-v03.png)・[1280 1280の待機表示](person/waiting/1280-fail-aulymo-v03.png) となりました。390 の経歴アンカーが上から47pxで隠れた試行もあります。負荷が下がった後に同じ tree で再計測し、8回とも押してから目的の見出しを検出するまで0.47〜2.58秒。タイムアウトを解消済みとは判定せず、通常条件の操作と分けます。凍結版で遅い遷移と途中復帰、出典・文言、当日の所属、同意と表示を再確認する必要があります。
