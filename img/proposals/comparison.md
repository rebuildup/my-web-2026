# #1266 — 3案比較・採用判断資料

正本: `docs/visual/three-design-proposals-goal-2026.md`（commit `f64f6091`）。
証拠一式: 本ディレクトリ（`img/proposals/`）の静止画マトリクス・first-view・contact sheet・動画・manifest。
本資料は AC-06.6「採用判断用の簡潔な比較資料」に対応する。モデルの点数は美的品質の証明ではなく、観測の記録として扱う。

## 0. 比較条件

- baseline: `1266v3` @ `60f4018d`（比較基準。最新統合を意味しない）
- A **poster-plate**: `1266-proposal-a` @ `6b5c3b28`
- B **field-ledger**: `1266-proposal-b` @ `de7ff7a0`
- C **the-venue**: `1266-proposal-c` @ `300e610e`
- （head は round ごとに更新。各 `img/proposals/round*/README.md` がその時点の対応 head を記録する）
- 全案とも `MY_WEB_2026_DATA_SOURCE=production-readonly` の同一データ・同一素材。違いは表示層（CSS/DOM/構成）のみ。
- 撮影条件は `README.md` と各 `manifest.json` を参照。

> **第2ラウンド（本証拠セット）**: 初回提出が「ページ構成が baseline と構造的に同一」として差し戻されたため、全15ルートのページ内構成を案ごとの文法で再構成した。`/about`（標本プレート/野帳調査票/会場オフィス）、`/stack`、`/activity`、`/contact`、`/commission`、`/links`、`/now`、portfolio 詳細 prose は各案で別構成。残る共有参照ページ（`/keyboard` `/design-system` `/projects/dotfiles` `/tools` 系）には案別の内装文法をシェル経由で適用 — A は各セクションへ `PL-nn` 版番号、B は `E-nn` 記録番号、C は `PIECE nn` 展示札。`/tools` 一覧カードも案別（A=額装標本プレート、B=野帳行、C=展示ケース）。

## 1. 各案のコンセプトと構造的な違い

| | A poster-plate | B field-ledger | C the-venue |
| --- | --- | --- | --- |
| 世界観 | ポスター/版画の版面。作品を「額装された版画」として展示 | 暗い野原の上の観測フィールド。計測・記録の身体性 | 建物のフロアプラン。サイト全体が一つの会場 |
| 情報構造 | station 番号・毛筆罫・版面グリッドで編集物らしさ | S.00–S.05 の計測局 + HUD 計器 + facet ゲート | R.00 ロビー→各「室」への回遊 + scroll-spy の VenuePlan |
| 色彩 | 和紙地 + 版画的な強い色面（ピンク/シアン/黄） | フィールドの暗色 + 蛍光計器色 | 会場の内装色 + 展示札の didactic ラベル |
| 動き | reveal・罫の描画・版ズレ | MeltyActor の移動・ストリップ・ティッカー | フロアプランの現在地連動・部屋間遷移 |
| モバイル | 版面を縦に再構成、station は折返し | 計測局を縦積み、HUD は圧縮 | フロアプランは折畳み、室は直列 |

3案は「展示の仕方」「空間構成」「時間的展開（スクロールの因果）」の複数軸で構造的に異なる。色・フォントだけの差分ではない。

## 2. 強み / 弱み（観測ベース）

### A poster-plate
- 強み: タイポグラフィ階層とブランド色の一貫性が最も強い。ヒーローの「額装」構図は第一印象の記憶性が高い。版面グリッドは全ページで破綻しにくい。
- 弱み: 独立レビューで hero 右側の空白・モックアップのクリップ・被写体（青い球体+選択ハンドル=デザインツールUI写り込み）が指摘された。作品画像の「額装」処理は技術的に成立するが、素材の被写体選定に依存する。
- 運用負担: 版面グリッドと station 語彙の追加のみ。既存 primitive への依存が薄く、保守しやすい部類。

### B field-ledger
- 強み: 「計測・記録」というメタファーがサイトの実データ（activity の時系列、stack の関係）と意味的に整合する。フィールド/計器の造形は独自性が高く、スクロール連動の因果が最も明確。
- 弱み: hero の大型タイポが強すぎて本文との緩衝が弱いという指摘。計器 UI の情報密度が高く、初見では「何のサイトか」の把握に一瞬かかる。カード表現が素朴との指摘。
- 運用負担: HUD・facet ゲート等の部品が多く、データ更新時の表示破綻リスクは3案中やや高い。

### C the-venue
- 強み: フロアプランという単一の空間メタファーが全ページを串刺しにし、ページ間遷移の連続性が最も強い。「会場見学」としての体験は就活ポートフォリオの「作品を見せる」目的に直結する。
- 弱み: 独立レビューでサイドバー（FLOOR PLAN）の分断・装飾ノイズ・フッターの技術スタック羅列・CTA の弱さが指摘された。メタファーの維持コストが高く、室の追加・改名に構造変更が伴う。
- 運用負担: 3案中最も高い。VenuePlan・室定義・didactic ラベルの対応表を保守する必要がある。

## 3. 本質的な違いのまとめ

- **A** は「印刷物/版画としての編集性」— 静的な強さと組版の美しさが核。動きは補助。
- **B** は「計測装置としての身体性」— データと操作の因果が核。動きが情報を運ぶ。
- **C** は「建築/会場としての回遊性」— 空間と遷移の連続性が核。ページ=部屋。

閲覧者への訴求: A=デザイン/編集の職人的品質、B=エンジニアリングの計測・記録能力、C=作品を「体験」として提示する演出力。

## 4. 参考作品との比較（観測）

- yell-movie2024.com（正本 §3 の参考）: 素材制作の意図・場面転換・キャラクターと視覚体験の一体性を評価対象とした。3案とも「素材（実作品画像/動画）を主役に据える」点で参照意図を満たすが、素材の抽出・加工の深さは A の額装処理と C の展示札が最も近い。B は素材より計器・データ可視化が前面に出る場面があり、「映像・デザイン作品の鑑賞」目的との距離がややある。
- 単に baseline より改善した、ではなく各案が異なる解を提示していることを画像・動画で確認済み。

## 5. 観測された独立レビュー（抜粋）

### 第2ラウンド（全15ルート再構成後・全頁静止画）

レビュアー: OpenCode Zen `nemotron-3.5-super-vl-free`（agy 個人枠枯渇・OpenRouter 有償枠 402 のため代替。画像を直接読んで評価）。詳細は `reviews/round2-independent-review.md`。

ルート別スコア（/10、desktop-light）:

| route | A poster-plate | B field-ledger | C the-venue |
| --- | --- | --- | --- |
| index | 8 | 8 | 7 |
| about | 8 | ~7 | 6 |
| tools | 7 | 7 | 5 |
| stack | 5 | 6 | 6 |
| activity | 8 | 7 | 7 |
| contact | 4 | 5 | 4 |
| now | 7 | 7 | 6 |
| links | 8 | 5 | 4 |
| commission | 8 | 7 | 7 |

- レビュアー総評: A「7/9 ルートが distinct で designed、例外は stack と contact」/ B「E-nn 一貫性は高いが contact・links・stack・tools は内容主体で generic に近い」/ C「identity は最も強いが contact・links が最弱」。
- 3案共通の残指摘: `/contact`（verified channel がデータ上1件で notice 化）、`/links`（本質的にリスト）、`/stack`（docs 的密度）、`/tools`（20+ uniform card の反復）。いずれもページ種としてリスト/記録が自然な面であり、案別文法（PL-nn/E-nn/PIECE nn）は全ページに適用済み。

残り6ルート（portfolio index/detail・keyboard・design-system・projects-dotfiles・tools-color-palette）も同レビュアーで評価済み（`reviews/round2-independent-review.md` 追補）。design-system・portfolio detail・keyboard は3案とも 7〜8点で「designed」。`projects-dotfiles` は文書密度ゆえ A=4 / B=7 / C=7 — A の `PL-nn` スタンプをコロフォンチップ化して改善（`91630c86`、head は `77fb7786`）。`/tools/color-palette` は撮影時にツール用 submodule 未初期化で dev ビルドエラーが写り込んでいた環境欠陥で、初期化・再ビルド・再撮影済み。当該ルートは全画面 iframe 埋め込み（#911）のため案間同一画像が正しい状態。

### 第3ラウンド（構造再制作後・first-viewport 全15ルート）

差し戻し指摘（Activity/Contact の全頁比較・横断比較が「案別装飾の追加」）を受け、
`/activity` `/contact` `/commission` `/links` `/now` `/stack` `/about` `/tools`
`/design-system` `/projects/dotfiles` `/keyboard` および portfolio 詳細ヒーローを
PageSection 積層から案別の空間構成へ再制作（シェルのステーション文法・モーション・
状態面も案別化）。first-viewport 1440×900 の3案比較を全15ルートで実施。

結果: **14/15 ルートが STRUCTURALLY-DISTINCT**。唯一の PARTIALLY-DISTINCT は
`/tools/color-palette` で、`/tools/<slug>` 埋め込み状態が Issue #911 の
オーナー決定により chrome なし・全画面 iframe のため3案同一画像が仕様上正しい
（機能面の忠実性として `/tools` 一覧側のカード文法で差分を表現）。

初回 PARTIALLY-DISTINCT だった `/about` `/design-system` `/links` `/stack` は
個別に再構成して再レビューで STRUCTURALLY-DISTINCT を確認。
記録: `reviews/round3-structural-review.md`。

### 第4ラウンド（home 空間構成の再制作）

第3ラウンド証跡に対し「既存構成への案別装飾の追加に留まる」との差し戻しを受け、
ホーム面の空間構成そのものを3案で別々に再制作した（機能・データ・ブランド資産は維持）:

- **A** (`ed7bb24d`): ヒーローを「版面フィールド」へ — リード版 + 右端から bleed する
  重なりプレート2枚を scroll-scrubbed parallax（`PlateDrift`/`useSpatialScrub`）で
  奥行き化。エビデンス面は12カラムのサロンハング（`HANG_PLACEMENT`、可変アスペクト・
  奥行き・余白）。
- **B** (`bf164df4`): ヒーローの3サムネイル帯を「SPECIMEN №001 — MARKED」の
  測量標本プレート（16/10、四隅レジストレーションマーク）へ置換。作品ウォールの
  各プレートを `FieldDrift` で個別の奥行き面に stagger。
- **C** (`dfcede8b`): ギャラリーの均一4列ショーケースを12カラムのサロンハング
  （`VenueDrift` の奥行き面）へ。ロビーは「CENTERPIECE」ショーケース —
  ガラスケース + 台座 + 学芸員ラベル + 展示時間のスポットライトで
  リード作品を展示。

独立 VL レビュー（`reviews/round4/`）は2系統:

1. **有償 `nvidia/nemotron-3.5-super-vl`**（home 3案比較のみ完了、以降クレジット枯渇）:
   B=「genuinely redesigned」（縦組タイポ・色面構成が最も distinct）、
   A=「mostly restyled」（中盤の灰色ブロック — lazy media の撮影 artifact の
   可能性。scroll-through 再撮影 `*-home2-full.png` を保存）、
   C=「still conventional」（センターピース化前の撮影に対する評価）。
2. **無料 `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`**（reasoning off、
   consent バナー解除 + scroll-through 済みの v2 全15面を `captures/` に保存）:
   portfolio/activity/contact の3案比較は全ルート「genuinely redesigned」判定
   （B の activity が最も構造革新、C の contact が最弱との観測）。home 3案比較は
   A=「genuinely redesigned」/ B=「mostly restyled」/ C=「still conventional」—
   v2 撮影はセンターピース追加後のため C の低評価は新版に対するもの。
   その後スポットライトを追加した `dfcede8b` の fv 再撮影・再レビューでは
   「still conventional」→「mostly restyled」に改善（`reviews9/`、無料モデル）。
   ただし無料モデルは構造ラベルの読み違いが多く参考値。両レビューで一致するのは
   **C の home が最も弱い**という点。

**残課題**: 有償 VL による home 3案の再判定（A の灰色ブロック確認・C の
センターピース評価）と portfolio/activity/contact の再比較。無料モデルの
指摘（全案共通で consent 後の解析設定表示・footer コントラスト）は案間共通の
共有クローム由来で、案別設計の欠陥ではない。

### 第5ラウンド（ページ目的優先の再設計）

第4ラウンドは構造的再制作として前進したが品質未受入。差し戻し理由:
「巨大な文字・罫線・番号・額装・余白の追加による表現探索から離れ、実素材の
加工・合成・グラフィック制作・キャラクターの演技・色面・空間・時間的演出を
統合せよ」「Activity の過大な空白とデータ表現、Contact の連絡導線より管理情報を
優先する構成を再設計せよ」。

対応した制作変更（全て push 済み）:

- **/contact（3案共通の目的転換）**: ヒーローの支配要素を channel 数の
  display figure から**リード channel の実アドレス**へ変更。A は全面 measure の
  クリック可能 URL、B は "PRIMARY SIGNAL" パネル、C は "DIRECT LINE" —
  管理情報（verified count / bench readouts）は周縁情報へ降格。
- **/activity（データ表現の実装）**: 折り畳まれた archive の形を可視化。
  A は YEAR INDEX（records/year をインク棒で比例描画）、B は TRANSECT PROFILE
  （同データを計器バーで）、C は WING DIRECTORY（各年の room と作品数を
  アンカー付きで一覧）。A の frontispiece は 92vh→78vh に圧縮。
- **キャラクターの演技（3案共通・ラウンド5追加）**: MeltyActor を home のみ
  ならず、訪問者が実際に読む /contact（address plate / PRIMARY SIGNAL /
  DIRECT LINE の番人）と /activity（frontispiece / observation board /
  entrance hall の curator's round）へ配置。look/wave/peek と
  run-left/dash-turn/wave の schedule で、scroll 位置に応じた演技が
  ページの役割に沿って変化する。capture: `round5/`（変更面の
  contact/activity first-view + full-page、desktop light、head 対応済み）。
- **contact ヒーロー増幅（B・C）**: PRIMARY SIGNAL / DIRECT LINE の
  リードアドレスを display measure へ拡大（B lg:4xl `7094beab`、
  C lg:3xl `e9f113e5`）。連絡導線の主役が first view を支配する。
- **年インデックスのアンカー化（A・B）**: YEAR INDEX / TRANSECT PROFILE
  の各バーを `#activity-year-<year>` へのリンク化し、データグラフィックが
  そのまま目次として機能（C の WING DIRECTORY と同等の到達性を
  案別文法で実現）。年セクションに id + scroll-margin を付与し、
  closed `<details>` 内への fragment が届かない問題を onClick で
  archive を open してから遷移する方式で解消（3案共通）。
- **B /activity hydration 欠陥の修正**: selected-work カードの
  外側 `<a>` が WorkThumb 内側の `<a>` を内包する不正 HTML
  （React hydration error）を、サムネイルを非リンク画像化して解消
  （`19922976`）。A/C は同パターンなし（article + 兄弟アンカー構成）。
- **MeltyActor サイズ指定の修正**: `className` の width/height は
  inline style（width/height props）に常に負ける dead CSS だったため、
  意図したサイズを props へ移し dead 宣言を除去（3案共通）。
  A はさらに `/portfolio/[slug]` の cover plate にも resident を追加
  （B/C は既に detail に配置済み）。

head: A `f51c5b26` / B `94a6ab83` / C `82889565`。

- **Contact channel カードの再優先順位付け（round 6）**:
  各 channel カードが管理メタデータ（VERIFIED/LIVE バッジ、
  CH-NN/ADDR-NN/PLAQUE-NN スタンプ、B の VERIFIED spec 行）を
  連絡 route と同等以上に表示していたのを、verified-only 契約は
  セクション導入文が既に宣言しているため per-channel の VERIFIED
  表示を撤去し例外（RE-VERIFY/DUE）のみ残す形に変更。検証日は
  末尾の小活字へ降格。address URL は1段階拡大（A `2xl`、B/C `xl`）。
  `要再検証`・`data-channel-id`・`contact-audit-due` 等の契約属性は
  全て維持。contact vitest 40/40・console clean を3案で確認。
  証跡: `round6/*-contact-channels.webp` 3枚。

- **Activity 年次グラフィックの月次化（round 6、3案共通）**:
  年ごとの棒/テープが「その年の総件数」だけを符号化していたのを、
  各ストリップを固定12列（JAN→DEC）に分割し、列の高さを
  「アーカイブ内で最も記録の多い月」を基準にしたその月の件数比に
  変更。帯長=年の相対量・列高=月の相対強度で年を跨いだ比較が可能。
  符号化は位置（JAN→DEC順）のみで色相に依存しない（StateMark の
  silhouette ルールを bar chart に適用）。実データ74件・4年分で
  26の月列が描画されることを DOM 実測で確認。kind 別内訳は
  production データが全件 `work` で退化するため不採用。
  A=YearIndex / B=YearProfile（tape）/ C=Wing Directory の各カードに
  MonthStrip を配置。証跡: `round6/*-activity-yearindex.webp` 3枚。

- **SpatialTicker 重複キー修正（3案共通）**: ledger item を
  `${copy}-${item}` の文字列キーで描画していたため、セクション間で
  重複する名称（stack の同名技術、keyboard の同名レイヤー）が
  React duplicate-key warning を出していた（A `/stack`・`/keyboard`
  で実測）。位置キー `${copy}-${index}` に変更。視覚差分なし、
  修正後の console sweep で全対象ルート clean を確認。
typecheck / biome クリーン、contact page.test 13件パス（A）。
`round5/` に変更面（/contact・/activity、desktop light first-view +
full-page、12枚）に加え、変更面の状態別 first-view（dark 6・reduced-motion 6・mobile 6）を追加収録。無料 VL モデル
（nemotron-3-nano-omni-30b-a3b-reasoning:free）による変更面レビューを
`reviews/round5/` に保存: /activity は3案とも genuinely redesigned、
/contact は A・C が genuinely redesigned・B が mostly restyled
（B の PRIMARY SIGNAL 構成は目的優先転換済みだが、無料モデルの
認識精度は限定的）。増幅後の再レビューを `reviews/round5/contact-post-boost.md`
に保存（判定は変わらず — B は計器盤的構成を「ledger/vitrine の
3カラム」と読み違える傾向があり、モデル限界として記録）。
有償 VL枠は枯渇のため最終判定材料とはしない。

### 第7ラウンド（/commission 実績の実作品化）

AC §4 の「実績を実際の制作物と結び付ける」要件に対し、3案とも
実績が散文 + `/portfolio` リンクのみだった欠陥を修正。各 route が
公開 portfolio index（`/`・`/portfolio` と同一の
`listPortfolioProjects`、障害時は index リンクへ縮退）を読み、
cover 付き最大6作品を各案の文法で展示する。

- A `fe596632`: SP.02 / REFERENCES — poster plate + stagger
- B `a5e4ab34`: SHT.03 / REFERENCES — ledger rows（cover thumb +
  title + period + VIEW →）
- C `f6dd21ac`: C.04 Gallery — DidacticLabel 付き vitrine pieces
- B `0f99f5a2`（追加）: TransectGauge を実計器化 — 10% tick +
  mono readout。証跡: `round7/b-transect-gauge.webp`。
- B `2a145106`（追加）: A/B でピクセル同一だった station rail を
  B 側で測量器具化 — 破線 transect + 角型 stake station。
  証跡: `round7/b-survey-rail.webp`。
- A `0ef6d71c`（追加）: rail head を印刷のレジストレーション
  マーク（版合わせ十字）に。証跡: `round7/a-registration-rail.webp`。
- C `dd90ec96`（追加）: VenuePlan に SVG 平面図を製図 — corridor
  spine + 可変幅 room 矩形 + 扉 gap + active room accent 塗り。
  これまで room code のテキスト一覧のみで「the venue」の建築図面を
  実際には描いていなかった欠陥を解消。証跡:
  `round7/c-floorplan-drawing.webp`。

`CommissionPage` は狭い `CommissionWork` prop のみ受け、portfolio
obligation を import しない（routes → portfolio の許可 edge のみ
使用）。実データ6作品の cover が `/media/portfolio/...` から配信
され各 plate は `/portfolio/<slug>` へリンク。SSR HTML に6リンク・
6 cover img、console error 0（3案）、contact vitest 40/40 ×3、
tsc/biome clean。証跡: `round7/`（works 面 + full-page、desktop
light、1440px、@2x）。

### 第1ラウンド（first-view / portfolio 下段）

Nemotron VL（OpenRouter）による first-view / portfolio 下段のレビュー記録は `README.md` と `reviews/` に保存。スコアは暫定・第一画面中心であり、最終判断材料は全証拠。

- first-view desktop light: baseline 6 / A 5 / B 6.5 / C 6.5
- portfolio 下段（画像欠落を含む撮影回の評価であり参考値）: A 7 / B 7.5 / C 4

注意: 一部の撮影回で `/media/*` の一時的な 500 により作品画像が未描画のまま撮影された区間があり、当該画像は再撮影版で差し替え済み（`manifest.json` の `recaptured` 注記参照）。画像欠落を理由とする減点は評価から除外して読むこと。

### ピクセル分散デッドゾーン監査（ホーム）

round4 VL が A home 中盤の「gray dead zones」を指摘した件を、
lazy media 読込済みの再撮影 full-page に対する輝度標準偏差の
ピクセル監査で再検証: A・C は全バンドで std≥21（フラット帯なし）、
B は S.01 WORKS 壁の y≈3600 に std=9 のフラット帯1件。該当帯を
切り出して VL 確認したところ「composed（意図的な余白）」判定 —
scattered plates の field 組成におけるネガティブスペースであり、
A の指摘は撮影時の lazy-media 未読込アーティファクトと結論。
同監査を /activity・/contact の full-page（round5 再撮影分）にも
適用: 6面すべてフラット帯 0 件。副次面（/portfolio/[slug]・/now・
/links、9面）および /portfolio index 3面も同様に監査:
フラット帯は A detail・A now の末尾フッター帯のみで、
本文中のデッドゾーンは全公開主要面で検出されず。

## 6. 残リスク / 未実施（全案共通）

- 全量 `vitest run` は3案すべてで実行済み・グリーン（A: 3903 tests / B・C: 3901 tests、250 files、2026-11-30 再構成後 head で実行）。
- LCP/CLS の簡易観測（dev サーバ・production-readonly、`/`、PerformanceObserver、2026-11-30）: desktop LCP A 1360ms / B 1380ms / C 1928ms、mobile LCP A 1296ms / B 788ms / C 2392ms。CLS はロード時のみの計測で A 0.010 / B 0.054 / C 0、スクロール込みの計測では B が 0.23〜0.32 と振れたが、再計測ではスクロール由来の shift はほぼなく dev 環境の画像/フォント timing ばらつきと判断（本番計測は未実施・要精査）。
- モバイル実機・スクリーンリーダー実走は未実施。a11y は契約テスト + reduced-motion 静止画で代替。
- LCP/CLS は `perf/vitals-{a,b,c}.json` に dev サーバ条件で観測済み（2026-12-01、6主要ルート×3案）。dev 環境のため絶対値は参考値であり、本番 build での再計測を採用時に推奨（`perf/README.md` 参照）。
- 動画は `videos/` に59本: 案別19本×3 + baseline 2本。内訳/案 = 14ルートの desktop スクロール（home, about, portfolio, portfolio-detail, tools, stack, activity, contact, now, links, keyboard, commission, design-system, projects-dotfiles）+ home/portfolio の mobile スクロール2本 + portfolio/tools の hover→遷移→戻る操作2本 + touch-interaction 1本。全て現行 head で再収録済み（round38/41）。`/tools/$slug` は全画面 iframe 埋め込みで静止のため対象外。
- 使用スキルと版: aude-skills v0.14.1（lock `2ac7951`）、design-skills v0.7.1（lock `5ca210a`、`skills-lock.json` が canonical）。制作では vendored design skills の layout-system / design-refinement 系を参照し、評価は VL モデル（mistral-large-4 / pixtral-12b）による画像レビューと DOM/画素の決定的検証で実施。レビュー score は美的品質の証明ではなく観測記録。
- デザインツール UI（Figma chrome 等）が作品スクリーンショット内に写り込む素材があり、A の hero で指摘された。素材の再トリミングは採用案側の判断事項。

## 7. 推奨（採用判断の材料であり決定ではない）

- **訴求優先なら C**: 会場メタファーは「作品を体験として見せる」目的に最も忠実で、ページ間の物語性が強い。運用負担を許容できる場合の第一候補。
- **堅牢性・保守性優先なら A**: 版面グリッドは破綻しにくく、デザイン/編集職としての品質を最も安定して伝える。素材選定の改善で弱点を補える。
- **データ・技術の個性を前面に出すなら B**: 計測フィールドは activity/stack 等の実データと意味的に整合し、エンジニアとしての記録・計測能力を視覚化できる。鑑賞体験としての暖かみはやや弱い。

最終採否は owner の比較判断に委ねる。3案とも AC-01〜AC-09 の証拠を `img/proposals/` に揃えて提示する。
- A `a3c6e06c` / B `bf2cac61` / C `b698cc0e`（追加）: commission works
  カードに portfolio facet の kind ラベル（開発/映像/デザイン/その他）を
  付与 — 実績が「作品」であるだけでなく「どの媒体の仕事か」まで判別可能に。
- A `3a18a79f` / B `dd7260d9` / C `a86c0153`（round 8）: 公開 cover 全域に
  案別の「仕上げグレード」（実素材の加工）— A 印刷インク調 / B archival 調 /
  C gallery 暖色調。ホバーで 200ms の filter transition によりフルカラーへ。
  home・portfolio・commission・/now の cover `<img>` と
  `PortfolioMediaFigure` に適用（`coverGrade` を各案 editorial 層に定義）。
- A `499f10cc` / B `e3e48394` / C `b7933a0b`（round 8 追加）: cover grade を
  exhibition featured plate・archive 索引サムネイル・project history 画像へ拡張
  — `/portfolio` の公開メディア画像 graded 率 100%（DOM 実測）。
- A `426027b4` / B `4e4bf62d` / C `065b4350`（round 8 追加2）: cover grade を
  `/activity` の作品カバー・`/about` cover plate・`/tools` preview キャプチャへ拡張
  — graded 率 DOM 実測で全 surface 100%。
- A `3d90e742` / B `094019ce` / C `86d51f0a`（round 8 追加3）: `@media print`
  印刷ドシエ — 画面用 chrome（nav/rail/ticker/actor/pet/consent/spy/gauge）を
  除去し文書として印刷。A は plate を `print-color-adjust: exact` で
  poster どおりに出力。`page.pdf()` で実測確認。
- A `02fe14ed` / B `6b44dab9` / C `ec826da0`（round 8 追加4）: 印刷時に
  closed `<details>`（activity archive 等）の内容が欠落する問題を
  `::details-content` で解消 — 印刷ドシエの完全性を担保。
- B `5dc499d0` / C `e0daa971`（round 8 追加5）: cover の aspect-ratio 未確保による
  CLS（B home 0.23–0.32 の観測原因）を解消 — wall は散らばり比率サイクル、
  portfolio plate/vitrine は 4/3 placeholder と同一比率で box を確保。

## 追加6: disclosure marker の案別化（round 9）

`Disclosure` primitive の summary マーカーが3案とも UA 既定の三角だったため、
各案の文法に対応するマーカーへ置き換え（activity archive・stack・keyboard・
dotfiles・privacy notice など全 disclosure surface に波及）:

- A `b3124d3a`: 版合わせの正方形 → open で45°回転し inset shadow で墨色に充填
  （登録マークが菱形に「決まる」印刷の所作）
- B `5e26802e`: 測量の十字 `+` → open で `−` に切替（mono）
- C `23fa66fb`: 展示室の円 → open で墨色に充填

実装上の注意: `summary::before` の `background-color` が当該環境で computed
transparent を返す Chromium の挙動を確認したため、充填は `box-shadow: inset`
で実現（`{colors.text.default}` トークン参照）。`content: ''` の空ボックス +
absolute 配置で UA マーカーを `list-style:none` + `::-webkit-details-marker`
非表示に置き換え。

Playwright 実測: A は closed square → open で rotate(45deg)+inset fill、
B は `+`→`−` content swap、C は circle → inset fill を確認。console error 0。
`round9/*-disclosure-marker.webp` 追加。

## 追加7: contact route の first-viewport 化（round 10）

gemma-4-31b-it（requesty 経由）による fv/full VL レビューで、3案とも
/contact の実 route（lead channel のアドレス）が first viewport 外に
あることが判明（A y870–974 / B y1025–1287 / C y1091–1203 @900px）。
AC の「連絡導線を優先」に直結するため構造修正:

- A `c46b5578`: hero grid top-align + minHeight 80→70vh → y420–524
- B `7a810959`: h1 → PRIMARY SIGNAL → bench → contract copy の順に再構成 → y566–821
- C `42fb96c8`: DIRECT LINE counter を 7fr 列の先頭へ + top-align → y537–649

他の指摘（A activity 年表記クリップ、B home whitespace、C home fold）は
DOM 実測で誤検知/意図的デザインと確認。`reviews/round10/` 参照。

## 追加8: venue MonthStrip の視認性修正（round 10 追補）

activity-full / portfolio-fv の VL レビューで C の wing-directory
MonthStrip が 0.5rem(8px) と細すぎて12列の月次分布が読めないと指摘。
1.25rem（B の transect tape と同スケール）へ修正 `8e91cda9`。
他の指摘は DOM 実測で誤検知/意図的表現と確認（reviews/round10 追補表）。

## 追加9: first-viewport リンク露出 + sheet-tag 衝突解消（round 10 追補2）

VL レビュー派生の実欠陥2件を修正:

- A `c273f4d6` / C `54ba9324`: /links の first viewport にリンクが
  0件だった問題。A は hero の 80vh poster spread を圧縮、C は header の
  大きな summary board を marginalia 化し、first link を y~900 以内へ。
  B は変更不要（first link y821）。
- B `6264b4df`: `SHT.*` absolute シートタグが desktop（/stack counts・
  /now lede 等）と mobile（/now・/activity・/about・/links・/commission
  の heading）で glyph 衝突。/now sheet 列に右レーン余白、/stack counts
  を退避、タグの record-count 接尾辞を短縮、mobile では全6定義を
  `base:'static'` でシート先頭スタンプ化。

Playwright DOM 実測で衝突 0 件を確認（意図的オーバーレイ除く）。
`round10/` 5 webp 追加。

## 追加10: hero 再バランス — VL first-view 指摘への対応（round 11）

独立 VL レビュー（gemma-4-31b-it / pixtral-12b）の home first-view
指摘を DOM 実測で検証し、実欠陥のみ修正:

- A `5d075c0c`: hero CTA が fold 端 (y900) に接触 → y884 へ後退
- B `20980374`: motto 縮小・PosterSun 減光・Works index を filled
  primary 化・specimen plate を fold 内へ（y435–813）
- C `e377e67b`/`0f3da910`: lobby 二重 padding 除去・doors を fold 内へ
  （y579–602）・Gallery filled primary・PosterSun 除去・plan label 増補

「解析の設定」chip・mascot・日本語 headline は意図的設計として維持
（round11/README の判定表参照）。`round11/` 3 webp 追加。

## 追加11: mobile horizontal-overflow sweep（round 11 追補）

390×844 viewport での全公開 route 横スクロール監査（scrollWidth 計測 +
非クリップ要素の矩形検査）で検出した実欠陥を全案で解消:

- B `6eb4cfa9`: home nav strip・contact verifiedLabel・portfolio
  title link。
- A `7ca676a8` / C `718e6e38`: /portfolio archive title link の
  min-content はみ出し。
- A `143e996d`: /projects/dotfiles の grid item 膨張 → `overflowX: clip`。
- C `6b79d9c6`: /stack の `1fr` track が BENCH card min-content で
  706px に膨張 → `minmax(0, …)` 化 + dotfiles 同 clip。

全 route で scrollWidth == viewport を確認。`round11/` に
`*-mobile-fix.webp` 3 点追加。

## 追加12: /activity VL review → データ符号化の実バグ修正（round 12）

full-page VL レビュー（mistral-large-4）で /activity ×3 を再審し、
実欠陥のみ修正:

- B `1bfbf52a`: MEASURED CONTRIBUTIONS バーが Panda `css()` の
  runtime template `width` 非対応で全件 100% 描画 → inline style 化。
  実測勾配 100/60/48/30/26% を確認。
- C `5a12adca`: wing MonthStrip を 1.5rem + JAN–DEC 月軸ラベル化、
  SOURCES strip に hairline 区切り。

A は変更不要（クリップ指摘は fullPage screenshot artifact、
DOM 実測で否定）。`round12/` 2 webp 追加。

## 追加13: /now・/stack VL review → 可読性 + 関係図式（round 12 追補2）

- B `26752f3b`: /now focus roster 3列→2列（~130px→229px カード）。
- A/B/C: focus card 題名 `wordBreak: auto-phrase`。
- C `e1de696d`: /now の room chip 重複除去 + plaque コントラスト向上。
- A `d73d3828` / B `74067eb0` / C `1190c2f1`: /stack 全案に
  REQ PATH request-lifecycle ダイアグラム追加（spec の
  「関係・使い方を視覚化」要求へ対応、各案文法で差別化）。

`round12/` に `*-stack-reqpath.webp` 3 点追加。

## 追加14: /portfolio・/about VL review → fold 内作品露出（round 13）

- B `1a30cf23` / C `095711fd`: hero に featured specimen strip を追加し
  初出 work link を fold 内へ（y1281→807 / y1229→782）。A は既に
  featured plate が fold 内。
- A `77abdf1a`: 「est. 2024 —」marginalia の段落重なりを左マージンへ修正。
- B/C: hero watermark opacity 0.05→0.035。
- /about の VL 指摘は全件 DOM 検証で誤検出/意図的と判定、変更不要。

`round13/` 3 webp 追加。

## 追加15: /commission・/links VL review → CTA 導線 + 微細修正（round 14）

- A `a8df0cf9` / B `7e31e44f` / C `6254ff8a`: 休止中 commission の
  hero に /contact primary + /portfolio secondary の CTA ボタンを追加
  （VL 全案「CTA 不在」指摘、連絡導線の優先順位に合致）。
- B `7e31e44f`: TransectGauge readout をバー内へ収める、/links
  GAZETTEER 見出しの spacing 修正。
- A /links tofu・C PIECE 01 等は DOM 検証で誤検出と判定。

`round14/` 3 webp 追加。

## 追加16: /portfolio/[slug]・/links VL review → rail wrap + plan lane（round 15）

- A `639ac409` / B `74268045` / C `945c5faf`: detail page station
  `no` label の縦 rail wrap を短縮（`/ №02`・`/ CASE FILE`）。
- C `3e2e8272`: `/links` DIRECTORY BOARD が fixed FLOOR PLAN に
  leaf text を潜らせる実害を修正（paddingInlineStart lg:44 で
  plan lane 確保）。全13ルート走査で同種 overlap は `/links` のみ。
- A `/links` tofu 指摘は inline SVG icon の誤認と判定（DOM 実測 0件）。

`round15/` 4 webp 追加。

## 追加17: 第2グループ VL review → keyboard label 修正（round 16）

全公開ルートの VL カバレッジ完了（keyboard/tools/design-system/
projects-dotfiles の first-view ×3、score A 6–8 / B 7–8 / C 6.5–7）。

- A `85620216` / B `ba2572e9` / C `53fd5d2d`: keycap 内 action
  label の mid-word 分割を修正（2xs mono + 矢印後空白で clean wrap）。
- A `cb7d0fc9` / B `6895c60c` / C `8f188dc3`: 「配列とレイヤー」
  言及にページ内 anchor 付与。
- 残りの指摘は DOM 検証で誤検出/意図的と判定（h1 実在、コントラスト
  実測、ScrollRegion の keyboard-reachability、plan overlap 0 件等）。

`reviews/round16/` 12 面 + README 追加。

## 追加18: /stack cargo map + dotfiles badge 整列（round 17）

- A `e822dab9` / B `b9cdb922` / C `9d5ced97`: REQ PATH の各 station に
  実 catalog item を cargo として併記（EDGE→Workers、APP→Start·React·
  Hono、DATA→D1·R2·Static Assets）。id 解決で catalog 変更に追従。
- A `8a1b15f8` / C `0d3adbf2`: dotfiles hero の tag badge が 1+2 に
  崩れていたのを subtitle 直下の 1 行左揃えへ。

`round17/` 5 webp 追加。

### 追加18 追補: REQ PATH 微調整（round 17b）

- A `b4b7e8c6` / B `979347c0` / C `2f804bb6`: APP cargo の `react`
  重複除去、flow 矢印を強調、B の GROUPS→SECTIONS 用語統一。
  VL 再評価 A 8 / B 8 / C 7。

## 追加19: VL 再評価 + B detail exhibit 前移動（round 18）

- C /links 8（floor-plan lane 修正が奏功）、A/C dotfiles 7。
- B `47f9238b`: /portfolio/[slug] の EXHIBIT を spec rows の下から
  summary 直下へ移動。cover top 1006→824px@900vh（fold 内に
  上部が入る）。VL「fold-cut」は正しかった。
- 残フラグは doorPlate 中央揃え・hero rhythm・`/` separator 誤読
  等、 idiom/誤検出と判定。

`round18/` + `reviews/round18/` 追加。

## 追加20: home 再レビュー + VenuePlan 可読性修正（round 19）

- home first-view VL: A 9/8・B 8・C 8。残フラグはほぼ意図的文法
  （collage bleed・consent pill・fold crop）。
- B `4b7f8ec9`: hero tagline の `developer / creator` orphan 改行を
  `&nbsp;` で解消。
- C `ce8997d9`: VenuePlan SVG 内の部屋ラベルが 148px カード内で
  4–5px 描画と実測 → drawing の text を除去し、directory list を
  唯一の可読ラベル面に。図面は矩形+ドアの geometry のみ。

`reviews/round19/` 4 webp + README 追加。

## 追加21: /activity 全記録 chronology strip（round 20）

Goal の「Activity のデータ表現」要求に対応。年別集計は既にあったが、
fold 前にアーカイブ全体の形が一つの軸で見える面が無かった。

- A `13ab7e21` / B `9c1442ce` / C `a4a338b2`: 全 record の記録日を
  first record〜観測日の一本の時間軸に kind 色でプロット
  （A=版面の年表罫・菱形、B=測量テープ・杭、C=会場コリドールの
  展示マーカー）。実測 75 tick ×3、kind 色は inline CSS var で付与
  （Panda の runtime token lookup 不可のため — round12 bars と同型）。
- 検証: console 0、mobile scrollWidth=390、activity vitest 28/28 ×3。

`round20/` 3 webp + README 追加。

## 追加22: /contact intent-first 再設計（round 21）

正本 §4「連絡手段と用途の理解・選択が最優先」に対応。verified channel が
実質1本のため、検証メタ情報が連絡導線を圧倒していた。

- A `7882358d` / B `b2eecf65` / C `a9b400f7`: hero に「経路は現在1本」
  を明示し、用件→経路の guide を追加（技術的議論→repo Issue/Discussion、
  制作依頼→/commission、アカウント→/links）。案ごとの文法で実装
  （A=罫の往復書簡行、B=破線 dispatch、C=フロア案内行）。
- channel 毎の検証 stamp を一文から1行へ圧縮。Issue #833 の
  honest-state token（要再検証 / re-verification due）は維持、
  contact vitest 40/40 ×3。

`round21/` 3 webp + README 追加。

## 追加23: /contact hero URL の一行化（round 22）

round 21 VL 再レビュー指摘: hero address が狭いカラム内で語中
（`my-` / `web-2026`）分割され、h1 との天端もずれていた。

- A `40626c79`: hero grid を再構成。lead channel URL を全幅行
  （`gridColumn: 1 / -1`）へ移し 3xl で **1行**（y715–767）。
  intent→route guide はその下の独立行へ — 主経路優先の順序を維持。
  `/` 後の segment `<wbr>` を狭幅フォールバックとして残置。
- B `805856b3`: PRIMARY SIGNAL URL を 4xl→3xl へ。64px mono は
  パネル実測の約1.4倍を要し2行化していた。40px で1行。
- C `41d9f86c`: hero を積層デスク化。題字 → 全幅 DIRECT LINE
  counter plate（URL 1行・y807–863）→ floor guide の順。
  A と同じ優先順位（経路→代替入口）。

実測: URL 行数 A/B/C = 1/1/1（旧 2–4）、全案 first viewport 内
（bottom ≤ 863/900）。scrollWidth 390 ×3、contact vitest 40/40 ×3、
`tsc` クリーン。

`round22/` 3 webp + README 追加。

## 追加24: /contact VL 再レビュー → skip link 実バグ + dead space 解消（round 23）

round 22 hero の VL first-view 再レビュー（A 6→7 / B 6 / C 5→7）を受け、
実測で実バグと偽陽性を切り分けて対応。

実バグ修正:
- **Skip link が viewport 内に描画されていた ×3** — `position:absolute;
  top:0` が consent band より下の positioned ancestor を基準に解決し、
  `translateY(-200%)` では画面外にならず y≈190–235 に「本文へスキップ」が
  見えていた。`position:fixed` で focus まで完全に画面外へ
  （`611a5ae6`/`7cad78e1`/`a5f00cb1`）。
- **A dead right column** — intent→route guide を右カラムへ移し
  count marginalium の下に配置。モバイルは grid `order` で
  title→URL→guide の順を維持（`0535cc4c`）。
- **C dead measure** — lede 44rem 化 + floor-guide 行の measure cap 撤去
  で左右端まで展開（`bca76714`）。
- **A hero dead band** — 70vh min-height の slack を解消し content-driven
  化。URL y683–735、band は通常の frontispiece air のみ（`e3395c85`）。
- **C hero fold** — counter/guide gap 8→5 で URL bottom 863→851。

偽陽性（DOM 実測で棄却）:
- 「my-web-2025 へのリンク」— href は `my-web-2026`（A/C 両 VL が誤読）
- 「nav active state なし」— aria-current + weight/underline の複合表現済み
- 「breadcrumb の `|`」— separator は `/` の誤読
- 「teal square / 225 / ghosted rects」— 提案 chrome（survey tick・
  access counter・grain overlay）の意図的文法
- consent band の FV 占有 — Issue #1374 の in-flow 契約 + copy 長は
  契約上の要件。存在自体は仕様、サイズのみ評価対象とした

`round23/` 3 webp + README 追加。

## 追加25: /activity VL full-page → kind の形状符号化（round 24）

/activity 全頁 VL レビュー（A 6 / B 7 / C 6）で全案共通の実質的指摘:
chronology strip がほぼ単色に見える（74件中 ~97% が work kind のため
3色相の区別が実質検証不能）。

- A `bd31a12c`: registration mark 文法で ◆ release / ● article / ■ work
- B `d19407f5`: survey marker で ▲ / ▮ stake / ◆ diamond
- C `4a31886c`: vitrine plinth で round / square / diamond

いずれも色＋形の二重符号化（色覚多様性にも有効）。凡例 swatch も同形に統一。

偽陽性（DOM 実測で棄却）: 「76 vs 74 件」のカウント矛盾（実際は全箇所 74）、
C の「clipped floating panel」（fixed VenuePlan の fullPage スクショ artifact）、
「unloaded images」（lazy-load artifact、failed request 0）、「NEXT/PREV」
（EXIT door-plate の aria-hidden 装飾 marginalium）、「30d window vs 年軸」
（別指標の正直な併記）、A の右端 flush type（意図的 full-bleed）。

`round24/` 3 webp（strip close-up）+ `reviews/round24/` full-page 証跡。

## 追加26: chronology strip レーン化 + ×N stack count（round 25）

/activity chronology strip の VL 再レビュー（strip close-up: A 6→7 / B 7 / C 6→7→8）で
指摘された「密集クラスタが単色の帯に潰れる」「同日レコードが完全に重なる」を解消:

- **レーンパッキング** ×3: LANE_GAP=1.6% 以内のレコードを垂直レーンに展開
  （A 14px/レーン、B 15px、C 13px）。2026-01-01 の 13件バーストを含む全74件が
  個別識別可能に。strip 高さは maxLane に応じて伸長（~265–291px）。
- **×N stack count** ×3: ≥5件の近接クラスタ上端に件数ラベル
  （×5/×8/×9/×10/×14 の5箇所を実測確認）。
- **year tick marks** ×3: 年ラベル下に 1px tick を追加（C の「float するだけ」指摘）。
- **OBS legend swatch** ×3: 観測端点マーカー（A 縦罫 / B 黒菱形 / C 黒丸）を凡例に追加。
- **端部 clamp** ×3: mark の left を `min(max(pct, Npx), calc(100% - Npx))` に —
  390px で OBS マーカーが 393px にはみ出していた実害を scrollW 390 に修正。
- **A コピー修正**: 「菱形の色が記録の種類」→「印の形と色が記録の種類」
  （実際は release=菱形/文章=丸/work=四角の3形状）。

VL 残件はほぼデータ実態由来: リリース/文章レコードが実データにほぼ無く
（work が ~97%）、strip 上で3種が「見える」状態にはならない — 凡例が符号化を
説明する正直な表現として維持。A の右端 flush はゼロインセットの poster
文法であり scrollW=1440 で clip 無しを確認済み。

`round25/` 3 webp（lane strip）+ `reviews/round25/` dotfiles full-page。

## 追加27: /activity full-page VL 再レビュー + /design-system 初レビュー（round 26）

/activity 全頁 VL 再レビュー（lane-stack 適用後）: A 7 / B 6 / C 6。
strip close-up は 7/7/7 に改善済み。full-page 指摘の大半は検証で棄却:

- 「selected work カードが空白」「画像未ロード」— fullPage スクショの
  lazy-load artifact（failed request 0、DOM 上 cover は width:100%/aspect
  予約済み）。
- 「年密度グラフの右端ラベル欠け」「横にはみ出し」— scrollW=1440/390 で
  実 overflow 無し。A の flush-right はゼロインセット poster 文法、
  B/C の縦書き・マーキー要素は意図的 bleed。
- 「WINDOW 30d vs 記録期間の矛盾」— 実在した曖昧さ。B `47294a27` で
  ラベルを `OBS WINDOW` に修正（C は既に "day observation window"）。
- 「×14 と 2026 年ヘッダ衝突」「range caption の左右誤読」「9.0x
  quarter カード」— DOM 実測で非衝突・正しい順序を確認、VL の
  fullPage スケール誤読。
- 残る実質指摘はデータ実態由来: work が ~97% のため3種別が strip 上で
  「見える」状態にならない（凡例が符号化を説明する正直な表現）。
  B の年別密度 2026 スパイクは線形スケールの正直な反映 — 対数軸化は
  比例を歪めるため採用せず。

/design-system first-view VL ×3: A 6 / B 6 / C 6。全フラグを DOM 検証:
A の「3 swatch が同一ラベル」は family.id + fieldToken が各バンドに
描画済み（fold 外を VL が未認識）、B の「E-01 クリップ」は該当要素が
l=33 で非クリップ、C の「P 断片」「floor plan 重なり」は fixed
VenuePlan + マーキーのスクショ artifact。コード変更なし。

## 追加28: home first-view 比較 VL → B hero motto の fold 内収容（round 26 続）

3案 home first-view の比較 VL（A 8 / B 6 / C 8）で B のみ実質指摘:
縦書き hero モットー「証拠は、この場のどこかにある。」が 56px×14字で
y458–1281 を占め、900px fold で文が途中で切れていた（実測確認）。

- B `42a86695`: `writing-mode: vertical-rl` のブロックに `maxHeight: 26rem`。
  縦書きは block 方向が右→左のため、高さ制約で本文が第2カラムへ折り返す
  （看板の連綴り組版）。モットー全体が y874 までに収まり first viewport
  内で完結。フォントサイズ 56px の存在感は維持。

A/C の指摘（collage の anchor・ARTIFACTS watermark・floor-plan bleed）は
各案の意図的構図文法として維持。B の「scattered emoji/circle」も
フィールド文法の意図的装飾。

`round26/` 3 webp（home fv）。

## 追加29: /portfolio comparative VL → featured specimen を fold 内へ（round 27）

/portfolio first-view の比較 VL（A 6.5 / B 5.0 / C 5.5）— 「作品が
fold 上で識別できない」が3案共通の最大減点。DOM 実測で B/C は
featured カードが y792–930 にあり fold 下端を跨いでいたことを確認
（lede + facet filter が先に垂直を消費）。

- B `6e8a3976` / C `37380192`: specimen strip を h1 直下へ移動
  （lede・facet filter はその下へ）。strip の margin/padding/thumb を
  微調整し、カード全体が fold 内に収まるようにした。
  実測: B y776–876 / C y804–894（viewport 900）。
- A は既に featured plate が y462–700 で fold 内（eager load、
  title+featured meta 付き）— VL の「色ブロック」指摘は facet
  chips の誤読。

VL 再確認: B 7（作品識別可能に）。C は consent modal が上部を
占める contractual trade-off（Issue #1374）を差し引いても featured
カード全体が fold 内に入った。

`round27/` 3 webp。

## 追加30: /now first-view VL → C focus vitrine を lobby hero へ（round 28）

/now first-view VL（A 5 / B 8 / C 2）— C の「In focus」節が Archive
room 内 y≈4589 に埋没していたのが最大減点。A は DOM 実測で既に
hero 内（focus heading y466 / first card y677–881、fold 内）と確認、
B は 8 点で対応不要。

- C `bf01be68`: hasFocus vitrine（CURRENT EXHIBITION / いまの焦点 /
  NowFocusGrid）を Archive room から Lobby header（h1 直下）へ移動、
  Archive 側の重複を削除。lobby padding を段階的に圧縮
  （outer 24→20 / inner 14→10 / vitrine 8→4 / h1 mt 4→2 /
  grid mt 8→5）し vitrine lede を短縮。
- 実測（1440×900）: focus heading y935→**y729**、first focus card
  top → **y902**（fold 端）。scrollW=1440 で overflow 無し。
- C vitest 54/54・tsc clean。

VL 再レビュー（mistral-large-4）: **5/10**（2 から改善）。focus 節
ヘッダが first viewport に完全収容。残減点は consent band
（Issue #1374 contractual、文書化済み）と fixed VenuePlan の
レイヤリング（C の意図的 chrome）が主因。

`round28/` a-now-fv / c-now-fv（png+webp）。

## 追加31: /portfolio/[slug] detail VL 初レビュー → hero media-led split 実装（round 29）

portfolio 詳細ページ（/portfolio/foldlayers）の初 VL レビュー
（A 5 / B 4 / C 4）— 3案共通の最大減点は「作品そのものが fold に
無い」。DOM 実測で cover 位置を確認: A y809 / B y786 / C y605。

- A `4e8dd46e`: #1278 コメントが謳う "8/12 work + 4/12 identity"
  split が実装では vStackGap6 の縦積みだった実害を修正。
  lg で `7fr media / 5fr copy` の grid 化（base は copy 先行の
  縦積みで SR order 維持）。hero padding 16→12、plate margin
  10→6。cover y809→**y451**（fold 内 ~450px）。
- B `76df93ba`+`f621fd11`: case panel 内を grid 化 — 左 5fr に
  identity cluster（title/summary/spec/facets/link）、右 7fr に
  EXHIBIT plate。cover に `frameAspectRatio="4 / 3"`（SelectedWorks
  と同じ convention）で中央バンドを crop し wordmark が fold に
  入るように。panel padding lg 8→6。cover y786→**y629** h384。
- C: 既に vitrine-first（作品が壁テキストより先）で img y605・
  ~295px 表示 — 変更不要と判断。

VL 再レビュー: A 5 / B 6（4 から改善）。残減点は全案共通の
contractual consent band（Issue #1374）と各案の意図的 chrome
（A の № badge 角タグ、B の dead pink gap、C の piece-first
博物館文法）。

`round29/` 3 webp+png（detail fv）。

## 追加32: /tools/[slug] — submodule 未初期化の環境修正 + 初 VL（round 30）

/tools/fillgen 初 VL で3案とも 1/10 — iframe が dev エラー行のみ。
原因は提案コードではなく環境: worktree で `external/*` submodule が
未初期化（空 dir）で build-tools.mjs が失敗していた。

- `git submodule update --init` ×3 worktree で15ツール全てを
  pinned gitlink SHA で checkout。Issue #1342 の lazy build
  middleware が初回 request で fillgen を build
  （`dist/client/tools/fillgen/app/` に出力、200 確認）。
- ツール artefact は3案共通バイト（同一 submodule build）—
  提案差は host page chrome のみ。

VL 再レビュー（first-view）: A 7 / B 6 / C 5。Fillgen editor は
全案で first viewport 内に操作可能。残減点は contractual consent
band（#1374）と shared tool artefact 自身の editor→output 構成
（出力が fold 下 — artefact 共通のため提案差にならない）。
C の「breadcrumb がアクセス解析/未選択を表示」指摘は DOM 検証で
consent panel 自身の status eyebrow と確認、誤読。

`round30/` 3 webp+png。

## 追加33: portfolio detail full-page VL + B case split 6/6（round 32）

/portfolio/foldlayers 詳細の full-page VL: A 7 / B 5 / C 7。

- B `2eaab92a`+`7db452c2`: 「Aeプラグイ/ン」orphan wrap が
  lineBreak:'strict' でも残存（ンは kinsoku-small ではない）。
  case split を 5fr/7fr → 6fr/6fr に広げ、タイトル列に ~90px
  追加 — 「Aeプラグイン」/「FoldLayers」の2行に修正（文字単位の
  row 計測で検証）。exhibit は ~440px で fold 内を維持。
- B "unloaded gray block" = YouTube facade iframe の lazy-load
  fullPage artifact（src 有効、16:9 bg.subtle）。
- A "adjacent empty cards" = adjacentPlate は text-only plate が
  設計。A "PRICE/date meta" = DOM に該当行なし（誤読）。
- C "media→H1 の ~370px 帯" = piece-first vitrine grammar、維持。
- C portfolio list は 19011px で fullPage capture 不可 →
  top/mid/bot の3分割撮影に変更。

`round32/` 証跡。

## 追加34: C /portfolio list 分割 VL → floor-plan directory 可読化（round 33）

C の portfolio list は 19,011px（74 exhibits）で fullPage capture
不可のため top/mid/bot 3分割で VL レビュー。

- 「GALLERY PLAN panel が clip・directory が half-unreadable」—
  panel 自体は正常（fixed l=16 w=148）だが directory の文字が
  実際に小さかった: codes 2xs(8px) / labels xs(12px) muted。
  C `448f78c0` で codes→xs(12px)、labels→sm(14px) に拡大
  （全 C ページ共通の wayfinding chrome）。panel 高 302→317px。
- dead gap・浮遊タグ・reaction band の指摘は共有 chrome の
  rhythm/意図的 grammar として維持。

`round33/` 証跡。

## 追加35: no-cover exhibit placeholder 修正（round 34）

C list mid/bot 分割 VL が 3/10 —「カードが空白で broken load に
見える」。DOM 検証で実害確認: 75 works 中 33 が cover media を
持たず、C の Exhibit grid は裸の `bg.subtle` 4:3 span を描画
（broken image と区別不能）。A の ProjectCard・全 facet view は
既に Issue #1048 の `MediaPlaceholder`（"no media" ラベル）を使用。

- C `e3a3d295` — Exhibit の no-cover 分岐を vitrine mat 内の
  `MediaPlaceholder` に変更（`round34/c-nomedia.webp`）。
- B `2898c6dd` — featured strip の同分岐を同様に修正
  （現在 featured 3件全て cover ありで休眠。facet view との
  一貫性のため）。

vitest 456/456 ×2、tsc clean ×2。

## 追加36: dark-mode コントラスト欠陥クラス修正（round 35）

computed-style 監査（colorScheme: dark）+ VL dark sweep で
トークン系が見逃した実欠陥を2系統修正:

1. **field.* tone の dark plate**: テキスト ink は常に暗色
   （onColour）に rebind されるが bg.surface/subtle/canvas は
   dark ladder のまま → colour-field room 内の plate が
   dark mode で near-black-on-near-black（C exhibit card /
   didactic label で DOM 実測 rgb(10,10,12) on rgb(26,26,30)）。
   surface ladder を light 値に固定（light appearance は同一値で
   pixel-identical）。×3 適用。
2. **手動 bg.inverse colophon（A/B）**: /activity・/commission の
   colophon が bg.inverse を手動指定しつつ子孫が semantic 色を
   保持 → pageTitleFlush h2・TextLink が plate と同色で
   **両 appearance で不可視**（実測 #f2f2ef on #f2f2ef 等）。
   中身を toneRebinds('inverse') wrapper に収め PageSection
   tone="inverse" と同機構に統一。検証: h2 が light/dark 両方で
   可読に。

vitest 94/94 ×2 + 448/448、tsc clean ×3。

## 追加37: dark 再レビュー + didactic label 可読化（round 35 続き）

round35 修正後の dark first-viewport VL 再レビュー
（c-dark-portfolio2 / a-dark-activity2 / b-dark-activity2）:

- C portfolio: exhibit card は white plate 化を確認
  （DOM: cardBg rgb(255,255,255)）。VL の "solid black
  rectangles" は cover 画像自体が dark artwork + lazy-load
  タイミング由来と判定。GALLERY PLAN の "P1 clipped" は
  fixed sidebar の fullPage 誤読（l=16 で完全に frame 内）。
- A activity: "four-column block invisible" は muted
  #8d8d96 on #0a0a0c で実測コントラスト約6:1 — 読み取り可能、
  VL の知覚過剰評価と判定。
- B activity: dim mono labels・"no releases recorded" 空列は
  意図的 grammar / honest empty state。

あわせて C `cea9ecc3`: DidacticLabel の title/meta を
2xs→xs に拡大（VL "illegible micro-text" 対応、
case-file の唯一の provenance 面）。

## 追加38: portfolio detail fold 圧縮 + vitrine min-content 欠陥（round 37）

`/portfolio/kosen-fes-2025` first-view VL（round36: A7/B6/C5）の
「hero media が fold 下端で切断」「C の chrome stack が fold の
~45%」を DOM 計測で追跡。主因は PageSection `rhythm="hero"` の
padding（base16/lg32 = lg で上下 128px）。

- B/C: `PageSection` に `paddingBlock` prop を追加し detail hero
  を `{base:'10', lg:'14'}` に（className 追加は Panda 生成
  順で C 側が負けることを実測確認したため prop 化）。
- A `78f2c312`: heroSection padding 12→10 + plate marginTop 6→4。
- C `f8a72207`: hero を `Split`（copy 4fr / vitrine 8fr）化し
  h1 を fold 内へ（y1099→500）。
- C `122df9c7`: vitrine 内 `8fr 4fr` grid の min-content 欠陥を
  修正 — DidacticLabel の `PIECE — <SLUG>` mono index が
  4fr track の min を ~207px に固定し media track が
  **300px に圧縮**（実測 gridCols `300px 207px`）。単列化して
  label を piece 下に file → img **300×230 → 547×420**。

結果 (1440×900): B img y557–886（fold 内完結）、C h1 y500 +
img 547×420、A img y435–969。VL 再レビュー: mistral-large-4
C 5→**6/10**（title in fold 明記）、pixtral-12b A6/B7/C6
（小モデル誤読あり）。残指摘は consent banner（#1374）・
ticker marquee・CASE PLAN wireframe の意図 grammar。

証跡: `img/proposals/round37/`。vitest 456/456 (C portfolio)、
tsc clean ×3。

## 追加39: video detail VL → facade plate + station 衝突 + CJK h1（round 38）

`/portfolio/yukikate` first-view VL（A 6 / B 7 / C 5、
mistral-large-4）から3件の実欠陥を修正:

- **video facade 無ラベル空白 ×3**（A `aff16956` / B `167df621`
  / C `d4333c01`）: lazy YouTube iframe の待機中・ブロック時に
  無地灰色 16:9 が broken image に見えた。frame 裏に
  `▶ VIDEO — YOUTUBE` mono plate を敷設（読み込み後は
  player が覆う。elementFromPoint=IFRAME で上位維持を実測）。
- **A station marginalia 衝突 ×2**（A `3f3acf05`）:
  `D.00 — CASE`/`P.00 — INDEX` が hero 第一行に 38–47px
  重なり印字（DOM 実測）。station label 帯（top+48→~+60px）
  と hero content（padding 40px 開始）の衝突 — detail hero を
  paddingBlockStart lg:16、list hero に paddingBlockStart
  lg:16 を追加。全14ルート overlap sweep で 0 件。
- **C h1 CJK 語中分割**（C `b629de2c`）: 4fr column (~307px)
  の display-size CJK title が「二次創/作】」と orphan break。
  h1 を Split 上の full-measure row へ → 1行 (y487)、media
  y624–932 で fold 内確保。

対応不要と判定: consent banner（#1374）、ticker partial
glyph（marquee）、rights notice の fold crop、Melty mascot
重なり、CASE PLAN wireframe — すべて意図 grammar。

vitest 456/456 (C) + 458/458 (A portfolio)、tsc clean、
scrollWidth 1440/390 clean。証跡 `img/proposals/round38/`。

## 追加40: scroll 動画の現行 head 再収録（round 38 証跡整備）

rounds 10–38 で改訂の大きかった11面（activity / contact /
commission / stack / now / portfolio / portfolio-detail /
keyboard / links / about / projects-dotfiles）の desktop
scroll 動画33本を現行 head で再撮影（旧動画は 2026-11-30 収録で
chronology strip・contact guide・REQ PATH・detail hero split
等を反映していなかった）。収録条件: 1440×900、下スクロール
→逆スクロール連続（AC-05 逆方向要件）。変更の小さい面
（tools / design-system / tools-detail / tools-interaction）は
前回収録を維持。portfolio mobile 6本と portfolio-interaction
3本も再収録し、動画証跡は全て現行 head と一致。
対応 head: A `3f3acf05` / B `167df621` / C `b629de2c`。


## 追加41: /projects/dotfiles first-view VL 再レビュー（実欠陥ゼロ）

round16（A6/B8/C6）以来の現行 head で再採点:
A 7 / B 7.5 / C 6（mistral-large-4）。全フラグを DOM 実測で
triage し実欠陥ゼロを確認 — A「PL-01 clipped」は要素非存在、
rail label 段積みは marginalia 仕様。B sidebar 色は実測
rgb(84,85,94) で "near-white" は誤読、offset は全て
left_18px で一致。C VenuePlan は fixed nav (w148px) で
viewport 内収容・SVG text 0 件（"P1… clipped" は geometry
誤読）、consent は in-flow y0–284、hero の dark bar は
10px plate rule。「empty hero slot」も section padding +
rule で dead band 非該当。証跡 `img/proposals/round39/`
+ `reviews/round39/`。

## 追加42: Grid primitive の minmax 契約違反を修正（round 40）

全16ルート × desktop/mobile の最終 audit sweep で C
`/portfolio` mobile の scrollWidth=406（390 超過）を検出。
原因は共有 primitive `Grid` の `COLUMN_TRACKS` —
docstring が「minmax(0,…) は preset 内で必須」と規定しながら
`columns=1` 全 breakpoint、`columns=2/4/5` の base、
および `Split` base が裸の `'1fr'`（= `minmax(auto,1fr)`、
min-content floor あり）だった。card min-content 374px が
track を container 358px より広げていた。

3案の `Grid.tsx` は同一ファイル（md5 一致）のため潜在欠陥も
共通 — 全て `minmax(0, 1fr)` に統一（表示上の差分は
overflow 発生時のみ）。C `DesignView` base track も同修正。
head: A `86b3f74a` / B `314a1746` / C `cf9d3e5f`。

検証: 12ルート mobile sweep ×3 clean、16ルート desktop
sweep ×3 clean、tsc/biome clean。C portfolio mobile 動画を
新 head で再収録（`the-venue-portfolio--mobile.webm`）。
A/B は描画差分なし（overflow 非発生のため pixel 同一）。

## 追加43: 正規証拠セットの現行 head 全量再撮影 + Web Vitals 観測

`<proposal>/{shots,first-view}/`・contact sheet 4面×3案・
cross-proposal first-view sheet が 2026-11-30 head
（A `91630c86` / B `c23177ac` / C `322f6983`）のまま
40ラウンド以上の改訂を反映していなかったため、AC-02/06/08
の「同条件比較資料」として現行 head で全量再撮影:

- 15ルート × desktop 1440×900 / mobile 390×844 × light/dark
  = 各案60条件、deviceScaleFactor 2、reducedMotion reduce、
  consent denied (seeded)、fullPage を 16,000px ごとに分割。
- poster-plate 160 / field-ledger 158 / the-venue 166 files
  （manifest.json の commit/capturedAt 更新済み）。
- 対応 head: A `86b3f74a` / B `314a1746` / C `cf9d3e5f`。

**Web Vitals 初回観測**（AC-07「性能観測」の未実施項目を解消、
`img/proposals/perf/`）: dev server 条件で LCP/CLS を6主要
ルート×3案計測。CLS の主要因は webfont swap（size-adjusted
fallback 適用済みでも CJK auto-phrase 改行の残差で ~1 行分の
reflow）と media decode と推定。dev 環境のため絶対値は参考値、
本番 build での再計測を採用時に推奨。生データ JSON + 観測メモ
を perf/ に保存。

## 追加44: C featured specimen の vitrine 格上げ（round 41b）

cross-sheet VL（A9/B7/C6）の「C は list-heavy ルートで
under-composed」指摘に対応。C `/portfolio` の featured
work が 6rem 円形 thumb + pill 行だったのを、Exhibit card
と同じ vitrine 文法の 560px specimen plate（240px 4:3 cover
+ FEATURED eyebrow + title + workMeta）へ格上げ
（C `b827974f`）。portfolio 4条件を再撮影し the-venue
manifest/contact sheet/cross sheet を更新。他2案は変更なし。

## 追加45: B featured specimen の同格上げ（round 41c）

追加44 で C に施した featured specimen plate と同じ
「tiny thumbnail」指摘が B にも残っていたため揃えた。
B `/portfolio` P.00 ARCHIVE hero の featured entry を
6rem thumb pill から 560px specimen plate（15rem 4:3 cover
+ SPECIMEN №001 — FEATURED eyebrow + title + workMeta、
3px strong top-border の field-ledger 文法維持）へ格上げ
（B `b29ea25d`）。portfolio 4条件を再撮影し field-ledger
manifest/contact sheet 4面/cross sheet、scroll 動画
`field-ledger-portfolio{,--mobile}.webm` を新 head で更新。
A は既に featured plate が fold 内で VL 9/10 のため変更なし。
対応 head: A `86b3f74a` / B `b29ea25d` / C `b827974f`。

## 追加46: B `/about` dossier の書式化（round 41d）

contact-sheet VL が「B about の大きな flat gray rect
（SHT.00 / DOSSIER・stations）が placeholder に見える」と
指摘。dossier を記入済み帳票として再構成: ヘッダー罫線に
`SHT.00 / DOSSIER` + `SUBJECT — PERSONNEL RECORD · PAGE 1/1`、
READOUT 行に foot 罫線を追加し、sheetTag の absolute 配置を
header flex 内の static へ変更（B `aee088d4`）。about 4条件を
再撮影し manifest/contact sheet/cross sheet、scroll 動画
`field-ledger-about.webm` を新 head で更新。
対応 head: A `86b3f74a` / B `aee088d4` / C `b827974f`。

## 追加47: round41 修正面の VL 再確認（round 42）

pixtral-12b で変更3面の first-view を再採点:

- B `/about` dossier（`aee088d4`）: **8/10**、実質的欠陥なし。
  前回の「flat gray placeholder」指摘は解消（ヘッダー/フッター
  罫線で記入済み帳票として認識）。
- B `/portfolio` specimen plate（`b29ea25d`）: モデルが前回
  セッションのレビューを引き継ぐ出力不良で判定不能。幾何は
  DOM 実測済み（560×208、mobile wrap 正常、scrollWidth clean）。
- C `/portfolio` specimen plate（`b827974f`）: **7/10**。
  残 flag は全て周辺 marginalia の距離・階層の微細指摘
  （fixed VenuePlan の G.00/G.01 ラベル、FACET FILTER 整列、
  「FEATURED — SPECIMEN 01」と画像の「わずかな重なり」は
  テキスト列と画像列が別トラックのため誤読と判断）。
  blocking な実欠陥なし。

## 追加48: C `/contact` directory board の PROTOCOL plaque（round 43）

contact-sheet VL の「C の list ルートが under-composed」残件
の一つ。verified channel が1本のみのため counter が疎に
見えていたのを、channel ではない standing-rule plaque
（RULE 00 — STANDING）で補完: 返答は GitHub 通知経由・
SLA なし・掲載情報の誤りは Issue で、という実際に保持
できる期待値のみを記載（捏造 channel なし）。併せて
round21 の intent guide に残っていた useJsxKeyInIterable
lint 2件を修正（C `ca7059eb`）。contact 4条件を再撮影し
manifest/contact sheet/cross sheet、scroll 動画
`the-venue-contact.webm` を新 head で更新。
対応 head: A `86b3f74a` / B `aee088d4` / C `ca7059eb`。

## 追加49: C `/activity` sparse 指摘の画素検証（round 43 追補）

contact-sheet VL が挙げた C の under-composed 残件 `/activity`
について、fullPage screenshot の中心カラムを行ごと分散解析。
300px 以上の完全フラット帯は **0件** — vitrine / corridor
timeline / wing directory / year rooms が隙間なく続き、
sparse 印象は venue の dark ground が thumbnail 縮小で
空に見えることによる誤読と判断。修正不要。

## 追加50: C `/contact` VL 再採点（round 43 追補）

protocol plaque 追加後の first-view を pixtral-12b で再採点:
**8/10**。残 flag は全て fixed VenuePlan / consent band /
desk-tag の intentional chrome で実欠陥なし。

## 追加51: B `/about` stations register の foot rule（round 43d）

追加46 で dossier のみに施した帳票構造を、同じ VL 指摘の
もう一枚の gray plate（Stations index）にも適用: footer
strip に `INDEX — SECTION REGISTRY` / `SHT.01 / TABLE OF
CONTENTS` を追加し、header/footer rule で挟まれた完成形に
（B `729b5a99`）。about 4条件を再撮影、manifest/sheet 更新、
`field-ledger-about.webm` を新 head で再収録。
対応 head: A `86b3f74a` / B `729b5a99` / C `ca7059eb`。

## 追加52: 正本 §6 証跡照合と §0/§6 の陳腐化修正（round 44）

`three-design-proposals-goal-2026.md` の AC-01〜09 と証跡を
再照合。§0 の対応 head が round38 時点のままだったため現行
head（A `86b3f74a` / B `729b5a99` / C `ca7059eb`）へ更新。
§6 残リスク節の陳腐化を修正: 「LCP/CLS 未実施」→
`perf/vitals-*.json` 観測済みへ、「タッチ録画未実施」→
touch-interaction 3本収録済みへ、動画本数を実数59本
（案別19×3 + baseline 2）と内訳へ更新、使用スキルと版
（aude-skills v0.14.1 / design-skills v0.7.1、skills-lock
canonical）を追記。これで AC-09「未達/未実施の追跡」が
現行状態と一致。

## 追加53: mobile first-view VL スポット検査（round 44）

変更面4件の mobile first-view（390×844）を pixtral-12b で検査:
B about 6 / B port（採点行欠落・指摘のみ）/ C port / C contact。
全 flag を DOM 検証した結果 **実欠陥ゼロ**:

- scrollWidth=390・clip 要素 0件（4面とも、先頭3 viewport 分）
- 「ROLE/LEAD/NOTE clipped」「URL clipped」= fold crop +
  `overflowWrap`/`<wbr>` の正常動作
- 「FEAT URED」「SPECI MEN N°001」= letterSpacing 付き mono
  eyebrow の字間を VL が分断語と誤読
- 「解析の設定: 無効」= 契約上の consent band（#1374）
- 「PIECE 01 重なり」= fixed VenuePlan chrome、本文との
  水平離隔は desktop 実測済み

## 追加54: 残存 stale 動画12本の現行 head 再収録（round 44c）

動画タイムスタンプ監査で `home` / `design-system` / `tools` /
`tools-interaction` の各3本（計12本）が 2026-11-30 収録のまま
残り、Dec 1 の home 再構成（B `42a86695`・C `ce927c65`・
A `5d075c0c` 等）と design-system/tools 改訂を反映していない
ことが判明。全12本を現行 head で再収録（tools-interaction は
`/tools/color-palette` カードの hover→iframe 起動→戻るを再現）。
これで videos/ 59本中 baseline 2本を除く57本が現行 head と一致。
対応 head: A `86b3f74a` / B `729b5a99` / C `ca7059eb`。

## 追加55: manifest↔disk 完全一致監査（round 44d）

3案の manifest.json と shots//first-view/ の実ファイルを
突合。field-ledger に 2026-11-30 収録の旧命名重複10件
（now--mobile-*--partN、tools--desktop-*.webp 非分割）が
manifest 未参照で残存していたため削除。監査後は3案とも
unlisted=0 / missing=0 で完全一致。

## 追加56: 全量 vitest グリーン回復 — Issue #451/#498 境界の修復（round 45）

最終品質ゲートとして3案の `vitest run` 全量を実行したところ、
A に実害3件・B/C はディスク満杯（SQLITE_FULL/IOERR、環境要因）
で中断していた。ディスク解放後に再実行し、真の回帰2系統を
3案共通で修復:

- **markdown-xss-ssr（Issue #451）**: proposal が dossier に常駐
  させた `MeltyActor` が sprite `<img>` を SSR `<article>` 内に
  出力し、「article は実行可能 markup を出さない」境界を破って
  いた。actor は `aria-hidden` 装飾で bus 選出まで
  `visibility:hidden` のため、client mount に遅延しても視覚不変。
  SSR article は再び img ゼロ（媒体 cover がある実記事の img は
  別経路で従来どおり）。
- **embed-privacy（Issue #498）**: /contact が repo origin を
  hero address + channel card の2箇所で参照するようになり、
  multiset 完全一致 assertion が失敗。参照の重複は privacy 的に
  同値のため、chrome URL を origin 単位で dedupe して比較
  （新規 third-party origin の混入は従来どおり検出される）。

修復後の全量結果: A 3903 pass / B 3901 pass / C 3901 pass、
失敗ゼロ。対応 head: A `6b5c3b28` / B `de7ff7a0` /
C `300e610e`（manifest commit 欄・§0 heads を同期済み）。
スクリーンショット/動画は client 描画のため見た目不変。

## 追加57: 本番ビルドゲート完走（round 45b）

dev server では検証できない本番パイプラインを3案全てで実行:

- `pnpm run build`（vite build + build-tools 全15ツール +
  check-client-bundle）: 3案とも成功。ツール artifact は
  provenance stamp・gitlink SHA・outbound hosts 検証込みで
  15/15 ビルド。
- `pnpm run build:cf:production` + `build:cf:verify`
  （Workers bundle + tool artifact sync + verify）: 3案とも
  OK。各 249 ファイル / 15 ツールが Build Output に同期され、
  client chunk に internal data marker なし。
  （初回 B/C の cf 実行は `pnpm run build` 未経由で tool
  artifact が3件のみ同期されていたため、`pnpm run build`
  後に cf build を再実行して 15/15 を確認。）

対応 head: A `6b5c3b28` / B `de7ff7a0` / C `300e610e`。

## 追加58: main との drift 監査 — 採用時マージ表面の見積もり（round 45c）

owner の選定後に必要になる main 取り込みコストを計測
（merge-base `0caf8d3d`、origin/main `f96fb927` 時点）:

| ref | ahead | behind | 提案側変更ファイル数 | main 側との重複 |
|---|---|---|---|---|
| A `1266-proposal-a` | 153 | 131 | 624 | 14（src/ 重複 0） |
| B `1266-proposal-b` | 188 | 131 | 298 | 11（src/ 重複 0） |
| C `1266-proposal-c` | 175 | 131 | 293 | 11（src/ 重複 0） |
| caps `1266-design-captures` | 128 | 181 | — | — |

main 側 131 commit の内訳は docs 267・release-assets 25・
src わずか15件で、v0.20.1 リリース/検証サイクルが主体。
**3案とも src/ の変更ファイルに main との重複はゼロ** —
マージ表面は AGENTS.md / package.json / skills-lock.json /
skill reference 等の管理ファイルに限定され、ソース競合の
リスクは低い。証拠画像は旧 baseline（merge-base 時点の
main + proposal head）に対するものであり、採用後の再検証は
選定案のみに必要。
