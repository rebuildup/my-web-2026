# #1266 — v2 制作 blueprint（2026-12-02 改訂）

適用正本: `three-design-proposals-goal-2026.md` c4f79c8d §15、Goal / Proof は同文書 AC-01〜09。§15 に基づく共通 editorial map は本書 §「共通掲載設計」に一元化する。下記の旧 v2 制作原則・コンセプトは研究記録であり、共通掲載設計と衝突する部分は使用しない。31ボードの個別修正・未制作 variant の追加は停止する。G/H/I・D/E/F と既存 J/K/L のボード・実装・証跡は保存し、既存 PASS を再制作案の受入証拠に読み替えない。

## 制作原則（正本 §1–§3 の具体化）

- **CSS スキンではなく実装**: 案ごとに route 層で異なる React 構成（scene component / layout / 素材 pipeline）を持つ。`data-proposal` + `proposal.css` の外観差し替えのみの案は不合格。
- **素材加工を実施**: 実素材の抽出・切り抜き・合成・再構成を行い、加工済み資産（静止画・SVG・canvas 素材）を repo に commit する。cover のそのまま配置は不可。
- **キャラクターに役割**: Melty（`public/pets/melty/` 8 poses）と SiteMark（`src/home/mark.tsx`）を各案の体験内で動かす。置物化しない。
- **時間的演出**: scroll 連動の連続的構図変化・場面転換・状態変化を実装。単発 fade/slide 不可。
- **視覚批評ループ**: 視覚入力可能なレビュー手段を制作・批評に組み込む。機械検査と美的判定を分離。

## 素材棚卸し（確認済み）

| 素材 | 場所 | 加工候補 |
| --- | --- | --- |
| Melty sprite 8 poses | `public/pets/melty/*.webp` | ポーズ切替・吹き出し合成・シーン配置の新規作画 |
| SiteMark | `src/home/mark.tsx` | 案ごとの役割設計（印章/標識/案内等） |
| tool previews | `public/tool-previews/*.webp` 15枚 | 実物 UI の切り抜き・再構成・モックアップ合成 |
| portfolio covers/media | portfolio obligation → R2/works.json | 媒体別トリミング・連結・フィルム化 |
| github-profile works | `public/github-profile/works/*.webp` | 一覧壁・タイムライン化 |
| 映像作品 | portfolio media（reel 等） | **フレーム抽出（ffmpeg）→ コマ割り/フィルム素材として commit** |
| フォント | `public/fonts/` | 案別タイポグラフィ設計 |

## 3案コンセプト（構造・時間・空間で複数軸差）

### J — SCREENING ROOM（試写室）
- **比喩**: 映像作品を「上映」する空間。作品=プログラム、閲覧=試写。
- **構造**: Portfolio index は上映スケジュール表（時刻割）ではなく「現在上映中/次回上映」の劇場型キュレーション。detail はフィルム・ストリップ状のシーン分割。
- **時間**: scroll = 上映進行。作品フレームが抽出画像として横断移動し、章ごとに「場面転換」（カット的な構図変化）。
- **素材加工**: reel/映像作品から ffmpeg で代表フレームを抽出し `img/v2/j-frames/` に commit。tool preview は「再生中モニタ」枠に合成。
- **キャラ**: Melty = 映写技師/案内。ポーズで「次の作品」「上映中」を示す。

### K — FIELD NOTES（観察帖）
- **比喩**: 制作過程を「採集・記録」するフィールドノート。作品=標本ではなく「観察エントリ」。
- **構造**: 時系列が主軸。Activity/Now/Stack を「日付見出し+観察カード」の一貫した日誌文法で再構成。Portfolio は「分類棚」ではなく「観察対象リスト→詳細で標本シート（図版+注記+測定値）」。
- **時間**: scroll = 日誌を遡る/進む。各エントリが「採取日→観察→考察」の3拍子で展開。sticky な日付目盛が進行を示す。
- **素材加工**: 作業途中の tool preview・github-profile works を「採取物」として切り抜き・注釈（手書き風 SVG マーク・測定線）合成。フォントは等幅+手書きの二層。
- **キャラ**: Melty = フィールド調査員。吹き出しで「今日の観察」を語る。

### L — WORKSHOP FLOOR（作業場の床）
- **比喩**: 机の上に作品・工具・メモが広がる物理的なワークショップ。閲覧=手に取って見る。
- **構造**: 平面ではなく**傾斜した床面（isometric/tilted plane）**に要素を配置。hero は机上の「今日の仕事」ジオラマ。各 route は同じ床の別エリア（棚/工具箱/掲示板/来客カウンター）。
- **時間**: scroll = カメラが床の上を滑走。要素が手前に「持ち上がる」parallax と、ホバーで「手に取る」tilt/lift。
- **素材加工**: tool previews・works covers を「紙片/写真/工具」として切り抜き、影・テープ・ピン留めの合成 SVG/CSS を commit。床の目盛・方眼は生成グラフィック。
- **キャラ**: Melty = 作業場の常駐者。棚から出てくる/道具を持つポーズ遷移。

## 実装方式（案共通の骨格、表現は案別）

- 候補ごとに `src/routes` 配下の page composition を分岐する仕組みを新設（`data-proposal` 検出 → 案別 scene component を render）。既存 primitive/トークンは機能・a11y 契約の範囲で再利用するが、構図・DOM・素材は案固有。
- 加工資産は `img/v2/<proposal>/` に commit（ffmpeg 抽出フレーム、合成 SVG、切り抜き webp）。
- 検証は既存資産を再利用: axe/geometry/dynamic-route/perf/interaction の各 audit を v2 にも適用。

## 未解決（制作開始前に確認）

- **視覚批評の実行手段**: AC-08 の独立視覚評価は、直接画像を観察できる独立レビュアーで行う。制作者の画像観察は自己検査と明記し、過去のレビューや機械検査を再制作案の独立評価に代用しない。

## 共通掲載設計（§15 対応）

### 閲覧経路と情報の区別

採用担当者が Home から実作品を選び、本人の担当と根拠を確認し、About / Contact へ進む経路を中心とする。一般利用者の Tools → 起動の短絡経路も保持する。作品は作品 slug、ページ移動は route、活動は roster / timeline の ID で扱う。About / Tools / Index を作品名として展示しない。

Home は「木村友亮 / samuido」「ソフトウェア・映像・デザインを制作する人」と作品の実物を同時に見せる。所属・学年は `src/about/data.ts#identity` の記載以上に更新・推測しない。実績から説明できない技能、受賞、顧客数、利用者数、制作日、成果率は掲載しない。Home の要約を About / Now の全文に重複させない。

### 情報 ID と作品選定

全案が同じ選定・同じ順序・同じコピー・同じ根拠を使う。これは比較候補用の編集決定であり、公開正本の `selected.ts`、CMS の公開状態、README の作品選定は変更しない。

| 情報 ID | 掲載内容と本人の担当 | 出典・確認範囲 | 配置・選定理由 |
| --- | --- | --- | --- |
| P-identity | 木村友亮 / samuido。ソフトウェア・映像・デザインの制作 | `src/about/data.ts#identity`。同一人物のハンドル説明は About で掘り下げる | Home の識別と About。ブランド名だけで本人を隠さない |
| W-multislicer | MultiSlicer / 2025。After Effects で画像をスライスするエフェクトプラグイン。担当: プラグイン開発 | snapshot `multislicer`: role=`Plugin developer`、説明・デモ・配布先・ソースURLあり。実装方式や性能は本文だけでは未確認 | 代表作1。開発と映像表現の接点。最初の詳細経路をこの作品に固定 |
| W-fes | 宇部高専祭ウェブサイト2025 / 2025。担当: Web開発。本文でテーマグラフィック・マップ制作への関与を確認 | snapshot `kosen-fes-2025`: role=`Development`。本文に Illustrator でのマップ制作、公式サイト、GitHub。全ビジュアルの単独著作とは主張しない | 代表作2。Webとグラフィック、実利用場面と設計判断の証拠 |
| W-seishun | 青春コンプレックス / darupoi様 / 2026。担当: MV制作 | snapshot `seishun`: role=`Video production`。本文の歌唱・MIX・Edit・Illust のクレジットを維持。作曲・歌唱・イラスト制作を本人の担当に含めない | 代表作3の候補。映像能力を独立して示す。再利用範囲は下記素材表の制限に従う |
| W-pomodoroom | pomodoroom / 2025。担当: 開発。タイマー、メモ、画像、ミニタイマー | snapshot `pomodoroom` の説明と制作本文。外部サイトの現在の稼働は別途観測が必要 | Portfolio の補完作品。製品UIと利用目的。主要3作と同じ大きさで反復しない |
| W-aulymo | Aulymo。リリックモーションを作るAEスクリプト。担当: ツール開発 | snapshot `aulymo-v01` / `aulymo-v02` / `aulymo-v03`。v01・v02にデモ/配布先、v03に更新投稿。版を混同しない | 関連作品。現時点で静止画なし。空サムネイルを作らず、実デモへの導線を使う |
| W-reel | REEL 2025。2025年に制作した映像のまとめ | snapshot `reel-2025`。YouTube URLは本文内。media配列は空 | 映像の補助経路。個別作品の担当説明の代用品にはしない |
| A-current | my-web-2026 / Tastile / After Effects / AI coding agent の注力状況 | `src/home/current/roster.ts` の statusJa と weightLevel。記録日は2026-11-24。実測日は `git-facts.json` と区別 | Home は my-web-2026 の短い要約と Now 導線。Now で4対象を展開。活動宣言を完成実績として展示しない |

### 素材 ID と情報の対応

元データは `src/portfolio/notion/generated/snapshot.json`（contentDigest `sha256:824c8df21a4a0abfb369a466ed3c616c65dc224bfb8c7736afed427e8fb9f549`）。public + published と権利確認は別である。snapshot 内の対象メディアの rights はいずれも `unrecorded`。一方、既存ローカルWebPには下記 inventory 記録がある。この差を消して「全素材確認済み」としない。

| 素材 ID | 実在する素材・対応情報 | 使用目的・加工範囲 | 権利・確認状態 |
| --- | --- | --- | --- |
| M-multi-cover | `public/github-profile/works/multislicer.webp` → W-multislicer。元 `portfolio/multislicer/20250503_multi.jpg` | 製品の識別。画像を切断・変形してエフェクトの実出力と偽らない | `quality/asset-license-inventory.json#github-profile-works`: MIT / repository-generated / published。ただし ownerConfirmation は unconfirmed、元メディア rights は unrecorded |
| M-fes-cover | `public/github-profile/works/kosen-fes-2025.webp` → W-fes | 実際の制作対象の画面。別作品の図版へ流用しない | 同 inventory 記録の範囲。チケット単体素材とは別 |
| M-fes-ticket | `editorial-study/festival-ticket.webp` → W-fes。元リポジトリ `rebuildup/kosen-fes-2025`、固定 commit `58fe915c8e1e66fd3daeee71214ec433e075b015` の `public/assets/ticket.webp` | 高専祭の実チケット図版。取得済み。サイトのスクリーンショットからの切り抜きではない。制作本文との対応と画像を自己確認 | 元リポジトリの MIT / Copyright (c) 2025 Ube National College of Technology。原文を `editorial-study/festival-LICENSE` に同梱。CMS側 rights=unrecorded は変更しない |
| M-video-cover | `public/github-profile/works/seishun.webp` → W-seishun | 既存公開カバーの識別表示。歌唱・MIX・Edit・Illust のクレジットへ到達可能にする | 同 inventory は公開済みカバーに限定。新しいMVフレーム抽出・再編集・動画の再配布は確認済みとしない |
| M-pomo-cover | `public/github-profile/works/pomodoroom.webp` → W-pomodoroom | 製品UI。タイマー等を示す。現行稼働の証拠とは呼ばない | 同 inventory 記録の範囲 |
| M-brand | `src/home/mark.tsx` の SiteMark | 本人/サイト識別、視線・行動の誘導。黄色・白・黒の輪郭と顔の同一性を維持 | 旧サイトの source commit がコンポーネントに記録されている。新キャラを Melty と命名しない |
| M-pet | `public/pets/melty/{idle,look-down,look-left,look-right,look-up,running-left,running-right,waving}.webp` | 操作への反応。SiteMark はベクターの識別マーク、pet はスプライト。どちらも黄色・白い顔面・黒い目の既存資産を保つ。ストリップ全体ではなく192×208のセルを表示 | `docs/verification/legal/pet-melty-rights-review.md` §1 に「ownerのオリジナルキャラでownerのアイコン」との2026-11-01申告、Home/Aboutで公開可。ライセンスはNOASSERTION。新しい身体構造・衣装・顔は確定しない |

デモは W-multislicer の `https://youtu.be/X7XddKpTolw`、配布は `https://361do.booth.pm/items/6872180`、実装根拠は snapshot 本文の `https://github.com/rebuildup/Ae_MultiSlicer`。デモ動画の取得・再配布許諾とリンク表示を混同しない。画像をCSSでスライスする試作は Prototype としてなら扱えるが、プラグインの実行結果とは呼ばない。

### ページ別 editorial map

| 面 | 具体的情報・素材 | 主張・主要操作 | 従属情報・遷移 |
| --- | --- | --- | --- |
| Home | P-identity、W-multislicer / W-fes / W-seishun、対応する M-*。A-current の my-web-2026 要約 | 実作品から制作領域を伝える。作品名と担当を画像に隣接。作品詳細へ直接移動 | 全作品→Portfolio、現在→Now、人物→About、連絡→Contact。状態・広告・同意は別の運用領域 |
| Portfolio | 同じ代表作品→既存全公開作品。選択中 slug と同じ図版・担当・リンク | 鑑賞と探索。既存の分類・検索を維持。選択時に画像と詳細リンクを同期 | 全件・媒体別一覧。件数を主役にしない。存在しない画像枠を表示しない |
| Work detail | 最初の経路は W-multislicer。M-multi-cover、実デモ、配布、ソース | 実物→プラグイン開発の担当→説明→根拠。デモ・配布・ソースを別の操作名で表示 | 課題/実装/結果が出典で空なら創作しない。関連 W-aulymo、作品一覧に戻る |
| About | P-identity。W-multislicer=開発と映像、W-fes=Webと図版、W-seishun=MV制作 | 能力を対応する実績で裏付ける。人物像・経歴は既存データ | ハンドルの説明、将来の志向、Contact。未確認の経歴を追加しない |
| Now | A-current 4件、rosterの文言・状態、git-factsの観測値 | 注力の宣言と実活動を区別。更新日と観測対象を表示 | Activity・関連リポジトリ。架空の進捗率・完了予定なし |
| Stack | 既存 stack データと実プロジェクトの使用根拠 | 技術→用途→作品。根拠のない習熟率なし | 全技術一覧は補助。W-fes等の実装を未読のまま技術名を補完しない |
| Activity | 既存 timeline loader の作品/リリース/記事 ID・日付・出典 | 公開/更新の時系列を読む。作品またはリリースへ移動 | 年集計はデータの単位を維持。作品期間を公開日と偽らない |
| Tools | `src/tools/manifest.json` の公開ツール ID・用途・起動先、実 tool-preview | 用途から選び、起動する。Portfolioの作品展示と区別 | 使い方・関連作品。配信方式やツール数は補助 |
| Tools detail | 選んだ同一 tool ID の実 iframe | 読込・エラー・再試行・実操作。操作範囲に装飾を重ねない | Toolsへ戻る。iframe描画を確認してから撮影 |
| Keyboard | 既存 snapshot / parser / geometry の配列・キー機能 | 位置と機能を対応。実際の配列操作を保持 | 設定詳細、Dotfiles。架空のキー/機能を描かない |
| Dotfiles | 既存 `src/projects` の公開 snapshot・固定コミット・リンク | 開発環境の構造と再現入口 | 上流README・Keyboard。設定の全件羅列なし |
| Contact | `src/contact/channels.json` の有効な公開連絡先 | 実連絡先をfirst-viewの主要操作にする | 用途と注意。存在しないフォーム・送信完了を作らない |
| Links | 既存公開リンクの用途と実URL | 行き先を選んで移動 | 内部検証履歴は非表示 |
| Commission | `src/contact/commission.ts` の受付状態・範囲・条件 | 状態を先に示し、対応実績と相談先を結ぶ | 制作工程。受付再開や納期を推測しない |
| Design System | その案で実使用する色・組版・素材・操作・モーション | 実物の見本と適用例を閲覧 | 公開境界を維持。長い検証記録は資料側に置く |

### 同じ内容を3つの体験に変換する

| 案 | Home → Portfolio → MultiSlicer詳細の連続体験 | 空間・操作・時間の違い |
| --- | --- | --- |
| J / SCREENING ROOM | 実作品の大きな画面と本人の短い識別→同じ作品を選んで鑑賞→MultiSlicerの実デモ、担当、配布・ソース | 作品の視聴面を主役にし、スクロールで作品から根拠へ画角を移す。自動動画再生で操作を奪わない。AboutやToolsを上映作品にしない |
| K / FIELD NOTES | 実物と担当の対照→作品選択と同期した図版→効果・制作判断・ソースを対応させて読む | 図版と根拠の近接が主構造。日付や図番号は実情報がある箇所のみ。別作品の画像や旧Portfolio画面を観察図版にしない |
| L / WORKSHOP FLOOR | 実制作物を異なる物として配置→選んだ作品を手前へ→製品の操作・出力・配布の関係を解く | 対象と道具・結果の関係を奥行きで示す。モバイルでは重なりを解いて対象→担当→操作へ。サイトのページ名を部品の代用品にしない |

3案とも同じ作品名・担当・リンク・検索対象を維持する。reduced-motionでは途中状態で止めず、同じ情報と操作を持つ完成構図を出す。薄いページを比喩で水増ししない。

### 素材の適用範囲と比較試作

作品選定と主経路は上記で固定する。元動画のダウンロード・フレーム追加抽出・MV再編集は行わず、既存カバーと正規の視聴リンクを使う。高専祭チケットはMITの固定コミットから取得した実物を使う。MultiSlicerは既存カバーの中央グラフィック領域（left=100, top=310, width=1000, height=580）を sharp / WebP q92 で抽出し、`editorial-study/multislicer-artwork.webp` とする。「製品紹介図版の一部」と明示し、稼働中のUIや新しいエフェクト出力を偽装しない。元動画・第三者イラストの包括的許諾や実績数値は主張しない。公開状態・CMS rights・ownerConfirmation は変更しない。

`editorial-study/index.html` は同一掲載内容による J/K/L の Home → Portfolio → 代表作詳細の構図・操作試作。旧31ボードの修正・variantではない。独立したDOM構成で作品選択・図版/担当/リンクの同期・検索/分類・戻りを比較する。分類は元snapshotの複数facetを保つ。比較撮影の選択作品は全案 MultiSlicer に固定する。SiteMarkのベクターとMeltyの既存セルを利用し、新キャラは制作しない。

- 起動: repository root で `python3 -m http.server 3040 --bind 127.0.0.1`、`http://127.0.0.1:3040/docs/visual/editorial-study/index.html#j/home` を開く。上部で案と表示モードを変更できる。
- 局所検証・再撮影: `node docs/visual/editorial-study/verify.mjs`。一時的なread-only HTTPサーバーを起動し、1440×900 / 390×844、Light/Darkの主要3面を撮影する。decode・font settle・画像破損・水平溢れ・HTTP/JSエラー・コントラスト等の局所検査、作品選択・検索/分類・キーボード・戻り・低モーションを確認する。新しい全ルート受入工程ではない。
- 出典と鮮度: `editorial-study/verification.json` のsource SHA256、snapshot digest、素材digest、撮影条件。サイト・データの全体受入は `not-assessed`、独立視覚評価は自己検査と別記する。
- 範囲外へのリンクは現行公開サイトへ移動する。全件データ・全ルート・iframe・広告/同意等の実装同等性はこの試作だけでは証明しない。HTML試作を AC-01 の3つの完成Web実装として数えず、旧実装の証跡と混ぜて1案の完成を主張しない。

共通機能baselineは `98747619a6566462345aefc6b3c0d5c63e0a5161`。保持する既存候補headは J `79670cdc` / K `e23142e2` / L `1cc6cb33`。3案ともsnapshot、current roster、contact channels、skills-lockのバイトは一致する。Kの `about/data.ts` にだけ既存の interest→works 対応追加があるが、identity本文は共通。再制作では上記の共通対応表を正本とする。

適用Skillはrepositoryの `skills/` を優先する。design-discipline / form-design / engineering-decisions、意味と掲載設計に content-design / code-naming、文章に writing-discipline、実画像の自己検査と独立批評の分離に visual-review。全候補のskills-lock SHA256は `1548c72caff71a3570931aa77caabfd837a7c09ac9eaa230c38426fb50085642`（aude-skills v0.14.1、design-skills v0.7.1と既存fork）。form-designは読込済みだが、Contactに存在しない入力フォームを追加する理由にはしない。AC-01〜09は変更しない。
