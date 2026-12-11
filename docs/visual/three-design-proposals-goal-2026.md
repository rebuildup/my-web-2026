# #1266 — 3つのサイトデザイン候補を完成させるための Goal / 受入仕様

制定: 2026-11-30
対象: my-web-2026 / 就活向けポートフォリオ
位置付け: #1266 の次の成果物と停止条件を定義する正本。従来の wave 単位の進捗報告や特定の表現案の暫定採択より優先する。既存の機能・セキュリティ・公開・権限契約を黙示的に変更しない。

## 1. Goal と終了境界

本人のソフトウェア開発・映像制作・グラフィックデザインの能力が、説明を読む前から視覚と操作体験で伝わる、独自性のある Web サイトのデザイン候補を **ちょうど3案**、選択できる完成度まで制作し、同一条件の比較資料と実際に操作可能な候補として提示する。

3案はサイト全体のアートディレクションとして成立させる。Home の hero だけの差分、色・フォント・装飾・レイアウトだけの差分、3つの実装技法の比較、紙面案や未完成の方向案は数に含めない。採用案の決定・本番統合・公開はこの Goal の終了後の別判断とする。通常の設計判断は自律的に行い、途中案の選択を owner に繰り返し委ねない。

現行 #1398 (head 1391 / base 1386), #1399 (head 1392 / base 1266v3), #1388, #1377/#1380, #1379 の成果と未達を継承する。1266v3 は比較・分岐の起点候補であって最新統合を意味しない。作業開始時に実際の refs / freeze / PR / 共通祖先と SHA を確認し、修正の有無をコミット・テスト・描画から照合する。候補の共通機能 baseline を固定し、三者で同じデータ・機能・素材条件を使用する。未承認 PR は候補専用ブランチ内での取り込み・検証に限定し、既存の共有ブランチへの merge 権限を拡張しない。

現行 AGENTS.md §10 と skills-lock.json に従う（aude-skills v0.14.1 / 2ac7951、design-skills v0.7.1 / 5ca210a、および記録済み旧版・fork）。完全 SHA と lock の provenance は着手時に解決・記録する。上流更新があれば互換性・依存・ローカル契約を調査して必要なら導入するが、全候補の版を揃え、無断一括上書きしない。aude-skills の goal / delivery / design-refinement と vendored design skills の実際の適用を記録する。

## 2. 同一の問題を異なる解で解く

各案について、対象訪問者、体験の主題、視覚的比喩、情報構造、ページ間の関係、主要な造形語彙、色彩・組版・グリッド、素材加工方針、キャラクターの役割、動きと入力の因果、モバイルへの再構成を説明できること。案名・表現コンセプトは制作側が探索して決める。Poster Plate / Field Ledger 等は研究成果として参照可能だが、採択済みの絶対条件ではない。

3案は第一画面だけでなく主要な閲覧シーン・閲覧経路で構造的に異なること。世界観・空間構成・展示の仕方・操作体験・時間的展開のうち、差が複数の軸に現れ、その差が利用目的に寄与すること。Light/Dark は各案の表示モードであり、別案の代わりにしない。比較表では長短・適用場面・実装/運用上の代償・採用した場合の発展性を説明する。単一の優れた案と2つの弱い案を作らない。

## 3. すべての案に共通する表現要件

- テキストをサイトの主たる画材にしない。必要な説明、検索可能な本文、技術的根拠、アクセシブルな名前は維持する。文字を削除しただけ、文字を巨大化しただけでは達成にならない。
- 実際の本人の制作物（映像フレーム、モーション、製品UI、プラグイン、ソースに裏付けられた技術図、デザイン素材等）を棚卸しし、使用可否と出自を記録する。単に cover をカードに配置するのでなく、必要に応じ抽出、切り抜き、合成、再撮影、映像編集、マスク、グラフィック制作を行う。主役・副次・装飾の関係と視線誘導が成立すること。重要素材は実データに由来し、第三者素材の権利や本人の担当範囲を捏造しない。権利未確認素材は公開可能と断定せず、確認済み素材で比較候補を成立させる。
- SiteMark / Melty は単なるロゴや各セクションの置物ではなく、その案の体験の中で役割を持つ。視線・行動・ポーズ・表情・素材や操作への反応を設計し、必要に応じて新規作画、合成、スプライト、SVG 等を制作する。常時主役にする必要はない。重複表示・操作妨害・ブランド不整合を防ぐ。
- アクセントカラー・装飾・図形・テクスチャ・タイポグラフィを内容・ブランド・構図に結び付ける。無意味な粒状背景、丸、罫線、番号、英語ラベル、カード化の反復や、全ページ一律の spine/ticker/reveal/ribbon の追加を達成扱いしない。必要な箇所で強い色面、前景/中景/背景、重なり、マスク、グリッドを横断する構図、境界を跨ぐ要素を活用する。
- グリッドは一貫性の骨格として利用する。現行の12/6列・4px基準等を出発点に、案の意図から必要な変更を根拠付きで正本化する。画一化や絶対座標の羅列を強制しない。余白・文字の折返し・素材のクロップ・階層・コントラストを実際の画面で調整する。
- ページ全体を一つの視覚作品として設計する。hero の品質を後続シーンへつなぎ、色面や素材の関係、構図の変化、視覚的リズム、休止と密度を設計する。すべてのセクションを同じ方式で動かさず、静的である理由も含めて設計する。
- スクロール・ホバー・フォーカス・タッチ・選択・遷移を、視覚表現の選択肢として扱う。少なくとも主要な閲覧経路で、スクロール進捗による連続的なレイヤー/構図変化、素材と操作の連動、ページ間の体験の連続性を実際に動作させる。単発 fade/slide や独立デモの追加だけで済ませない。途中停止・逆方向スクロール・再訪・高速操作・入力方式の違いでも成立させる。reduced motion では動きを抑えた完成構図と同等の情報・操作を提供する。過度な演出で閲覧や操作を妨げない。

参考: https://www.yell-movie2024.com/ 。外観・配色・筆致の複製ではなく、素材制作の意図、グラフィックと情報の一体性、場面転換、空間横断、キャラクターと視覚体験の関係を実際の閲覧/操作から抽出する。他の優れた実在サイト・グラフィック・モーションも比較し、参照した具体的な要素と本サイトでの変換を記録する。

## 4. ルートとページ別の体験

全公開ルートを route manifest / publication surface から棚卸しし、全候補で機能・導線を維持する。最低限次の公開 editorial 面をすべて実装し、全ページに案固有の上位設計が反映されていること。動的ルートは全データに同じテンプレートが成立することを確認し、代表的な媒体・境界条件を比較資料に含める。URL/データや機能の追加・廃止は必要に応じて既存契約の下で設計する（無断削除なし）。

| 面 | 実際に伝えること / 必要な体験 |
| --- | --- |
| Home / | 誰が何を作るかを視覚で伝える独自キービジュアル、代表作の編集展示、現在地・ツール等への明瞭な経路。ページ中盤以降も hero の世界観が続く。実際の成果を主役とする。 |
| Portfolio /portfolio | 作品を見る楽しさと目的の作品を見つける機能を両立。媒体や作品重要度に応じた表現、選定理由、分類・検索・全作品への到達、詳細への導線。全件リストは必要なら機能的な下層に置き、ページ全体を占領させない。 |
| Portfolio detail /portfolio/$slug | 映像・ソフトウェア・デザインなど媒体別に実物、本人の担当、課題・設計判断・成果・ソース/配布先が伝わる。複数比率、長いタイトル、画像欠落、長文、動画の各ケースに対応。 |
| About | 本人の人物像、専門性、経歴・関心・活動を視覚的なモチーフと明確な情報関係で伝える。 |
| Now | 現在の注力対象と活動状況を区別。実際のプロジェクトや稼働状況を視覚的に理解できる。過去/現在・宣言/実活動を混同しない。 |
| Stack | 技術の関係や使い方、用途、経験の根拠を視覚化。アイコンと名称の羅列を主役にしない。 |
| Activity | 実際の時系列・リリース・活動の変化が読み取れる。数字や図の意味が真のデータに対応する。 |
| Tools /tools | ツールの実物や操作イメージ、選択・起動導線が主役。 |
| Tools detail /tools/$slug | iframe 等の実機能を保持。ツール操作を演出で妨げず、ホスト側のブランド・導線・状態表示を適切に扱う。 |
| Keyboard | 配列・キー・利用方法・実際の操作を理解できる視覚表現。 |
| Dotfiles /projects/dotfiles | 実際の環境・設定・画面・利用経路を伝える。 |
| Contact | 連絡手段と用途の理解・選択が最優先。 |
| Links | リンク先の意味と関係が即座に把握でき、移動しやすい。 |
| Commission | 依頼可能な内容・実績・条件・相談導線を実際の制作物と結び付ける。 |
| Design System | その候補自身のグラフィック/組版/色/モーション/部品体系を実物で示す。公開範囲は #1321 と現行契約を尊重。 |
| その他公開面 | manifest に存在する面を漏らさず、用途に応じて上記と同等に設計。機能面・法定/プライバシー等の面では読みやすさを優先。 |

ナビゲーション・サイト識別・現在地・戻り方・作品詳細/外部リンク/ツール起動・広告やリアクション・GitHub/Discord 等の既存機能を棚卸しし、必要な機能の同等性を候補間で確認する。既存の技術的な表示文言や内部用の設計説明を閲覧者向けコピーに混入させない。GitHub README は現行の要件を維持し、Web の表現をそのまま押し込まず、変更が必要なら別の表示面として扱う。

## 5. 実装と再発防止

各候補は実際に操作できる Web 実装（独立 branch/ref または候補専用 route/entry）であること。HTML/PNG/動画のみでは不足。共通データと機能の契約は可能な限り共有するが、既存 primitive/トークン/品質契約を表現上の制約にしない。阻害する場合は根拠付きで改訂し、機能的/アクセシビリティ契約を維持する。候補専用の表示・依存・資産を本番へ無断で公開しない。

既知の欠陥を引き継がない:
- #1377/#1380: epoch-ms 生表示、年集計、モバイル重なり、同意バナー遮蔽。初回訪問と選択後の両方で確認し、同意取得の実質を損ねない。
- #1385/#1388/#1398: 画像未読込、local D1 による代替画像・欠落、Panda のサイズトークン/静的抽出と computed style の不一致、意図と描画の乖離。実データ・実メディアの decode、HTTP/console、CSS coverage、実測寸法を確認。比較画像の reveal 未完了を排除。
- Melty の意図しない重複、sticky/装飾と hit target の干渉、テキスト衝突、長い無意味な空白、語中改行、クリップ、水平 overflow、不可視フォーカス、theme/reduced-motion での欠落。
- 開発環境の D1/workerd/Vite wedge 等は readiness/timeout/cleanup を活用し再発を調査。撮影環境が壊れている場合は証拠を無効化し、正常な表示を確認する。

既存の品質契約・性能予算・アクセシビリティ基準を参照し、候補の機能・負荷・アセット容量・LCP/CLS 等の実測を同一条件で比較する。未採択の3案全ての本番配布物ビルドやリリース検証を各小チケットで強制しない。重大リスクを除き、局所テストは開発中、候補比較に必要な横断検証は候補確定時に集約する。外部課金、未許可サービス、公開/リリース操作を前提にしない。

## 6. 提出物と観測条件（必須）

Git に再現可能なソース、候補別の immutable commit SHA、共通 baseline SHA、データ/素材の provenance、起動方法、検証コマンド、候補の比較索引を保存する。画像・動画は owner が直接開ける GitHub 等の閲覧可能なリンクとして共有し、ローカル .tmp のみを不可とする。巨大な全頁画像だけでなく原寸ビューポート画像を提供する。

各案:
1. 1ページのコンセプト資料 + キービジュアル、主要画面のスタイルフレーム、素材加工/装飾/キャラクター/モーションの具体的な意図。
2. 全公開 editorial ページ（動的ルートは代表データ）の Desktop 1440×900 / Mobile 390×844 × Light/Dark のファーストビューと全頁静止画。実素材の load/decode、フォント settle、reveal 完了、同意後の同じ状態を保証。初回同意表示は別に記録する。長大画面は分割して見られるようにする。
3. Home / Portfolio / detail / Now / Stack / Activity / Tools / About 等の主要なシーンを含む、通常モーションでの実際のスクロール、逆スクロール、停止、ホバー・フォーカス・タッチ/クリック、ページ遷移・戻り、代表的な機能操作の動画（Desktop/Mobile）。全ページについて静止・動的表現の意図と実動作の対応を示し、reduced-motion 版も確認する。静的/低動きが妥当な面は理由を記録。
4. 3案×全ページの first-view contact sheet、主要ページの同一スケール比較、場面ごとの動画比較。baseline も並べ、何が改善されたか示す。候補の別々のブランチを混ぜて1案の証拠にしない。
5. ルート/機能/データの同等性チェック表、画像・CSS・組版・操作性・性能・a11y・reduced-motion の観測結果、残リスク。撮影日時/条件/commit/対象状態の manifest。実施/未実施を区別する。
6. 採用判断用の簡潔な比較資料: 各案の強み、弱み、閲覧者への訴求、3案の本質的な違い、参考作品と比較した具体的観察、維持運用上の負担、推奨と理由。個別の評価モデルのスコアを美的品質の証明にしない。

候補間でデータが変動する場合は読み取り時点・snapshot を固定又は差分を明記し、公平な比較を行う。design source と実装を比較する場合は同一 viewport・状態の原寸画像を使用する。動画は単独のモーションデモでなく実サイトの録画を主とする。

## 7. 受入条件 / 終了チェック

以下は3案すべての提出可否を判断する条件。どれか1案の成功、PR作成、テスト通過、計画文書完成、レビューモデルの good 判定だけでは達成としない。

| ID | 条件 | 証拠 |
| --- | --- | --- |
| AC-01 | 3案が独立したサイト全体のコンセプトと操作可能な実装として存在し、複数の主要画面で構造・視覚・時間的体験の違いを判別できる | 3 refs、起動手順、比較索引、同条件画像・動画 |
| AC-02 | 全公開 editorial 面が案の目的に合わせて再設計され、機械的な共通装飾追加ではない | route inventory、各面の設計意図と画像、機能同等性表 |
| AC-03 | 画像/映像/キャラクター/色面/装飾/文字の関係に意図があり、Home の最初の視界および中盤以降で作品・個性・技術力を視覚的に伝える | 原寸画像、素材の出自と加工、視覚レビュー |
| AC-04 | Portfolio は作品鑑賞と探索が成立し、詳細で実物・担当・技術的根拠への導線を保持する | 一覧/詳細の媒体別比較と操作記録 |
| AC-05 | スクロール・入力・遷移の効果が実ページで連続的に機能し、途中停止・逆方向・再訪でも破綻しない。モバイルでは入力・画面に適応する | 実動画、操作記録、reduced-motion 証拠 |
| AC-06 | モバイル/desktop、Light/Dark、通常/低モーションで情報・機能・視覚品質を維持し、衝突・不可視・破損画像・生の日付値・同意遮蔽等の既知重大欠陥を再発させない | 状態別画像、描画・契約・局所検証 |
| AC-07 | 既存の公開機能、事実性、素材権利、アクセシビリティ、性能・セキュリティの契約を維持し、必要な例外は根拠と影響を記録 | 同等性・検証表、出自、性能観測、残リスク |
| AC-08 | 同条件の比較資料を閲覧でき、独立視覚評価/自律修正で明白な欠陥を解消し、3案が同じ品質水準で採用を検討できる | 原寸＋contact sheet＋実動画＋第三者/独立レビュー記録 |
| AC-09 | 正本・候補 refs・証拠・使用スキルと版・未達/未実施を追跡でき、後続の選定・実装にそのまま渡せる | Git commit、Issue/PR、manifest、比較索引 |

レビューは視覚入力可能なレビュアーまたは直接画像を観察できる手段を使用し、モデル枠や追加課金を必須にしない。機械検査の合格と美的判断を分離し、既存の否定的評価が修正された証拠を残す。外部の優れた実例とも比較し、単に baseline より改善しただけで満足しない。判定を強制するプロンプト、未確認の画像の評価、重大な問題を残した owner への丸投げを禁止する。設計上の未達は修正反復の入力であって終了条件ではない。

## 8. 実行 / 引き継ぎ

Goal を親の #1266 に接続し、実行側が必要に応じ子 Issue / Spec / ADR / PR へ分解する。共通 baseline・データ・素材の整理、3案の探索/制作、独立視覚批評、統合候補の比較証拠を適切に並列化する。各子作業の完了と Goal の達成を分ける。作業環境・権利・アクセス等に真に解消不能な障害がある場合は、根拠、試した代替、影響範囲、残る選択肢を報告し、未達を成功扱いしない。

終了点は **3案すべてを比較選択できる状態で提示すること**。Goal の遂行中は途中の案選定・技術判断で通常作業を止めない。owner が比較して採用を決めるまで main への統合、公開、リリース、採用案の確定を行わない。AGENTS.md の明示的 merge 承認境界はそのまま維持する。
## 9. 差し戻し記録と制作方針の改訂（2026-12-02, owner 指示）

### 9.1 G/H/I（`1266-proposal-{g,h,i}`）の差し戻し

- G Specimen Archive / H Signal Deck / I Companion Garden は **未受入**。`data-proposal` scoped skin + semantic hooks による既存画面の外観変更は、§1/§2/AC-01/AC-02 が要求する「独立したサイト全体のデザイン制作」を満たさない。
- これら3案と先行する D/E/F を含む計9案は **比較資料として保持** するが、今回の Goal の候補には数えない。以降の制作は既存ページ構造を前提とした CSS スキンの追加ではなく、実素材・新規グラフィック・キャラクター・空間・時間的演出からデザインを起こす。
- 検証資産（axe/geometry/dynamic-route/perf/interaction 証跡、撮影パイプライン）は再利用する。検証の追加や候補数の増加を優先せず、制作に集中する。

### 9.2 制作工程と役割分担の見直し

- 適用スキル: aude-skills v0.14.1（goal / delivery / design-refinement）と design-skills v0.7.1 の最新正式版を実行時に確認して適用する。skills-lock.json の記録済み SHA を基準にし、上流更新は互換性を調査してから導入する。
- **視覚入力可能なエージェントを制作・批評ループに組み込む**。スクリーンショットを直接観察できない実行エージェントは、視覚批評の合格判定を行わない（§7 の禁止事項どおり）。制作側は静的・構造的証拠を揃え、批評側が実画像を観察して欠陥を差し戻す往復を工程に含める。
- AC-03 の素材加工・新規作画・合成は owner 判断待ちの項目ではなく、§3 の必須要件として各案に実施する。

## 10. v2 制作の開始記録（2026-12-02）

### 10.1 ブランチ・worktree 構成

- 旧 worktree（1266d/e/f/g/h/i）は外部要因で削除済み。全 proposal branch は origin に push 済みで保全。
- v2 の3案を `1266v3`（Round-45c baseline, `98747619`）から新規 branch として作成: `1266-proposal-j`（SCREENING ROOM）, `1266-proposal-k`（FIELD NOTES）, `1266-proposal-l`（WORKSHOP FLOOR）。worktree: `my-web-2026-1266{j,k,l}`。
- 各 branch に `docs/visual/proposals/<name>/concept.md` を commit（`2a5f44e8` / `d8cc2e2d` / `e13aa031`）。制作 blueprint は `docs/visual/proposals-v2-blueprint-2026.md`（commit `bed973c2`）。
- 制作は3つの並列 subagent に委譲（役割分担の見直し: 私=統合・検証・Git記録、subagent=各案の実装）。各案は route composition の新規実装を行い、CSS skin 方式は取らない。

### 10.2 視覚批評ループの確立

- §9.2 の「視覚入力可能なエージェント」は **ローカルの `codex exec -i <image>`** で実現可能と確認。既存の Codex 認証を使用し、追加課金・モデル枠を必要としない（§7 の制約に適合）。
- `devin --model` の他モデルは全て Pro ゲートで利用不可、`claude` CLI は課金不備、画像入力可能な他のローカル経路なし — codex exec が唯一の視覚批評経路。
- 動作確認済み: `/Users/rebui/work/my-web-2026/.tmp/v2/vision-review.sh <image> [context]` が構造化された日本語批評（概要/明白な欠陥/意図整合/PASS-FIX-FAIL 判定）を返すことを実画像で検証。
- 今後の工程: 各案の実装 → キャプチャ → codex exec による視覚批評 → 欠陥差し戻し → 修正、のループを制作工程に組み込む。

## 11. v2 初回検証と視覚批評ラウンド1（2026-12-02/03）

### 11.1 機械検査の結果（実装完了時点）

- 3案とも全 public route を実装（`pnpm build` green）。parity 15 route × 3案 = 全 200、`data-proposal` 属性正常。
- dynamic-route 同等性: 267 route（`/portfolio` 74 slug + `/tools` 15 slug 含む）で機能カウント一致・不一致 0。
- geometry: overflowX=0（`/projects/dotfiles` mobile の 66px は D/E/F と同一の baseline 既存欠陥 → L が修正、J/K にも cherry-pick 済み `ebcd4d39`/`78b4c7c5`）。J index mobile の 26px overflow は Projectorist beam 由来で `overflow-x: clip` により解消（`13114ae9`）。
- axe: `tools-color-palette` の iframe 内部コントラストのみ残存（埋め込み tool 自身の UI、baseline 継承）。他 route は color-contrast / link-name / label-content-name-mismatch すべて 0。
- preview build 性能: `vite preview` で index/portfolio/about × 3案、CLS=0.0000、LCP<60ms（ローカル計測・案間に差なし）。
- interaction: focus order（skip link→nav 正順）、2px solid focus ring、client-side 遷移、consent flow、mobile tap を `interaction-v2.json`/`interaction2-v2.json` に記録。
- 共有データ起因の修正: `SelectedWorks.workMeta` が epoch ms を生値表示 → UTC 年へ変換（J `a10ed549` / K `07d864d8` / L `7238ba2b`）。

### 11.2 視覚批評ラウンド1（codex exec、9 sheet）

- `.tmp/v2/sheets/` に desktop light/dark + mobile light の firstview contact sheet を生成し、`vision-review.sh` で批評。全9件が **FIX** 判定（PASS/FAIL なし）。
- レビュー全文: `.tmp/v2/reviews/{j,k,l}-*.md`（ローカル証跡。Git 正本には判定結果と対応を記録）。

**3案共通の指摘**:
1. index の masthead（`rebuildup`+英語nav）と下層（`samuido`+日本語nav）の不一致。
2. contact: 導入文と連絡先セクションの間の大きな空白、連絡先リンクが first view 外。
3. 小さく淡い補助ラベル（件数・目次・キャプション・トークン名）の可読性不足（dark で顕著）。
4. portfolio: cover 画像内タイトルの上端クリップ、reactions の位置。
5. mobile: 解析設定フローティングボタンのコンテンツ被り（共有コンポーネント由来）。

**案固有の指摘**:
- **J**: 下層4画面が「テーマ帯止まり」で映画館語彙が本文に浸透していない。Melty が index に3箇所。予告コマの識別性。
- **K**: 中央の綴じ目帯が全画面で本文・画像・色見本を横断（最重要）。FIELD NOTES 語彙が tools/contact/design-system に未浸透。観察カードの日付に意味ラベルなし。
- **L**: portfolio 見出しカードが細すぎて4行折返し+説明文接触。about/contact/design-system で作業場の温度が消失。index mobile で自己紹介カード本文が右端で切断。

### 11.3 修正ラウンド（3ラウンド実施済み）

- **Round 1**（実装欠陥）: K=綴じ目帯を xl 限定の外側ガターへ隔離、J=下層への映画館語彙浸透+可読性向上+Melty 重複解消、L=portfolio 組版・index mobile 本文切断・可読性。J `8b13c401` / K `baccbbcb` / L `445c8cb1`。
- **Round 2**（codex 再批評の残件）: J=タイムコード視認性+About マスコット分離+nav 統一、K=サムネイル caption 統一+nav 統一+淡色ラベル、L=portfolio caption 2×2 化+hero ラベル+nav underline/aria-current。J `aba768a0` / K `de1109c6` / L `fb3b9b98`。
- **Round 3**（微修正）: J=FilmFrame タイトル×タイムコード分離（overlay 時は chip を右上へ）、K=CJK caption の語中分割を WORD JOINER で解消+dark ラベル+mobile header 高さ統一。J `1d3fdc01` / K `e5cc8ad4`。
- **視覚批評ラウンド3 結果**: J desktop light/dark = **PASS**、J mobile = FIX（残件は deferred 項目+検証済み修正の確認待ち）、K = 小項目 FIX → round-3 で対応済み。L の round-3 レビューは Codex クォータ枯渇のためリセット後に実施予定。
- **意図的 deferred（全案共通・文書化済み）**: analytics-consent フローティングピルの mobile 被り（共有 `editorial/analytics` コンポーネント、baseline と同一挙動）、PetCompanion safe-area（Issue #1162 の意図的契約）。
- 各 `progress.md` に "Vision-review fix round" 節を記録。証跡は `docs/visual/proposals/<name>/vision-review/{,round-2,round-3}/` に commit。

### 11.4 視覚批評ラウンド4/5（最終、2026-12-03）— 全案 PASS

- Codex クォータリセット（05:36 JST）後に `vision-batch-r4.sh` を実行。J/K は round-4、L は round-3 相当の sheet（`.tmp/v2/sheets-r4/`）で再批評。
- **J SCREENING ROOM**: desktop light / desktop dark / mobile light = 全て **PASS**（`reviews-r4/j-*.md`）。
- **K FIELD NOTES**: desktop light / desktop dark / mobile light = 全て **PASS**（`reviews-r4/k-*.md`、mobile は deferred 項目のみ指摘）。
- **L WORKSHOP FLOOR**: mobile light = **PASS**。desktop light/dark = FIX（残件4点: 作品ボードラベルの上端クリップ、MultiSlicer の生 ISO 日付、NARRATIVE 上のテープ重なり、contact 注記の dark での薄さ）→ commit `29f677e2` で全て修正（stage paddingBlockStart / `periodLabelText` で `2025年5月2日` 表記 / PinnedArtifact edge 変更 / `mono.ink.secondary` へ再バインド）。再撮影（`.tmp/v2/sheets-r5/`）→ codex exec 再批評で desktop light / dark ともに **PASS**（`reviews-r4/l-desktop-*-r5.md`）。
- **最終状態**: 3案 × 全レビュー sheet で PASS。残存指摘は意図的 deferred のみ（analytics-consent ピル=共有コンポーネント、PetCompanion safe-area=Issue #1162 契約）。
- 証跡: J `1f4974ca` / K `008ee7e6` / L `c96f6e82` + L round-5 `32a8ca8b`（`docs/visual/proposals/<name>/vision-review/round-{4,5}/`）。
- 機械検査は最終 head でグリーン維持（axe: iframe 内部 baseline のみ、geometry overflowX=0、perf CLS=0.0000）。

### 11.5 AC-03/05/09 証跡の完備（2026-12-03）

視覚批評 PASS 後、残っていた受入証跡を各案 branch に commit・push した。

- **AC-03（素材の出自と加工）**: 各案に `docs/visual/proposals/<name>/materials.md` を追加（G 案と同形式の Asset | Source/provenance | Processing 表）。実コードを棚卸しした結果を記録:
  - J: `public/v2/j/*.svg` 3点（license inventory 登録済み）+ inline SVG の FilmPerforation/TimecodeChip/SceneBreak/GrainOverlay。実作品 cover は FilmFrame に収めるが CSS グレードなし（コード上 filter/sepia/saturate なしを確認）。
  - K: `public/v2/j` ではなく `public/v2/k/` 7点（grid/stitch/tape light+dark, grain、`quality/asset-license-inventory.json` の field-notes-textures で licensed）。pixel processing なし、stock mat + tape + FIG.n stamp + ±0.8° tilt + Reveal settle の mount grammar。`assets.ts` の `arrowSketch` 参照は stale（実描画は inline SVG）— materials.md に正直に記録。
  - L: binary asset ゼロ。6面（wood/woodPale/mat/pegboard/cork/graph）は `textures.ts` の inline SVG data URI、fasteners は CSS+inline SVG（decor.tsx）。cover/tool-preview は無加工で PinnedArtifact/PortfolioMediaFigure に収める。parallax は stage.tsx rotateX(8deg)+BenchLayer --ws-cam（fine-pointer/reduced-motion gated）。
  - 各案 `img/proposals/<name>/materials/` に素材モーメントの原寸 PNG 8–9 点を追加。
- **AC-05（実動画）**: `.tmp/capture-video-v2.mjs`（Playwright recordVideo → ffmpeg h264）で home/portfolio スクロール動画 + home reduced-motion 動画を各案3本ずつ撮影し `img/proposals/<name>/video/` に commit（計9本、1280px crf30）。
- **AC-07/09（機械監査・索引）**: `interaction-audit.json` / `interaction-audit2.json` / `dynamic-equiv-audit.json` / `perf-preview-audit.txt` を各案 `docs/visual/proposals/<name>/` に commit。`evidence.md` で concept→routes→audits→vision-review→materials→captures を索引化。
- head: J `3bc4f267` / K `4c68fc3b` / L `b5eacb1c`（全て origin push 済み。K は `4c68fc3b` で stale な `arrowSketch` 参照を除去）。
- 使用スキル版: aude-skills v0.14.1、design-skills v0.7.1（§9.2 記録どおり、実行時に最新版確認済み）。視覚批評は `codex exec -i`（追加課金なし）。
- 既知の残件（文書化済み deferred/例外）: analytics-consent ピル被り（共有コンポーネント）、PetCompanion safe-area（#1162）、`tools-color-palette` iframe 内部 axe（tool 自身の UI、owner 判断 #911）。

## 12. 差し戻し記録と制作方針の改訂（2026-12-03, owner 指示・第2次）

### 12.1 差し戻し理由

- J/K/L の視覚批評ループ確立と実装成果は維持するが、**最終デザイン受入は未達**。
- L の物理的な空間構成は前進として評価。一方、**J/K/L とも依然としてテキスト主体**であり、下層ページへの表現展開が不足。J の `evidence.md` にも `/now` `/stack` `/activity` `/keyboard` `/links` `/contact` `/design-system` `/projects/dotfiles` 等で "page bodies unchanged" と明記されている（`ScreeningAttractBand` + `GrainOverlay` の帯止まり）。
- 既存コンテンツへのテーマ装飾ではなく、**各ページの目的からグラフィック・素材・空間・動きを設計**する。物理的比喩に限定せず抽象的な造形表現も含める。
- 視覚批評は表示欠陥の有無だけでなく**デザイン作品としての完成度**を評価する。6ページ first-view sheet への PASS を全ページ品質の達成と混同しない。

### 12.2 制作方針の改訂

- 対象面: 全公開 editorial route（`/`, `/portfolio`, `/portfolio/$slug`, `/tools`, `/tools/$slug` embed shell, `/about`, `/now`, `/stack`, `/activity`, `/keyboard`, `/links`, `/contact`, `/design-system`, `/projects/dotfiles`, `/commission`）。各ページの目的（一覧・記録・索引・連絡・系譜等）から固有のグラフィック・素材・空間・動きを設計し、本文を「テキストの羅列」ではなくそのページの表現媒体の中に配置する。
- 批評方法の改訂: first-view 6枚 sheet の欠陥チェックに加え、**全公開 route の full-page capture** を対象に「デザイン作品としての完成度」（構成の意図・素材の関係・空間/時間の設計・ページ目的との整合）を codex exec で評価する。PASS/FAIL ではなく完成度評定と欠陥差し戻しを行う。
- スキル版: design-skills v0.7.1 = 最新正式版（適用済み）。aude-skills 最新 v0.15.0 の差分は GUI debug 系で設計工程に影響なし — 記録のみ。
- 既存検証資産（capture/audit/interaction/video パイプライン）は再利用し、制作に集中する。

### 12.3 デザイン完成度レビュー round 1 と修正ラウンド（2026-12-03）

- §12.2 の改訂批評法で初回実施: 全公開14 route の full-page capture（desktop light）を3枚/シートで15シート化し、`codex exec -i` に「ページごとの STRONG/ADEQUATE/THIN 評価 + 案全体のアートディレクション一貫性 + 明白な欠陥のみ」の design-director 批評を実施（`.tmp/v2/vision-review-design.sh`、結果 `.tmp/v2/reviews-design-r1/`）。
- **結果: 全15シート FIX**。STRONG は各案とも index/activity/design-system/portfolio 系。一方 **THIN が3案共通で `/contact` `/links` `/commission` `/portfolio/$slug` `/stack`（+L `/about`）** — まさに §12.1 が指摘した「テキスト主体の下層」の残存を定量的に確認。
- **制作ラウンド（修正 subagent ×3）**: 各 THIN ページをページ目的から再構成 — J `42486f43`（BoxOfficeTicket/外部 index/site entrance/RequestFlowDiagram/evidence screen/case-study sections）、K `fb5e2711`（MarginSketch/WorkerBindingMap/WorksShowcase/PlateAnnotation/連絡 protagonist）、L `114d493b`（ExperienceCard/RuntimeRelationMap/SpecimenPlate/links の material 別 board/grouping）。併せて欠陥修正: K activity 曲線の文字横断、K keyboard 右端クリップ、J/K stack コード右端クリップ、J commission timecode 重なり、L portfolio 空画像枠、tools/contact の余白揃え、裸 ISO 日付ラベル。
- **機械検査（修正後 head で再実施・全グリーン）**: axe = `tools-color-palette` iframe 内部 baseline のみ、geometry overflowX=0 全 route、parity 15×3=200/機能一致、dynamic-equiv 267×3 mismatch 0。監査 JSON は各案に commit（J `bfd52817` / K `2c64e55e` / L `0d2d9f57`）。
- **レビュー証跡**: `docs/visual/proposals/<name>/vision-review/design-round-1/` に批評 markdown + README を commit（J `3172c919` / K `88e2ee6d` / L `e390fd2f`）。
- **round-2 再批評**: 修正後の full-page 再撮影・シート再構築済み（`.tmp/captures-v2-full/`、`.tmp/v2/sheets-full/`）。codex exec クォータ枯渇のため 15:38 JST リセット後に `design-batch.sh` を実行予定。
- head: J `3172c919` / K `88e2ee6d` / L `e390fd2f`。

### 12.4 ADEQUATE→STRONG 改善ラウンド（2026-12-03）

round-1 評価で ADEQUATE に留まったページを、THIN 修正の完了を待たず並行して深化させた（codex クォータ待ち時間を制作に充当）。各案1 subagent が批評の逐語指摘に沿って構成を再設計:

- **J `53b06dd1`**: /about 経験 still の premiere card 化 + skills を REEL 01–04/A/B の章別リール構成、/keyboard KeyDetail を close-up shot + OS 比較を REEL A/B、/now focus facts の対比較揃え、/tools「Now showing」キュレーション、/dotfiles ArchivalStamp。
- **K `da41ab17`**: /about skills を SkillContext 別3密度（platform=SpecimenSheet 2列 / ledger / archive slips、SK.01–17 通し採番）、/dotfiles BoundaryLedger（FIG.01b、code→annotation→StampMark 行）、/tools を番号付き field tray + 密な catalogue slip 化。
- **L `fb35053c`**: /commission 工程6行を work-order JobTicket 6枚（3列、ol 意味論保持）+ ソフト一覧を pinned packet + stencil tag 化、/dotfiles boundary 2面を素材差別化（graph paper vs brushed metal）。

**回帰修正（r2 監査で検出・修正済み）**: J /about light の archive ledger opacity 0.85 による color-contrast 4.06 → opacity 除去（`2402b5fb`）。K StampMark 無旗色 `text.muted`@0.9 が dark で 4.43 → `text.default` へ（`ffc59a64`）。L /commission mobile で tape overhang が overflowX=95 → セクション `overflow-x: clip`（`d9d0bf24`）。

**監査（-r2 再実施・全グリーン）**: axe/geometry JSON を各案に commit（J `43d15f3c` / K `7a155f30` / L `bca37c46`）。残存は `tools-color-palette` iframe 内部 baseline のみ。full-page 再撮影・シート再構築は 13:20 JST に完了し、round-2 codex 批評（15:41 予定）はこの最終状態を評価する。
- head: J `43d15f3c` / K `7a155f30` / L `bca37c46`（全て origin push 済み）。

## 13. デザイン完成度レビュー round 2 と round-3 修正ラウンド（2026-12-03）

### 13.1 round-2 結果（polish 後の全ページシート、15:46–15:57 JST 実施）

codex exec クォータリセット（15:38）直後に `design-batch.sh` が15シート全件を完了。**改善は確認されたが全案 FIX が継続**:

- **J**: 5シート全て FIX。THIN = `/commission` `/contact` `/links` `/portfolio/$slug` `/stack`（round-1 と同一ページが残存）。about=STRONG, activity/dotfiles/now=ADEQUATE, index/keyboard/design-system/portfolio/tools=STRONG。
- **K**: g03（index/keyboard/links）**PASS**。FIX = g01 `/commission` THIN、g02 `/contact` THIN、g04 `/now` THIN（portfolio-detail は ADEQUATE に改善）、g05 `/tools` THIN（stack は ADEQUATE に改善）。
- **L**: g01（about/activity/commission）**PASS**。FIX = g02 `/contact` THIN、g03 `/links` THIN、g04 `/portfolio/$slug` THIN（+portfolio の caption 欠陥）、g05 `/stack` THIN。

共通する失敗パターン: protagonist 要素を冒頭に追加しても**ページ本文の情報構造が均一な行/箱の反復のまま** — 情報の関係性（順序・対比・根拠）を空間構造として設計する必要がある、という批評が3案共通で出た。

### 13.2 round-3 修正ラウンド（進行中）

各案1 subagent が round-2 批評の逐語要件に沿って THIN ページの**情報構造自体**を再構成（flow diagram / relation map / evidence adjacency / entrance-vs-index の空間的差異）。併せて新規欠陥修正: J/K stack の見出し語中分断とコード枠クリップ、L portfolio caption 折り返し、K tools の二重一覧統合。

- 証跡: round-2 批評は各案 `vision-review/design-round-2/` に archive・push 済み（J `a36afa12` / K `32d3948d` / L `e675a9be`）。

### 13.3 design-quality round 3 結果と round-4 修正（2026-12-03 夕方）

round-3 修正（情報構造の空間化）後の全ページ再批評（16:48–17:00 JST、15シート完了）。**改善継続だが FIX 残存**:

- **J**: 5シート全て FIX。STRONG 化: `/commission`（g01）。新規 THIN: `/activity`（アーカイブ折り畳みが主題の蓄積を隠す）、`/contact`、`/links`（外部群の索引構造）、`/portfolio/$slug`、`/stack`（+h1 が索引パネルにクリップされる新規欠陥）。
- **K**: g04（now/portfolio-detail/portfolio）**PASS**。残り FIX: `/commission` THIN、`/contact` THIN、`/links`（r2 PASS→r3 で索引構造要求に変化）、`/stack` ADEQUATE（h1 語中分断が未解消）+ `/tools` STRONG（Pomodoro サムネイル欠陥）。
- **L**: g01 **PASS** 継続。残り FIX: `/contact` THIN、`/portfolio/$slug` THIN、`/stack` THIN（章ナビ右端クリップ）。index/design-system/portfolio は ADEQUATE/STRONG（CLS fixture と featured preview crop の欠陥あり）。

批評の質は向上: 欠陥指摘が具体的（クリップ位置・折り返し・サムネイル内容）になり、THIN 判定も「情報構造が均一」の汎用批評から「この章の主役は何か」の具体要求へ移行。round-4 で残件を処理中。

- 証跡: round-3 批評 `vision-review/design-round-3/` archive・push 済み（J `5c04e675` / K `a616feba` / L `a2304691`）。round-3 修正 commit: J `8ce4ed6c`+`fe0b17aa` / K `d236831d`+`bd5c7326` / L `6e4754b9`+`52e2b35f`+`0f643db1`+`fdb2831a`。

### 13.4 design-quality round 4 結果と round-5 修正（2026-12-03 夜）

round-4 修正後の全ページ再批評（18:14–18:26 JST）。批評はさらに具体化（残件は固有名詞・位置・折り返し単位の指摘中心）だが FIX は継続:

- **J**: 5シート全て FIX。`/tools` STRONG、`/commission` は r3 STRONG→r4 THIN（代表作の見せ方が不明瞭に逆戻り）。残 THIN: commission/contact/links/portfolio-detail/stack。新規欠陥: portfolio 見出し「ウェブサ／イト」語中分断、contact URL 語中折り返し。
- **K**: g05（stack/tools）**PASS**。残 FIX: `/commission` `/contact` `/links` `/portfolio`（アーカイブ均質）。g03 で index PASS→links THIN（索引構造の要求が変化）。
- **L**: g02（contact/design-system/dotfiles）**PASS**。残 FIX: `/activity` THIN（アーカイブ最新数件を初期表示へ）、`/portfolio-detail` THIN、`/stack` THIN、keyboard 配列図右端クリップ欠陥、portfolio 「ン」孤立行。

- 証跡: round-4 批評 `vision-review/design-round-4/` archive・push 済み（J `8a8266a2` / K `14f2ab1e` / L `9b9c3671`）。round-4 修正 commit: J `0c402af1`+`73582289` / K `1ef8e3a7`+`f9d3821f` / L `e2e60452`+`699ccdc1`。
- 傾向: PASS 判定はシート単位で増加（r3: K-g04,L-g01 → r4: K-g05,L-g02）。残る THIN は contact/links/portfolio-detail/stack の4ページ型に収束しつつあるが、utility 系ページへの一意構成要求は各ラウンドで観点がずれ続ける — 収束判定には owner の最終目視も必要になる可能性を記録。

### 13.5 design-quality round 5 修正と再批評（2026-12-03 夜）

round-4 残件への修正 commit:

- **J** `4a4c91c2` + `2956e90e`: /commission を領域別 ServiceBand（代表作 large + 依頼範囲レール）、/contact の利用可能 GitHub 経路を first-view 主導線化・suspended をバッジ補助化・URL 単一行化、/links 索引と本文の対応・FIN 余白整理、portfolio-detail に public-page vs HTTP-boundary 図版 + 成果キャプション、タイトルを atomic script runs 化（ウェブサイト分断解消）、/stack 全章を position-map 化（理由・根拠を図中ノードに対応）。axe 回帰2件（inverse 内 Badge コントラスト・scroll 領域フォーカス）を `2956e90e` で修正。
- **K** `64a3af28`: /commission の「新規受付停止中」を protagonist 化・連絡先直下配置・見積もり入力と手順の位置揃え、/contact を単一連絡票に統合（重複窓口削除）、/links を分類見出し左・行右の ledger 化、/portfolio アーカイブを分野別 index（区切り+代表図版）化、タイトル折り返しを `TitleRuns`+`keep-all`+`<wbr>` で確定的に修正。
- **L** `4a6d16ea`: /activity に最新6件を初期表示（`activity-latest`）、/keyboard 配列図クリップ解消（grid 単列化+detail maxWidth）、/portfolio の「ン」孤立解消（narrow cell で lg+pretty）、portfolio-detail の shipped surface 表記・証拠リンク重複解消・動機→実装アンカー、/stack に RequestFlowMap/DataFlowMap 新設・章別リード構成・DeliveryLedger 証拠リンク・before/after pair 先頭化。

- 機械検査: axe/geometry 再監査 `*-audit-r5.json`（axe は baseline iframe のみ、overflowX=0）、capture 全 route 200・15 シート再構築（19:22/19:38 JST）。
- round-5 批評 `design-batch-r5.sh` を 19:39 JST に起動 → `reviews-design-r5/`。

### 13.6 design-quality round 5 結果・round-6 修正（2026-12-03 深夜）

round-5 批評（19:39–19:52 JST、15 verdicts）。PASS 増加: K-g04、L-g03。残 THIN はなお utility 系に集中するが指摘はさらに局所化:

- **J**: 全5シート FIX。THIN: commission（代表作の主従が不明瞭・MultiSlicer 画像下端欠け）、contact（GitHub 窓口が黒カードと下段一覧で重複）、links（外部群の見出し差・開始位置・群間余白）、now（主軸/並行/副次の面積差・GitHub 観測リポジトリの一覧化）、stack（冒頭一枚の主図版 + 章別主役図）。STRONG: index/keyboard/design-system/portfolio/activity。
- **K**: g04 PASS。THIN: commission（受付→相談内容→準備の一連の紙面）、contact（連絡先を冒頭余白の主役ブロックへ）、links（このサイト+外部3群を索引からたどれる一続きの参照面）、stack（図+台帳反復の打破・コード右端クリップ）。index ADEQUATE（広告/環境表示の余白・見出し強弱）。DEFECT: /activity の手描き囲み罫が本文・数値列・サムネイルを横断。
- **L**: g03 PASS。THIN: activity（ISO 日付 `2026-07-18` が日本語面に残存 + 時系列の横幅・年/月見出し・節目の面積差）、portfolio-detail（判断↔画面箇所の対・成果資料の隣接配置・リンク重複整理）、stack（要約表と詳説の反復リズム）。ADEQUATE: design-system（CLS 長領域・反復パターン）、dotfiles（資料欄統合）、portfolio（アーカイブの分野切れ目）。DEFECT: /tools Pomodoro サムネイルのタイマー円が上端で切断。

- **証跡修正**: design-round-3/4/5 archive が誤って round-2 verdicts（`.tmp/v2/reviews-design/`）を複写していたことを検出し、`reviews-design-r3/r4/r5/` の実 verdict で上書き修正・push（J `1698f124` / K `694dbf1d` / L `2d1a5296`）。archive script の SRC が全ラウンドで `reviews-design` 固定だったのが原因 — 今後は `reviews-design-rN` を指定する。
- round-6 修正 subagent 3件を起動（各 worktree、上記 verbatim 要件）。

### 13.7 design-quality round 6 修正と再批評待ち（2026-12-03 21:36 JST）

round-6 修正 commit（round-5 verdicts の verbatim 要件に対応）:

- **J** `6ac1e141`+`91c26caf`: /commission を代表作主画面+連続カット小帯+SceneBreak 場面転換に再構成（MultiSlicer 画像 contain 化で下端欠け解消）、/contact の GitHub 窓口を黒カード一元化（下段は記録 ledger に降格・e2e 契約維持）、/links 外部群を見出しサイズ/開始位置/余白リズムで差別化、/now に weightBands（主軸=面積・余白差）+ GitHub 観測リポジトリの compact index、/stack に MasterFlowDiagram + 章別主役図（接続図・01/02/03 タイムライン）。
- **K** `94c29aee`+`7c6e8875`: /activity 囲み罫をコンテンツ外へ、/commission に track footer→estimate-inputs アンカー結合、/contact を FieldPaper 通信票の主役ブロック化、/index の広告/環境表示クラスタ統合、/links を4群一続き索引面に再構成、/stack に RequestPathDiagram/GateTimeline/BiomeComparisonPlate/WorkerBindingMap の章別主役図。
- **L** `f77d4cf3`+`5d56fbb4`: /activity ISO 日付を ja-JP 整形 + 年/月グループ + 節目面積差 + markedIds 選定バッジ、/design-system 全章入口 Specimen strip 確認・CLS 検証を disclosure 化、/dotfiles 資料欄統合 + 管轄→資料への順路、/portfolio-detail に decision↔frame 対位・証拠ブロック別クリップ・URL 重複排除・動機→実装→成果チェーン、/portfolio アーカイブに domain jump-index+RuleStrip、/stack に summary eyebrow + PinnedArtifact spec card、/tools pomodoro.webp 再撮影（タイマー全体収録）。

- 機械検査: `*-audit-r6.json` — axe baseline iframe のみ、overflowX=0、全 route 200、15 シート再構築。
- **codex クォータ枯渇**: 21:35 の round-6 batch は全件 exit=1（usage limit、21:48 JST リセット）。21:49 に自動再実行をスケジュール済み（design-batch-r6.sh は出力済みファイルを skip するため空ファイルは全件再試行される）。

### 13.8 design-quality round 6 結果・round-7 修正（2026-12-03 22:05 JST）

round-6 批評（21:49–22:02 JST、クォータリセット後に自動再実行）。PASS が大きく増加: **K g01・g03、L g02・g03 が PASS**。残 FIX: J 全5シート、K g02/g04/g05、L g01/g04/g05。

- **J**: THIN = about（中盤の二列反復・興味/技術を作品画像へ結び付ける要求）、contact（黒カード URL が `my` で途切れる新欠陥 + 窓口の一元化）、links（左見出し+右行の対構造）、portfolio-detail（実装図↔実画面の対応・章面積を証拠の重みに）、stack（図版主役化・台帳重複整理）。STRONG: activity/design-system/keyboard/portfolio。ADEQUATE: commission/now/index/dotfiles/tools。
- **K**: contact THIN（GitHub 主導線の一元化・手紙カードが連絡先より強い問題）、portfolio THIN（アーカイブ各カテゴリに見出し+代表作の入口）、portfolio-detail ADEQUATE（実装図の切り出し範囲・成果の図版対）、stack THIN+欠陥（章ナビ右端クリップ・コード行見切れ・全体図を主役に）。STRONG: design-system/dotfiles/now/tools/keyboard/activity。
- **L**: activity THIN（代表記録1件の大型扱い・月区切り余白・ハイライトの編集強弱を年表へ）、portfolio-detail THIN（3度目 — 1つの判断を選び画面部分拡大+注釈・リンク一元化）、stack THIN+欠陥（h1「開発スタ｜ック」語中分断 + 構成図を入口に）。ADEQUATE: about/portfolio/design-system/dotfiles。STRONG: contact/now/keyboard/links/tools/commission。

- 証跡: design-round-6 を正しい verdict（reviews-design-r6）で修正 archive・push（J `b8fc06ec` / K `a8be4752` / L `2446c618`）。archive script の SRC 固定ミスが再発したため、以後 SRC を `reviews-design-r<N>` に明示する運用に変更。
- round-7 修正 subagent 3件を起動（各 worktree、上記 verbatim 要件）。

### 13.9 design-quality round 7 修正と再批評（2026-12-03 23:31 JST）

round-7 修正 commit:

- **J** `c81e8927`+`06cbfea6`: /contact URL を path segment 分割で完全表示（scroll guard のクリップ解消）+ 下段を Reference 棚に格付け、/about に EvidenceReel（代表作カバー縦列）+ CareerTimeline レール化 + CurrentSection「Now 01–04」プレートグリッド、/links を索引↔本文の ordinal 対応に統一、portfolio-detail に evidenceRegions（図レーン→実画面領域の対応）+ SECTION_RHYTHMS 面積差、/stack は PositionItems を剥がし図を純構造化・データ章を保存→読み出し→配信フローに。**回帰修正**: `template="12" columnGap="10"` が 11×40px ギャップでトラックを 0px 化し mobile /about が 66px overflow → `columnGap={{base:'4',lg:'10'}}` に（PortfolioDetail の同パターンも同時修正）。
- **K** `6ae87692`: /contact に PrimaryRoute ポスター級通信票（技術チャネル一元化）、/portfolio アーカイブに DomainEntrance（見出し+代表作プレート+索引）、/portfolio-detail に成果プレート先行配置、/stack に SYS.00 全体図新設 + 章ナビ短ラベル化（クリップ解消）+ コードスクロール注記。
- **L** `b580e7ad`: /activity に ActivityLeadRecord（代表記録1件大型）+ 年月グループ密度、/portfolio-detail に frameZoom（判断箇所の拡大+注釈）+ evidence パケット一元化、/stack h1 nowrap 修正 + chapter lead stamp、/portfolio アーカイブ domain 標識強化、/about CurrentSection を PinnedArtifact 化。

- 機械検査: `*-audit-r7.json` — axe baseline iframe のみ、geometry 全 route overflowX=0（J mobile about 回帰を検出・修正済み）、全 route 200。
- round-7 批評 `design-batch-r7.sh` を 23:31 JST に起動 → `reviews-design-r7/`。

### 13.10 design-quality round 7 結果・round-8 修正（2026-12-04 00:00 JST）

round-7 批評（23:31–23:41 JST）。**L が 3/5 シート PASS**（g01/g03/g04）、K は g01/g05 PASS、J は全 FIX だが ADEQUATE/STRONG が大半に増加。

- **J**: THIN = activity（r6 STRONG→r7 THIN 逆戻り — 選定作品1件の大型 hero 要求）、dotfiles（責務境界を冒頭主図に）、links（外部群の切替を見出し位置/密度/余白で）、now（「いまの焦点」を最強画面に + 面積差）、stack（章別に異なる図版文法）。contact/design-system/index/keyboard/portfolio/commission は STRONG/ADEQUATE。欠陥: tools Pomodoro サムネイルのタイマー円上端切断（L と同じ asset 問題）。
- **K**: contact THIN（3度目 — GitHub が hero+中段+葉書で3重複、単一連絡票への統合要求）、links THIN（このサイト3リンクを hero 入口に + 索引↔群の番号対応）、portfolio-detail THIN（実装図に設計判断1つを可視化・成果に拡大注記）。STRONG: index/keyboard/design-system/dotfiles/tools/now/portfolio/activity。
- **L**: contact THIN（掲示の主役を GitHub リンクに + リアクション案内/ボタンの左端張り付き欠陥 — /contact と /projects/dotfiles）、stack THIN（章ごとに最初に見る資料を一つ決め本文をその周囲に）。PASS: g01/g03/g04。STRONG: design-system/dotfiles/tools/now/keyboard/links/commission。

- 証跡: design-round-7 を reviews-design-r7 の実 verdict で archive・push（J `0000b0d7` / K `15db2192` / L `055e9deb`）。SRC 明示の運用で再発なし。
- round-8 修正 subagent 3件を起動。

### 13.11 design-quality round 8 結果・round-9 修正（2026-12-04 00:50 JST）

round-8 批評（00:33–00:43 JST、post-fix 15 シート）。**L が全 5 シート PASS に到達 — 採用検討可能な品質を達成**。J は全 FIX、K は g05 PASS + 4 FIX。

- **L WORKSHOP FLOOR — 全シート PASS**: g01（about ADEQUATE/activity ADEQUATE/commission STRONG）、g02（contact ADEQUATE/design-system STRONG/dotfiles STRONG）、g03（index/keyboard STRONG・links ADEQUATE）、g04（now STRONG/portfolio-detail ADEQUATE/portfolio STRONG）、g05（stack ADEQUATE/tools STRONG）。round-6/7 の修正（activity ISO-date・章別資料・contact GitHub 主役・reaction 左端・stack 章構造）が受理された。残 ADEQUATE は許容範囲。
- **J**: THIN 残 5 ページ — about（本文に主役の見せ場なし、代表作1点の大型場面要求）、contact（黒い案内板を主役化・GitHub 窓口の一本化）、links（外部群の見出し位置/行起点/余白の統一）、portfolio-detail（実装図↔成果画面の対応づけ）、stack（章別プロタゴニスト図: 実行基盤=分岐・品質/デリバリー=工程・Biome=前後比較）。STRONG: index/activity/keyboard/portfolio/tools/design-system。欠陥報告なし。
- **K**: g05 PASS（stack ADEQUATE/tools STRONG）。THIN 4 ページ — commission（開発/映像の比較欄化・見積情報を第3工程に）、contact（GitHub リンクを最重要視覚要素に・手紙は後段へ）、links（索引↔本文群の順序/目印対応・列揃え）、portfolio（アーカイブ内の数作品ごとの視覚区切り）。ADEQUATE: about/now（「AI coding agent」パネルの孤立を修正要求）。STRONG: index/keyboard/activity/design-system/dotfiles/portfolio-detail/tools。

- 証跡: design-round-8 を reviews-design-r8 の実 verdict で archive・push（J `8e42c29b` / K `2aea91f5` / L `ff37889f`）。
- 機械検査 r8: axe は baseline の tools-color-palette iframe 内部のみ、geometry overflowX=0 全 route（J about mobile の前回 regression も解消維持）。
- round-9 修正 subagent は J/K のみ起動（L は完了）。J=`8c3b095f`→archive 後、K=`f54f8bc8` の修正に続く round-9。

### 13.12 design-quality round 9 結果・round-10 修正（2026-12-04 01:45 JST）

round-9 批評（01:29–01:36 JST、J/K の 10 シート）。**J g04 PASS、K g01/g05 PASS**。収束が進行。

- **J**: 残 THIN 4 — about（ShowcaseWork を興味→技術→経験の軸に据える再構成・技術は判断支持順・経験章は別作品で幅を）、dotfiles（冒頭の境界図を本文構成へ — 中央=本 repo 構成・隣=マシン側・下=README/出典）、links（外部群の開始を見出し/余白/列で明確化・スクロール中の群識別）、stack（冒頭経路図を主役化・配信経路と検証→本番経路の両方を図解・章=経路上の判断 + 欠陥: 章ナビ「06 Quality ga…」切断）。contact は ADEQUATE に浮上。
- **K**: 残 THIN 3 — contact（連絡カードの幅不足・GitHub URL が4行折返し欠陥・注記/依頼案内をカード近傍へ）、links（索引↔本文の番号/見出し/余白対応・スクロール中の分類識別）、portfolio（アーカイブの分野見出し+代表図版の集約・途中代表作の重複整理 + 欠陥: ty-plus カバーが上端帯のみで灰色空欄）。
- 証跡: design-round-9 を archive・push（J `a4e6a5de` / K `a0bab9f8`）。audit-r9 JSON も各 worktree に commit・push 済み（axe baseline のみ・geometry 全 0）。
- round-10 修正 subagent 2件（J/K）起動。L は round-8 で全 PASS 確定済み。

### 13.13 design-quality round 10 結果・round-11 修正（2026-12-04 02:35 JST）

round-10 批評（02:21–02:27 JST、J/K の 10 シート）。**K が 3/5 シート PASS**（g03 links・g04 portfolio・g05 stack/tools）。J は全 FIX だが指摘がさらに局所化。

- **K**: 残 THIN 2 — about（Skills の作品画像を冒頭直後の主要見せ場に・経歴は日付軸・作品/技術/経歴をレイアウトで区別）、contact（GitHub 連絡先と「何を添えるか」を冒頭の同一まとまりに・掲載記録は下段補足へ）。STRONG: index/keyboard/activity/design-system/dotfiles/portfolio-detail/tools/links/portfolio/stack。
- **J**: 残 THIN 5 — about（代表作を一度だけ大きく+隣に短い注釈・技術一覧は後段参照 + 欠陥: Skills のタイムコードが TanStack Start 見出しに重なり）、contact（黒パネル内で GitHub 最強要素+相談内容直下・下段は確認結果と根拠の一行対応記録）、links（カテゴリ名+件数を行に近接・「ゲーム・その他」の見出しと3件リストの一体化）、portfolio-detail（実装=図+注釈・成果=公開ページの該当箇所拡大+注釈・全景反復の解消）、stack（実行基盤=Worker 分岐図・配信=検証→ビルド→配信の一枚シーケンス・経路帯反復の整理）。
- 証跡: design-round-10 archive・push（J `9294d3a0` / K `fb4239d0`）。audit-r10 全緑（baseline iframe のみ）。
- round-11 修正 subagent 2件（J/K）起動。L は round-8 全 PASS 確定済み。

### 13.14 design-quality round 11 結果・round-12 修正（2026-12-04 03:20 JST）

round-11 批評（03:06–03:11 JST、J/K の 10 シート）。**J g01/g02 PASS、K g01/g04 PASS**。両案とも過半シートが PASS に到達。

- **J**: 残 THIN 3 — links（外部群を一覧途中からも識別可能に・索引と同じ見出し型）、portfolio-detail（成果章を最強場面に — 公開画面1枚大判+見出し↔作品グリッドの関係が分かる画角 + 欠陥: 右キャプチャの見出しが途中切断）、stack（冒頭2経路を章の手がかりに・実行基盤=分岐/データ=保存→配信/品質=前後比較を各章の主役に）。
- **K**: 残 THIN 3 — contact（GitHub 窓口+書く前確認を同一まとまり・掲載記録は下段の短い記録欄 — 3回目の指摘）、links（索引↔本文の同一番号+目印・群開始の明確化 — r10 PASS からの再指摘）、stack（章別主役図版: データ=Worker↔binding 関係/品質=前後比較/工程=フロー図 — r10 PASS からの再指摘）。
- 証跡: design-round-11 archive・push（J `92cab333` / K `5bc07261`）。audit-r11 全緑。
- round-12 修正 subagent 2件（J/K）起動。

### 13.15 design-quality round 12 結果・round-13 修正（2026-12-04 04:00 JST）

round-12 批評（03:42–03:48 JST、J/K の 10 シート）。**両案とも 3/5 シート PASS**。残りは各 2 ページ。

- **J**: PASS = g01/g02/g03（about+activity+commission / contact+design-system+dotfiles / index+keyboard+links）。残 THIN 2 — portfolio-detail（実装↔成果を一続きの構成に・成果画面を最大の見せ場に・表紙=紹介/後半=判断の結果）、stack（章別主役図版: 実行基盤=Worker 分岐/ストレージ=保存→読出→配信/品質=検証→本番進行・仕様行は図の近くの参照情報に）。
- **K**: PASS = g01/g03/g04（about+activity+commission / index+keyboard+links / now+portfolio-detail+portfolio）。残 THIN 2 — contact（GitHub 導線をタイトル直下の主役に・用途判断と書く前確認を近接・掲載記録は下段注記 — 4回目の指摘、パネル内の用途/補足/記録の混雑が残課題）、stack（章別主役: 品質ゲート=工程図主面+各ゲートに説明/根拠リンク・Biome=前後差分主面+設定値を注釈に・流し見で章ごとの判断が見える構成）。
- 証跡: design-round-12 archive・push（J `e47030c9` / K `53d29c27`）。audit-r12 全緑。
- round-13 修正 subagent 2件（J/K、各2ページ）起動。

### 13.16 design-quality round 13 結果・round-14 修正（2026-12-04 04:45 JST）

round-13 批評（04:29–04:35 JST、J/K の 10 シート）。**J 4/5 PASS、K 3/5 PASS**。

- **J**: 残 THIN 1 — links のみ（外部一覧を「ひと目で三区分を見渡せるプログラム表」に・GROUPS 索引と本文の番号/見出し/件数の位置関係を揃える・区切りは余白+見出し強度・黒幕間頼みを脱する — 4回目の指摘だが要求は具体化）。portfolio-detail/stack は PASS 到達。
- **K**: 残 THIN 3 — contact（GitHub をページ最初の操作に・送信前注意はリンク近接の要点のみ・掲載記録は独立参照欄 — 5回目）、portfolio（アーカイブ再構成: 開発=操作画面/映像=特徴フレーム/デザイン=造形画像を分野別の見せ場に・区切り位置と図版サイズを作品に合わせる）、stack（章代表を本文先頭に・品質ゲート=工程主役+ゲート説明は補足・Biome=前後を同視野比較 + 欠陥: コード行が枠右端で途切れ）。
- 証跡: design-round-13 archive・push（J `9d29ae97` / K `9163a1d7`）。audit-r13 全緑。
- round-14 修正 subagent 2件起動（J=links のみ、K=3ページ）。

### 13.17 design-quality round 14 結果・round-15 修正（2026-12-04 05:50 JST）

round-14 批評（05:33–05:38 JST、J/K の 10 シート）。**J 4/5 PASS、K 3/5 PASS**。J は links の番組表化（REEL 構造）が受理され g03 PASS 到達。

- **J**: 残 THIN 1 — now（主軸/並行/観測の面積・余白差 — 見出しだけでなく構図で階層化）+ portfolio-detail ADEQUATE だが欠陥: 成果キャプチャに Cookie 同意バナーが写り込み（差替/再 crop + 成果箇所を大きく切出し+キャプション）。
- **K**: 残 THIN 3 — contact（6回目: URL=紙面主役・添付案内はその次・掲載記録は一段軽い注記 — 今回は「空白や配置でも流れを伝える」空間要求）、portfolio（開発アーカイブ行レイアウト欠陥: サムネイル列が行高を決め補足文が数文字折返し + detail の成果主図を絞り込み+補足画像にキャプション）、stack（章第一画面=その章の関係/判断を主役に・明細は図版に紐づく参照に — 3回目）。
- 途中の機械検査で K /portfolio に axe link-name×3 + label-content-name-mismatch×14 を検出 → `d13e8a33` で修正（メディアリンクに caption 含有の aria-label）、audit-r14 再実行で全緑。
- 証跡: design-round-14 archive・push（J `7ed86011` / K `b5df3eed`）。
- round-15 修正 subagent 2件起動（J=now+detail 欠陥、K=3ページ）。

### 13.18 design-quality round 15 結果・round-16 修正（2026-12-04 06:25 JST）

round-15 批評（06:10–06:15 JST、J/K の 10 シート）。**J 3/5 PASS、K 2/5 PASS**。レビュアーが毎ラウンド異なるページを掘る反復が続く（PASS↔FIX の振動あり）が、指摘は各ページの具体的構図要求に収束。

- **J**: PASS = g02/g03/g04。残 THIN 2 — activity（r8 STRONG→THIN: 冒頭=代表作1点を主役・観測数/repo一覧は補助・時系列は年月区切り+代表項目に強弱）、stack（r14 PASS→THIN: 冒頭2経路を全編の構成に・章別主役図版の再要求・図の流れだけで全体像）。
- **K**: PASS = g01/g05（stack/tools が PASS 回復）。残 THIN 4 — contact（7回目: 添付案内と掲載記録が「同じ調子の文章ブロック」— 入口/準備/参照を配置と余白で区別）、links（外部3群の差別化構成・列揃え維持・スクロール中の群識別）、now（冒頭見開きで「いま何に取り組んでいるか」・GitHub記録は密度を上げ従属化）、portfolio+detail（灰色 placeholder 枠の欠陥: url=null 作品に exhibit figure を mount している + 大型図版は代表作に絞る + detail の図版役割分化）。
- 証跡: design-round-15 archive・push（J `5b395c27` / K `ea678978`）。audit-r15 全緑。
- round-16 修正 subagent 2件起動（J=2ページ、K=4ページ）。

### 13.19 design-quality round 16 結果・round-17 修正（2026-12-04 07:10 JST）

round-16 批評（06:52–06:58 JST）。**J 3/5 PASS（g01/g02/g03）、K 2/5 PASS（g03/g05）**。

- **J**: 残 THIN 2 — now（焦点→名付けプロジェクトの連続構成・GitHub 章は期間/新しさを冒頭一目・シーン帯を本文密度にも反映 — 3回目）、stack（章幕内でも図が背骨になる構成・仕様台帳は図の参照情報に — 4回目、act band 導入後も「図版と台帳の反復」が残る）。
- **K**: 残 THIN 4 — contact（8回目: 添付記入票が hero を支配し窓口運用資料に見える — 受付票として宛先主役+添付を従属に）、commission（r15 PASS→THIN: 依頼範囲の強弱・見積準備欄を工程「見積もり」直下/罫線接続に）、now（2つ目の焦点 AI agent が灰色文字面のまま — 成果物/断片/進捗図を主役に）、portfolio+dotfiles（灰色大判枠が r16 修正後も残存 — exhibit 経路の url=null フォールバック未完了の疑い + dotfiles 円弧が本文/数値列を横断）。
- 証跡: design-round-16 archive・push（J `63715596` / K `0a7aae63`）。audit-r16 全緑。
- round-17 修正 subagent 2件起動。

### 13.20 design-quality round 17 結果・round-18 修正（2026-12-04 07:55 JST）

round-17 批評（07:31–07:36 JST）。**J 2/5 PASS（g02/g05）、K 2/5 PASS（g01/g05）**。両案とも PASS 数は頭打ちだが、残 THIN は各ページの具体的構図要求に収束し続けている。

- **J**: 残 THIN 3 — activity（2回目: 冒頭でページ名/代表作/集計パネルが細い列に分かれ代表作画面が小さい — 代表作を主役に）、index 中盤（サイト案内→お問い合わせの縦の流れを再構成: 広告は挿入枠として視覚的に隔離、サイト状態は概要先読み）、portfolio-detail（実装図と成果画面を各章の第一視認に — 成果キャプチャにナビ/余白が写り込み作品の焦点が弱い、3回目）。
- **K**: 残 THIN 4 — contact（9回目: GitHub URL は主役だが前後の文章列が紙面を支配 — 冒頭で連絡先+送信前確認を一まとまりに）、links（索引↔本文の同一記号・番号配置 + DEFECT: グループ索引の件数「3 件」が数字と「件」に分かれて縦折返し）、now（焦点+進行段階を近接させ冒頭一まとまりに・下段は更新の新しさで行の強弱）、portfolio+dotfiles（r16/17 の url=null フィルタ後も灰色大判枠が残存 — exhibit 経路の別コンポーネント疑い、DOM 実調査を指示）。
- 証跡: design-round-17 archive・push（J `39a816ff` / K `3e2ed78c`）。audit-r17 全緑。
- round-18 修正 subagent 2件起動（J=3ページ、K=4ページ + placeholder DOM 追跡指示）。

### 13.21 design-quality round 18 修正・再批評（2026-12-04 08:10 JST）

round-18 修正 subagent 完了・push 済み。

- **J** `46d5880a`+`b7fc962f`: activity hero を LeadWork 全幅主役化+archive featured row、index 中盤を CUE 04 Intermission 挿入枠に隔離+サイト状態を概要先読み strip 化、portfolio-detail の実装図/注記を章頭並置+成果 frame を 4/1 中央 crop（ナビ/同意バナーを crop 外へ — ピクセル解析で帯域を特定）。
- **K** `8478065b`+`f0e568d7`: contact の GitHub URL を 40px 主役化+添付案内を 3 列チェック rail に、links の件数 nowrap+見出し 3xl 化、now に FocusStageIndex rail+鮮度別行密度、portfolio の **根本原因を特定・修正** — ArchiveSplit の `splitWidth` が不正な Panda sizes token（`26rem`/`16rem` → `max-w` CSS 未生成で plate が 960px 全幅化）し lazy 画像未描画と重なり巨大灰色枠に。token を `24rem`/`20rem` に修正し exhibit figure を eager 化。
- **計測基盤の修正**: `.tmp/capture-fullpage-v2.mjs` に lazy→eager 強制 + `img.decode()` 待機を追加（fullPage screenshot が lazy 画像の decode と競合して灰色 placeholder を撮っていた問題への決定的対策）。
- audit-r18: axe は baseline `tools-color-palette` iframe color-contrast のみ、geometry overflowX=0 全緑。
- round-18 codex 批評（10 シート）実行中 → `reviews-design-r18/`。

### 13.22 design-quality round 18 結果・round-19 修正（2026-12-04 08:20 JST）

round-18 批評（08:10–08:15 JST、J/K の 10 シート）。**J 3/5 PASS（g01/g02/g03 — 過去最高、index の Intermission 隔離が受理）、K 2/5 PASS（g04/g05）**。

- **J**: 残 FIX 2 — now（g04 THIN 4回目: 冒頭を焦点作品+進行案件+直近更新の一画面に・下段は選定プロジェクト=進行比較構成 vs GitHub 観測=時系列一覧の読み方分化）、stack（g05 THIN 5回目: 各幕の主図をページ幅へ — styling=トークン→実画面、component=データの実装→preview→route 流れ、quality-gate=検証→配信の順序、仕様一覧は参照欄へ）。portfolio-detail は ADEQUATE（動機章の密度のみ）。
- **K**: 残 FIX 3 — commission（受付停止カード保持・下段を「何を頼めるか/見積もりまでに何を用意するか」の拾い読み構成・開発/映像に代表成果物各1・見積もりを工程の節目に）、contact（10回目: GitHub リンク=最初の行動、そのすぐそばに用途+添付情報、掲載の記録は独立下段 — r18 の checklist rail でも不足、抜本的単純化を要求）、links（索引+一覧を一つの索引に統合・重複する「リンク一覧」導入を省き右索引を欄外ナビ化）。
- 証跡: design-round-18 archive・push（J `a0c80ccc` / K `9c3d5345`）。audit-r18 全緑（baseline iframe のみ）。
- round-19 修正 subagent 2件起動（J=2ページ+detail polish、K=3ページ）。

### 13.23 design-quality round 19 結果・round-20 修正（2026-12-04 09:05 JST）

round-19 批評（08:52–08:57 JST、J/K の 10 シート）。**J 2/5 PASS（g03/g04 — now が PASS 回復）、K 3/5 PASS（g01/g04/g05 — commission/contact 系が改善）**。

- **J**: 残 FIX 3 — about（THIN: 冒頭の人物像を中盤以降に持続させる — 技術欄が視線を止める、代表作+制作姿勢を一段大きい主場面に・技術は従属化）、dotfiles（THIN: pc-setup vs dotfiles の役割分担を一つの主図に集約 — 現状は説明文頼み）、stack（THIN 6回目: 要求が「冒頭の二つの流れ（request delivery / change ship）を各章の構図に引き継ぐ — runtime=分岐、storage=保存→配信、quality-gate=検証→配信、技術説明は図の近く、版/出典は章末」へ収束）。
- **K**: 残 FIX 2 — contact（11回目: 「送る先」と「送る条件」を冒頭の一構図に — r19 の左右 slip でも送る前確認が離れている、掲載記録は後段参照欄）、links（3回目: 最初の行き先を見出し近くに・4群を配置/余白のまとまりで空間的に区別）。+ dotfiles DEFECT（手描き囲み罫が本文/ボタンに重なり）と index ADEQUATE polish。
- 証跡: design-round-19 archive・push（J `c49979ed` / K `bbbc39d9`）。audit-r19 全緑（baseline iframe のみ）。
- round-20 修正 subagent 2件起動（J=3ページ+opportunistic、K=3ページ+defect）。

### 13.24 design-quality round 20 結果・round-21 修正（2026-12-04 09:40 JST）

round-20 批評（09:27–09:32 JST、J/K の 10 シート）。**J 3/5 PASS（g01/g03/g05 — about と stack がついに PASS）、K 4/5 PASS（g01/g03/g04/g05 — links も PASS、残るは contact のみ）**。

- **J**: 残 FIX 2 — dotfiles（THIN 2回目: pc-setup vs dotfiles の担当範囲を冒頭の一構成図に — 既存ディレクトリツリーを図の一部として使う）、now（THIN 再発: 名付けプロジェクトの主軸/並行/副次を面積と余白で差別化・GitHub 観測は高密度の更新一覧に — 二章を見渡して別種の記録と一目で分かること）。
- **K**: 残 FIX 1 — contact のみ（12回目: GitHub 主リンク+送る条件を「一枚の連絡票」として統合・掲載記録は面/余白で区切った下段参照欄 — 上段で連絡判断が完結する構図）。
- 証跡: design-round-20 archive・push（J `a34894d5` / K `02d17688`）。audit-r20 全緑（baseline iframe のみ）。
- round-21 修正 subagent 2件起動（J=2ページ、K=contact 単頁 — K は全 PASS 目前）。

### 13.25 design-quality round 21 結果・round-22 修正（2026-12-04 10:00 JST）

round-21 批評（09:48–09:54 JST、J/K の 10 シート）。レビュアーのページ別掘り下げが振動（PASS↔FIX の往復）を継続。**J 2/5 PASS（g01/g05）、K 2/5 PASS（g04/g05）**。

- **J**: g02 dotfiles（THIN 3回目: 比較図はあるが文章が細い列に詰まり境界節が左右関係を引き継がない — 図中は短いラベル、境界節で同じ左右関係+代表例対応づけ）、g03 links（THIN 再発: 外部群を訪問目的が先に見えるプログラム構成へ — アカウント=サービス名↔識別名、開発=訪問目的優先）、g04 now（THIN 再発: 冒頭主役を最強の一場面に・一覧の説明反復を削り GitHub 観測は裏付け索引へ）。
- **K**: g01 about（THIN 再発: 代表作と経験の再掲を一作品セクションに統合・画像/担当/技術を一目で・代表作直後の余白再配分）、g02 contact（THIN 13回目: 連絡票の個性はあるが欄が文章行のまま — GitHub 導線と用途を最初のひと目の主役に、送る前注意は余白で一段下げ）、g03 links（THIN 再発: サイト内入口を一まとまり・外部群は名前↔行き先の高速照合密度・群ごとの空間的差異）+ keyboard DEFECT（Option ラベル語中折返し）。
- 証跡: design-round-21 archive・push（J `9deedbdb` / K `69a4b549`）。audit-r21 全緑。
- round-22 修正 subagent 2件起動（J=3ページ、K=4項目）。

### 13.26 design-quality round 22 結果・round-23 修正 + L 再検証（2026-12-04 10:25 JST）

round-22 批評（10:13–10:19 JST）。レビュアーのページ別掘り下げ振動が継続。**J 1/5 PASS（g05 のみ）、K 2/5 PASS（g04/g05）**。

- **J**: commission（THIN 再発: 依頼範囲と対応実績を同一画面のまとまりに — 現状は小さな隣接リスト+大型画像に対応情報なし）、contact（THIN: GitHub カード→確認履歴の視覚的接続・公開中/休止中/記録の重みづけ）、links（THIN 3回目: アカウント=サービス名↔ハンドル対列索引、開発=訪問目的選択 — purpose tag では不十分で列構造自体の差異を要求）、now（THIN 4回目変動: 主軸に画面+最新進展の面積、観測欄は直近変動項目を余白/密度で先に拾える）。
- **K**: about（THIN 2回目: 中盤を代表作+制作判断の主場面に・使用技術を作品の近くへ・残り技術一覧は補足密度へ）、contact（THIN 14回目: 「用件照合→GitHub→送信前確認」の順で読める構成 — 用件をリンク近くに短行、リンクを主動作として独立）、links（THIN 3回目: 分類索引を全ページ見渡し構成に・群を索引対応位置と余白で区切る）。
- 証跡: design-round-22 archive・push（J `8f34fb7c` / K `774d0fed`）。audit-r22 全緑。
- **L の現行状態を再検証**: r9 以降レビュー対象外だった L の full-page capture + 5 シートを再生成し `reviews-design-l-verify/` で codex 批評を実行中（目標の「3案すべて採用検討可能」に現行証跡が必要）。
- round-23 修正 subagent 2件起動（J=4ページ、K=3ページ）。

### 13.27 L 現行状態の design-quality 再検証 — 全シート PASS（2026-12-04 10:30 JST）

r9 で fix loop を抜けた L WORKSHOP FLOOR の現行状態を、round 10–22 と同一プロンプトの codex design-director で再検証（patched capture + 5 シート）。

- **結果: 5/5 シート PASS**（g01–g05）。残存は ADEQUATE 級の polish 注記のみ（contact のカードと案内帯の重み、design-system の斜線領域リズム）— FIX なし。
- 証跡: `1266-proposal-l` `c8db25c7` — `vision-review/design-round-verify/`（5 批評 + README）。
- これで L は「全ページが採用検討可能」の現行証跡を保有。J/K は round-23 修正ループ継続中。

### 13.28 design-quality round 23 結果・round-24 修正（2026-12-04 11:10 JST）

round-23 批評（10:54–11:02 JST、J/K の 10 シート）。**J 2/5 PASS（g03/g04 — links・now が PASS 回復）、K 2/5 PASS（g04/g05）**。

- **J**: commission（THIN 2回目: r23 の scope↔exemplar 対置でも「サービス一覧」に見える — 代表作を大きく・依頼範囲を隣接・非対応項目は短一覧へ）、contact（THIN: 黒い面で repo 名が最強・相談内容の判断材料が細字に埋没 — 「何を相談できるか/ GitHub で開く」を主役に repo 名は宛先へ・確認記録は列位置で結ぶ）、stack（THIN 再発: 工程図を幕の主役に — 配信=リクエスト分岐、検証/本番=変更の通過順序、仕様台帳は要点+参照に絞る）。
- **K**: about（THIN: スキル欄の均一行が中盤を支配 — 代表作+制作判断を軸に再構成・技術一覧は参照密度へ）、contact（THIN 15回目: 第一連絡手段とリンクが最初のひと目で見つかる構成・リンク近くに「どこで何を伝えるか」短文・注意/記録は行動決定後の位置へ）、links（THIN 4回目: サイト内入口を冒頭独立・外部群を用途別まとまり+索引対応位置・右目次の幅/折返し修正）+ index polish（灰色中盤に章切れ目・稼働情報のひとまとめ化）。
- 証跡: design-round-23 archive・push（J `fe380dd6` / K `6ade8144`）。audit-r23 全緑。
- round-24 修正 subagent 2件起動。

### 13.29 design round-24 修正完了・axe 回帰修正・round-24 批評起動（2026-12-04 12:25 JST）

round-24 修正 subagent 2件が完了・push 済み。

- **J** `491a16ea`（/commission を代表作主役構成へ・/contact を番号付きゾーン選択式へ・/stack 各 act band に主役の工程図 — serve=リクエスト分岐、ship=変更進行の番号付き station、spec ledger は要点+per-item disclosure へ）→ 続く axe 回帰を `3364eb81` で修正（下記）。
- **K** `8d3eaad1`（/about skills を anchor-work plate + disclosure register へ・/contact を宛先→用件→書き添えの field 順へ・/links を SiteEntrances 独立冒頭+sticky rail 拡幅・index の status/sponsored 分離）。
- **axe 回帰（J /stack）**: round-24 で追加した act-band 図の well が `tone="inverse"` 内で `bg.subtle` を使用 — inverse tone では `bg.subtle`→`mono.surface.sunken`（ground の沈み段、inverse ground と極性が逆）だが `text.*`→`mono.ink.inverse` のため、light/dark 両 appearance で fg #f6f6f2 on bg #e0e0da（1.22:1）の color-contrast ×23 nodes が新規発生。tone contract が保証するのは primary operation fill のみで、plate には `bg.canvas`（→`mono.surface.inverse`＝band 自身の色）を使用して hairline border で well を区切る形に修正。/stack axe light/dark とも 0 violations を確認。
- **audit-r24 全緑**: J/K 全 16 route × light/dark — baseline `tools-color-palette` iframe 内 color-contrast のみ（既知許容）、geometry overflowX=0。証跡 commit: J `43523314` / K `a164a139`。
- **sheet 再生成**: J の full-page capture を修正後状態で取り直し `sheets-full/j/` を再構築（K は変更なし）。
- **round-24 批評起動**: `design-batch-r24.sh` — J/K の light g01–g05 計 10 シートを `reviews-design-r24/` へ（12:22 JST 開始、~13 分見込み）。

### 13.30 design-quality round 24 結果・round-25 修正（2026-12-04 12:35 JST）

round-24 批評（12:22–12:33 JST、J/K の light g01–g05 計 10 シート）。

- **J 3/5 PASS（g01/g03/g05）**: 残 FIX — `/contact`（THIN: 黒い案内板内で主リンク・補足・確認が細かい文字の段の積層、どこへ進むかが面の構成から読めない — 用件→宛先→添付→送信前確認→記録の一単位構成を要求）、`/now`（THIN: 主役画面がカード内で小さく情報量が先に目に入る、中盤以降が似た密度の台帳の連続）。
- **K 3/5 PASS（g04/g05 + about/activity は ADEQUATE/STRONG）**: 残 FIX — `/commission`（THIN: 依頼工程が番号付き縦リストのまま、「見積もりに必要な情報」を第3工程の記入欄として視覚的に結び付けるよう要求）、`/contact`（THIN 16回目: GitHub リンクを主役に・受付範囲を近接配置・送信前注意は従属）、`/links`（THIN: 外部群を右索引対応の「棚」として空間的に区別、アカウント群の一覧性、開発/ゲーム境界の分離）+ `/design-system` polish（画像/CLS 節の斜線面を縮め比較例を近接）。
- 証跡: design-round-24 archive・push（J `555c1a21` / K `1fdc29c3`）。audit-r24 全緑（J /stack の act-band contrast 回帰を `3364eb81` で修正済み、§13.29）。
- round-25 修正 subagent 2件起動（J=contact/now の2頁、K=commission/contact/links+design-system polish）。

### 13.31 design-quality round 25 結果・round-26 修正（2026-12-04 13:10 JST）

round-25 批評（12:51–13:03 JST、J/K の light g01–g05 計 10 シート）。**J 1/5 PASS（g05 のみ）、K 2/5 PASS（g04/g05）**。

- **J**: g01 `/about`（THIN 再発: 代表作を中盤主場面に・技術一覧は参照密度・「現在」に再び大きな余白と焦点）、g02 `/contact`（ADEQUATE + 明白な欠陥: 確認履歴で URL が行の左下に落ち GitHub 名/確認状態と縦に分離 → 同一行上端揃え）+ `/design-system`（STRONG、CLS 斜線面のリズム間延びは minor）、g03 `/links`（THIN 再発: 「開発」が全幅縦繰り返しで俯瞰不能 → 用途別の段組み/横見比べ）、g04 `/now`（THIN 再発: 冒頭が my-web-2026 完成画面=作品紹介に寄り「いま進めていること」が主役でない、名付け PJ の優先度と GitHub 観測の新しさをレイアウトから識別せよ）。
- **K**: g01 `/commission`（THIN 再発: 開発/映像の代表成果物を列の主役に・6工程をひと続きの流れとして先に・見積もり情報は第3段階の参照欄）、g02 `/contact`（THIN 再発: 何を連絡できるか→どこへ→公開前確認が一目で追える構図、リンクすぐそばに連絡可能内容）、g03 `/links`（THIN 再発: 右索引と本文を下段まで一つの紙面に、開発/ゲーム境界の余白、リンク名と行き先の位置揃え）。
- 証跡: design-round-25 archive・push（J `050e3ace` / K `ea8df769`）。audit-r25 全緑（baseline iframe のみ）。
- round-26 修正 subagent 2件起動（J=about/contact-record/links/now、K=commission/contact/links）。
- 傾向: 同一ページが観点を変えて繰り返し THIN に戻る（contact は J/K とも複数回）。要求は各回より具体化しており収束方向だが、ページ単位の構造再設計が各ラウンドで別角度から要求される状態。

### 13.32 design-quality round 26 結果・round-27 修正（2026-12-04 13:55 JST）

round-26 批評（13:44–13:51 JST、J/K の light g01–g05 計 10 シート）。**J 3/5 PASS（g03/g04/g05 — links/now/stack+tools が PASS 回復）、K 4/5 PASS（g01/g03/g04/g05 — commission/links 含め4面が PASS）**。

- **J**: g01 `/activity`（冒頭導入が細長く右の代表作に説明が重なり主役曖昧 → 導入を短く代表作を主役に・集計は下で受ける）+ `/commission`（THIN: 受付休止を冒頭で最強に・実績は再開時の見本として・依頼の流れと相談前準備を工程順序/一覧性が一目で伝わる構図へ）、g02 `/contact`（THIN 再発: 黒い案内板上部で主窓口と「何を相談できるか」をひとまとまりに・押せる入口を余白と文字サイズで際立たせる・確認履歴は対応状況優先の配置）。
- **K**: g02 `/contact` のみ（THIN 再発・17回目前後: 用件一覧と主導線を隣接・リンクは「GitHubで相談する」型の行動が分かる短文言・URL/送信前確認/掲載記録は主導線の下へ）。
- 証跡: design-round-26 archive・push（J `e9774aa4` / K `7216dabb`）。audit-r26 全緑（baseline iframe のみ）。
- round-27 修正 subagent 2件起動（J=activity/commission/contact、K=contact 単頁 — K は contact だけが残る）。
- 傾向: J は links/now が PASS 定着。K は commission/links が PASS 定着し contact のみ残留 — contact が両案で最も収束しにくい頁。

### 13.33 design-quality round 27 結果・round-28 修正（2026-12-04 14:15 JST）

round-27 批評（14:04–14:09 JST、J/K の light g01–g05 計 10 シート）。レビュアーの頁別振動が再燃。**J 2/5 PASS（g01/g03）、K 2/5 PASS（g03/g05）**。

- **J**: g02 `/contact`（THIN 再発 + 欠陥: 確認履歴で GitHub リンクが行の下端に落下 → リンク・結果・経過日数の上端揃え、上段と履歴で同一窓口名を明示し連絡先→確認根拠を一続きに）、g04 `/portfolio-detail`（THIN 再発: 動機/実装が小図+広い余白段の連続、実画面が成果でようやく戻る → 実装図と公開画面を同一ラベルで結ぶ連続構図）、g05 `/stack`（ADEQUATE + `/tools` THIN: 冒頭の大小差を一覧にも — 用途群のまとまり・代表作は大きく他は短く比較・サムネイル切り出し）。
- **K**: g01 `/about`（THIN 再発: 興味→技術→作品のつながりを紙面上に — 代表作画像を軸に使用技術と制作動機を同じ視野へ）、g02 `/contact`（THIN ~18回目: 「GitHubで相談する」を見出し直下の最強操作に・用件を隣接・送信前確認は主リンク添えの注記・見出し→連絡先→確認の視線順）、g04 `/now`（THIN: 冒頭で進行中一件の制作画面を主図版に・状態/最終更新/直近活動を図版のそばに・名付けPJは状態別まとまり・GitHub観測は簡潔行に）。
- 証跡: design-round-27 archive・push（J/K）。audit-r27 全緑（J `/commission` の inverse Panel 内 neutral Badge 3件を accent tone へ修正 `ce4646bb` — 同型の inverse plate contrast trap の3度目の出現）。
- round-28 修正 subagent 2件起動（J=contact/portfolio-detail/tools+stack polish、K=about/contact/now）。

### 13.34 design-quality round 28 結果 — K 全シート PASS 達成・J 残2頁（2026-12-04 14:40 JST）

round-28 批評（14:28–14:35 JST、J/K の light g01–g05 計 10 シート）。**K 5/5 PASS — 全シート揃って PASS に到達**（commission/contact/links/about/now の長期 FIX 頁が全て解消）。**J 3/5 PASS（g01/g03/g05）**。

- **J**: g02 `/projects/dotfiles`（THIN: 冒頭の関係図が本文脇の小補足に留まり、pc-setup=OS初期化/パッケージ導入 vs dotfiles=HOME配下設定を左右の面/配置で一目に・代表的設定例へ接続・README/出典は詳細確認位置へ）、g04 `/portfolio-detail`（THIN 再発 + 欠陥: 実装図の右矢印の先に接続先が見えず説明欄が狭く語句折返し → 動機=旧サイトとの画面比較、実装=公開ページ/外部HTTPがWorkerのどこで分岐するか一枚の接続図、成果=全幅実画面で設計判断の該当箇所を指し示す3場面の連続構図）。
- 証跡: design-round-28 archive・push（J/K）。audit-r28 全緑（baseline iframe のみ）。
- **K は現行 sheet set で PASS 確定**。round-29 は J の残2頁のみ修正し、レビューは J 5シートに絞る（quota 節約）。
- round-29 修正 subagent 1件起動（J=dotfiles/portfolio-detail）。

### 13.35 design-quality round 29 結果・round-30 修正（2026-12-04 15:10 JST）

round-29 批評（15:03–15:06 JST、J の light g01–g05 のみ — K は r28 で全 PASS 確定のため対象外）。**J 4/5 PASS（g01/g03/g04/g05）**。

- **J**: g02 `/contact` のみ THIN 再発（~20回目: 「黒いパネルの大半は説明文で GitHub ボタンが埋もれ気味、確認履歴が別資料に見え連絡先と根拠を視線で結びにくい」）。dotfiles は ADEQUATE へ回復、portfolio-detail も ADEQUATE（前回の THIN 解消）。
- **欠陥修正**: portfolio-detail 成果章の evidence marker 3個が全て左上隅で半分見切れ — 原因は Panda `css()` 内の `left:'32%'` 等のパーセント値がルール無しクラス名を生成する既知の罠（PageSection が記録するものと同型）。inline `style` へ移し `c286418a` で修正・実測で全ピン正常位置を確認。
- 証跡: design-round-29 archive・push（J `7731e827`、k は reviews 無しで skip）。audit-r29 全緑（baseline iframe のみ、J `9e69c13c`）。
- round-30 修正 subagent 1件起動（J=contact 単頁 — これまでの構造追加ではなく分量の抜本的削減と panel→ledger の視覚的接続を要求）。

### 13.36 design-quality round 30 結果・round-31 修正（2026-12-04 15:40 JST）

round-30 批評（15:30–15:32 JST、J の light g01–g05 のみ）。**J 4/5 PASS（g01/g03/g04/g05）**。

- **J**: g02 FIX — ただし全3頁が ADEQUATE/STRONG で THIN 消滅。`/contact` は ADEQUATE へ昇格（r30 の抜本的比例修正が受理: 全幅「GitHubで開く」+ 用件を直上のラベル文脈に）。残るは polish 級の差別化要求: contact=黒面内で補足/運用情報を余白・明度差で一段下げ確認履歴への視線誘導、design-system=後半の比較章に比較単位の区切りと見本側への幅、dotfiles=冒頭図を概観として使い境界節では「pc-setup→dotfiles へ何が引き継がれるか」を一段進んだ図に（現状は冒頭とほぼ同じ関係を同じ見せ方で反復）。
- 証跡: design-round-30 archive・push（J）。audit-r30 全緑（baseline iframe のみ、J `1aa3a459`）。
- round-31 修正 subagent 1件起動（J=g02 の3頁 polish）。

### 13.37 design-quality round 31 結果 — J 全シート PASS・3案収束（2026-12-04 16:00 JST）

round-31 批評（15:49–15:52 JST、J の light g01–g05 のみ）。**J 5/5 PASS — 全シート揃って PASS に到達**。

- **J**: r30 の polish 要求3件を全て解消 — `/contact` は ticket 単位の focus object 化+`mono.ink.disabled` による inverse plate 内の階層差（inverse rebind が muted/secondary を同一 plate ink に潰す制約の中で唯一の輝度差を持つ role を使用）、`/design-system` は CJK/Table-code 章を full-measure showcase + per-comparison 区切りへ、`/projects/dotfiles` は冒頭 BoundaryMap=概観のまま境界節を `BoundaryHandoff`（pc-setup が残すもの→dotfiles の bootstrap 手順）へ差し替え。
- **収束状態**: J `3bf87830`（fix `c14addb9` + archive）、K `46b8b861`（r28 で全 PASS）、L `c8db25c7`（§13.27 で全 PASS）— **3案すべてが現行 sheet set で PASS**。design-quality loop は収束。
- 証跡: design-round-31 archive・push（J `3bf87830`）。audit-r31 全緑（baseline iframe のみ、J `36564d86`）。
- 残件: 採択判断は owner。最終証跡の集約（progress.md / evidence.md の round-31 反映）と Issue #1266 最終更新が残る。`mono.ink.disabled` の inverse plate 転用は code comment に記録済み（semantic stretch の可能性を reviewer が指摘する場合の検討材料）。

### 13.38 最終証跡の集約と owner 提示準備（2026-12-04 夕方）

§13.37 の残件を処理した。

- **owner 閲覧可能な最終シートの commit**: design-quality ループで PASS した
  full-page 5シートを各案の最終ラウンドディレクトリ `sheets/` に commit
  （J `e71e74b7`+docs → head `fa125104`、K `cef52d25`+docs → head
  `db71557b`、L `1b77130c`+docs → head `b1c3e70f`。全て origin push 済み）。
  これにより「ローカル .tmp のみ不可」（§6）に対し、判定根拠となった
  画像そのものが GitHub 上で閲覧可能になった。
- **各案 progress.md / evidence.md の最終状態反映**: design-round 履歴の
  集約・最終 head・機械検査状態・初代 batch との区別（§12.1）を記録。
- **比較資料の更新**: `docs/visual/proposals-v2-comparison-2026.md` を
  最終 head・AC-01〜09 対応表・未実施項目（mobile/dark 最終 full-page、
  動的ルート全 slug 目視、全 route RM 動画）へ更新（`dd68de24`）。
- **Issue #1266 への最終報告**: head・証跡リンク・未実施項目を
  コメントとして投稿。
- Goal の終了条件「3案すべてを比較選択できる状態での提示」は
  上記により充足。採択・統合・公開は owner の別判断。

### 13.39 最終 head での全状態キャプチャ完備（2026-12-04 夜）

§13.38 で記録した未実施項目のうち、mobile/dark の最終状態静止画と
reduced-motion first-view を解消した。

- dev server（`pnpm dev`）は SSR stream が 120s lifetime を超えて
  wedge する既知問題を再現したため、§11.1 と同じ `vite preview`
  （production build）を撮影基盤に採用。3 worktree で `pnpm build`
  → `vite preview --port 302{1,2,3}`。
- `.tmp/capture-v2-one.mjs <j|k|l> all` で 15 route × desktop/mobile ×
  light/dark × firstview+full-page を最終 head で再撮影
  （各案60 state records、全 HTTP 200、FAIL なし）。`rm` mode で
  reduced-motion first-view も同条件で取得（各案60 records）。
- owner 閲覧用に `.tmp/build-sheets-v2all.mjs` で 4 state × 5 group
  の full-page contact sheet を生成し JPEG q84 で各案20枚を
  `docs/visual/proposals/<name>/captures/final-v2/` に commit
  （J `1855412f` / K `3b8a7bd0` / L `c48154ff`、全て push 済み）。
  manifest は `img/v2/<name>/{capture,reduced-motion}-manifest.json`。
- 残る未実施: 動的ルート全 slug の個別目視、全 route の RM 動画、
  firstview 個別 PNG の GitHub commit（sheet に集約、manifest で
  再現可能）。比較資料・Issue #1266 コメントを更新済み。

### 13.40 first-view sheet の追加 commit（2026-12-04 夜・続き）

`captures-v2-all` の firstview PNG からも contact sheet を生成し、
各案12枚（4 state × 3 group of 6 routes）を `captures/final-v2/` に
追加 commit。最終 head: J `e768bbcd` / K `0a22eedf` / L `b85a75d7`
（全て push 済み）。これで firstview/full × desktop/mobile ×
light/dark の全状態が sheet 経由で GitHub 上から閲覧可能。

## 14. 第3次差し戻しと制作工程の改訂（2026-12-04, owner 指示）

### 14.1 差し戻し内容

- J/K/L の証跡（全ルート実装・監査・全状態キャプチャ・PASS 記録）は
  **保持するが未受入**。§13.37/§13.40 の「3案収束」記録はレビューループの
  収束であり、owner のデザイン受入ではなかった — この区別を明記する。
- 差し戻しの本質: Web 実装（route composition・semantic hooks・
  コンポーネント実装）を先に作り、批評で欠陥を潰す工程では、
  テキスト主体の画面に語彙を被せる結果に留まる。**グラフィック・
  キャラクター・空間・モーションの制作が Web 実装に先行していない**。
- 対応: 追加監査・追加キャプチャ・検証ラウンドの増量で代替しない。
  制作工程そのものを改訂する。

### 14.2 改訂後の制作工程（art-first）

各案について、Web 実装の変更に先立ち、以下の **art pack** を制作する:

1. **Key visual / art direction board** — その案の世界観を一枚の
   画として成立させるキーグラフィック。実装コードではなく
   グラフィック制作物（SVG/ラスター合成・タイポグラフィ・色面・
   質感）として作り、ページの第一印象の到達点を先に固定する。
2. **Character sheet** — SiteMark/Melty のポーズ・表情・状態の
   系列。各案の体験の中での役割（光源/調査員/作業場の常駐者等）に
   沿った演技設計を、実装前に絵として確定する。
3. **Spatial study** — 主要ページ（index/portfolio/detail/about
   等）の空間構成を、実装ではなく設計図・模型として制作。
   グラフィック・素材・視線誘導・前中後景の関係を絵で決める。
4. **Motion study** — スクロール/ホバー/遷移の時間的演出を、
   実装前にモーションラフ（フレーム連続または短いループ動画）
   として制作し、動きの意図を絵と時間で確認する。

工程: art pack 制作 → 視覚入力可能な批評（codex exec 等、§7 の
制約内）で「デザイン作品としての完成度」を評価 → 欠陥は art pack
レベルで修正 → **art pack が採用検討可能な品質に達してから**
Web 実装へ反映する。art pack を通過しない案の実装差分は行わない。

- スキル: aude-skills は最新正式版 **v0.15.3**（2026-12-03 release、
  lock は v0.14.1 — 差分は resource-efficiency skill 追加・debug
  execution 方針・Markdown 参照標準化であり設計工程への影響なし。
  記録のみ、強制 update はしない）。design-skills **v0.7.1** が
  最新正式版で適用済み。
- 証跡保持: J/K/L の現行実装・監査・キャプチャ・PASS 記録は
  `1266-proposal-{j,k,l}` の現行 head に保持し、art-first 工程の
  結果は同 branch 上の `docs/visual/proposals/<name>/art/` 以下に
  記録する。既存 head を reset しない。
- Proof は既存 AC-01〜AC-09 のまま変更しない。art pack は AC-03
  （素材・キャラクターの意図）と AC-08（比較資料・独立評価）の
  一部を先行して満たすものであり、AC の追加・緩和は行わない。
- 既存の検証資産（capture/audit/interaction パイプライン）は
  art pack のレンダリング・記録に再利用する。監査の追加を
  art pack の代替にしない。

### 14.3 art pack の受入条件（暫定・初回適用後に見直し可）

- 各案につき key visual 1枚以上、character sheet 1式、spatial study
  主要3面以上、motion study 主要経路1本以上を Git に commit し、
  原寸で閲覧可能であること。
- codex exec（または同等の視覚入力可能な批評）による評価を
  art pack 単位で実施し、verdict と対応を `art/` 以下に記録する。
- 「テキスト主体の画面へのテーマ装飾」ではなく、各ページの目的から
  導かれたグラフィック・素材・空間・動きであること（§12.1 と同じ
  基準を art 段階に前倒し適用）。


## 15. 情報設計の確定を優先する — 2026-12-05 再評価

### 15.1 現行制作に対する判定と優先順位

第14節の art-first は表現制作の手段であり、それ自体を Goal としない。今回の 31 board 全 FIX を個別の crop・shadow・silhouette・variant の消化問題として扱わない。上位の情報設計が未確定のままボードを増やす工程を停止する。既存 AC-01〜09、3案の提示、権限・公開境界は維持する。本節は §14 の作業順序に優先する。

実画像のレビュー根拠:
- J [spatial-portfolio-light](https://github.com/rebuildup/my-web-2026/blob/79670cdc/docs/visual/proposals/screening-room/art-first/spatial-portfolio-light.png): my-web-2026/tools/about/index/home を上映対象とする。作品とナビゲーションの混同。既存ページの切り抜きにより情報のない crop を生産。
- K [portfolio-spread](https://github.com/rebuildup/my-web-2026/blob/a8690638/docs/visual/proposals/field-notes/art-first/k-spatial-portfolio-spread.png): 左列の作品・設定・機能・関心の混在、右図版は旧 Portfolio の画面。選択対象と図版の対応関係がない。
- L [mobile index](https://github.com/rebuildup/my-web-2026/blob/1cc6cb33/docs/visual/proposals/workshop-floor/art-first/l-spatial-index-mobile.png) / [mobile portfolio](https://github.com/rebuildup/my-web-2026/blob/1cc6cb33/docs/visual/proposals/workshop-floor/art-first/l-spatial-portfolio-mobile.png): About/Tools/Index 等を部品として並べる。制作物の鑑賞・探索に寄与しない。
- K [character](https://github.com/rebuildup/my-web-2026/blob/a8690638/docs/visual/proposals/field-notes/art-first/k-character-sheet-small.png) / L [character](https://github.com/rebuildup/my-web-2026/blob/1cc6cb33/docs/visual/proposals/workshop-floor/art-first/l-character-sheet-small.png): 既存黄色の SiteMark と輪郭・顔・色・身体構造が大きく異なる造形。現存ブランド資産との関係を確認せず、新キャラを Melty として確定しない。

### 15.2 全案に共通する情報の正本

就活の閲覧者が「誰か」「何が作れるか」「本人は何を担当したか」「どこで実物・根拠を確認できるか」「現在何をしているか」「どう連絡するか」を知るためのサイト。本人の開発・映像・デザインの能力を実績から伝え、一般訪問者にも作品・ツールを発見/利用できる導線を保つ。採用向けの主経路は Home → 代表作 → 作品詳細/実物・根拠 → About/Contact。ツール利用者は Tools → 起動へ直行可能。入口・現在地・戻り方を保持。

情報の種類を混同しない:
- person / identity（本人、役割、所属等の確認済み事実）
- work（制作物。ID、媒体、日付、本人の担当、実物、実績/成果、公開・出典、詳細へのリンク）
- capability（能力・技術。work や activity への根拠）
- activity（進行中/公開/更新/観測等の事実。宣言・実測・履歴の区別）
- tool（利用可能な機能、用途、操作開始先）
- navigation（ページ・URL・閲覧の次の行動）
- service/contact（受付状態、可能な相談、連絡先、必要情報）
- site operations（運用状態、広告、同意、公開管理等。主要内容と区別）
- brand / decorative asset（サイトのアイデンティティと視覚表現。制作実績を代替しない）

既存 loader・データ・実素材から候補ごとに同じ editorial content set を選定し、根拠となる slug / asset / source / rights / actual role を記録する。3案ごとに異なる分類・優先順位や架空実績で独自性を作らない。全件データは維持しつつ、代表作は見栄えだけでなく能力の補完性・本人の寄与・実物確認可能性で選ぶ。具体的な候補: MultiSlicer/Aulymo 等の AE ツール、MV/REEL 等の映像、宇部高専祭の Web/グラフィック、開発ツール/ソフトウェア。採用する作品と素材の実在・本人の役割・権利を現行データで検証して確定し、不明は主張しない。my-web-2026 自身は制作実績として選定可能だが、サイト内の About/Tools/Portfolio/Index のスクリーンショットを代表作品の代用品にしない。

### 15.3 ページ責務と情報順序（全案共通の決定）

| 面 | 主情報・優先順位 | 主たる視覚素材 / 操作 | 従属情報 |
| --- | --- | --- | --- |
| Home | 本人と制作能力 → 代表作 → 現在の注力 → 次の行動 | 本人のアイコン・実作品の映像/製品/グラフィックを編集した KV、代表作詳細への直接導線 | 長文自己紹介、全件一覧、サイト状態、広告、内部実装説明 |
| Portfolio | 代表作を鑑賞 → 全作品を目的別に探索 | 実際の作品素材、媒体に合ったプレビュー、分類・検索・詳細 | 一覧の総数、履歴、説明文、運用状態 |
| Work detail | 作品の実物と本人の担当 → 課題/判断 → 実装・制作 → 結果/リンク | 映像再生、UI実画面、効果比較、関連する設計図や制作過程 | 一般的説明、タグ、補助メタ |
| About | 人物像と専門性 → 制作活動での裏付け → 経歴・志向 | 代表作と能力の対応、本人のブランド素材、実績への導線 | ハンドルの説明、詳細プロフィール/履歴 |
| Now | いま何に取り組むか → 状態/更新 → ほかの活動 | 実際の進行中の成果や作業画面、確認可能な活動 | 過去実績・全リポジトリの羅列 |
| Stack | 何を何のために使えるか → 技術同士の関係 → 実績根拠 | 実プロジェクトの技術構造/使用例、関連作品 | 技術名の全件リスト |
| Activity | 何をどの時点で公開・更新したか → 重要な変化 → 履歴 | 実データの時系列、作品/リリースへのリンク。測定対象と単位を明示 | 管理指標、取得方式の内部説明 |
| Tools | ツールの用途と操作開始 → 必要に応じ使い方 | 実UI/入力と結果、起動導線 | ツール数・配信方式、詳細説明 |
| Tools detail | ツールそのもの | 実操作を最優先。iframe の描画完了を確認 | 装飾、余分な chrome |
| Keyboard | 配列・操作・利用理由 | 実配列図、キー位置と機能の対応、操作 | 設定の詳細 |
| Dotfiles | 開発環境がどう構成され、何が再現できるか | 実画面/設定・構造と導入へのリンク | 全設定の羅列 |
| Contact | 連絡手段・相談できる内容 → 必要な注意 | 利用可能な実際の連絡先を first-view の主要操作に | 確認記録・運用上の詳細 |
| Links | どこに何があるか | 用途別の実リンク | 説明や検証履歴 |
| Commission | 現在の受付状態 → 依頼範囲・実績 → 相談方法 | 実成果物と対応範囲・必要な次の行動 | 工程詳細、参考情報 |
| Design System | 実際の候補に適用される設計体系 | 色、組版、グラフィック、操作・モーションの見本 | 技術内部仕様、長い検証記録 |

順位は意味の優先順位であり、均一な見出し・セクション順・カード構成を強制しない。機能維持と情報を主役にすることは別。Home と About/Now/Portfolio 等で同じ情報を繰り返し表示せず、入口では要約・誘導、詳細面では掘り下げる。公共ページで設計・検証の内部用語を閲覧者への説明に持ち込まない。

### 15.4 表現への変換と次の作業

先に shared editorial map（既存 Spec の該当箇所を更新し一元化）として、各ページの対象・目的・主張・具体的情報 ID・素材 ID・対応根拠・主要操作・従属/遷移先を決める。Home/Portfolio/detail/Now を最初に確定し、Contact のような薄いページは目的を超えた情報を追加しない。既存の良い機能・構成を無意味に作り直さない。

3案の違いはこの情報を伝える構図と体験の違いとする。J なら実際の映像/エフェクト/操作を上映、K なら成果と課題・判断・図版の関係を観察記録として提示、L なら制作対象・ツール・過程・結果の物理的関係を構図にする。これらは現案を維持する場合の意味上の基準であり、比喩に合わないページまで劇場・標本・紙片に見せる必要はない。既存案を変更してもよい。3案共通の情報設計は独立性不足とみなさない。独立性は視覚・空間・操作・時間的表現の実質差によって評価する。

既存ボードを機械的に修正・派生させる前に、各図版が実際に何を伝えるのかを特定する。適切な作品素材は完成したサイト画面のスクリーンショットではなく、対象作品そのものから取る（例: エフェクト前後・タイポモーション・MVフレーム・製品UI・高専祭グラフィック）。サイト自身の作品詳細での実画面使用は例外として有効。キャラクターは既存 SiteMark/Melty の同一性を保った行動設計とし、確認されていない別キャラ化は行わない。既存 pet とブランドマークが異なる資産ならその関係も明示する。

今ある board は研究資産として残す。まず実コンテンツを確定した Home→Portfolio→代表作詳細の一続きの体験を3案で設計/制作し、各案で同じ内容をどのように理解・鑑賞・探索できるか実画面で比較する。目的のないサムネイル枠や架空のラベル、ダミー年/値、意味のない crop を排除。画面の確認はまず意味・優先順位・視覚素材と主張の対応・操作の成立、その後に造形の品質を評価する。shadow・crop・variant の反復は主情報と構図が成立したものの局所調整として行う。レビューの FIX/PASS は観測結果であり Goal を置換しない。全ルート/全状態の新規証跡を中間制作ごとに要求せず、既存証跡を再利用し候補確定時に既存 §6/AC の必要証拠を集約する。新規 AC・新しい全件レビュー工程は追加しない。

### 15.5 実装状態の記録 — 2026-12-05

§15.4 の「実コンテンツを確定した Home→Portfolio→代表作詳細」の最初の実装状態として、3案とも同じ editorial canon を配線した。canon は `CANON_LEAD_WORKS` = `multislicer` → `kosen-fes-2025` → `seishun` の順で、各案の `src/editorial/{screening,field-notes,workshop}/canon.ts` と `src/routes/portfolio/lead-works.ts` が同じ選定・順序・コピー・fallback 素材（`public/proposals/canon/`）を使う。公開 selection の行が解決できない場合でも canon 自身の committed material で plate を出し、作品詳細では canon の先頭 action を primary action として出す。

- J `1266-proposal-j` `8954c88e`: Home の lead stage / support works、`/portfolio` の `ScreeningExplorer`、detail の primary action、smoke の h1 期待を canon headline に更新。
- K `1266-proposal-k` `e8ae8538`: Home の field-log spread（先頭2作）と more-work band（3作目）、`/portfolio` の `FieldNotesBrowser`、detail の primary action を配線。
- L `1266-proposal-l` `6526c3c3`: Home の workshop lead works、`/portfolio` の `WorkshopBrowser`、detail の primary action を配線。

検証: 3案とも `pnpm typecheck`、変更ファイルへの `pnpm exec biome check`、`git diff --check` は通過。`pnpm validate:fast` は各 worktree で `format:check` に到達したが、今回の差分ではない既存の未整形 tracked artefact（例: `consent-shot.local.mjs`、`docs/visual/proposals/**` の生成 JSON/HTML）で停止したため、全 gate 完走は未確認。AC-01〜09 の達成や候補比較の完了を意味しない。次は §15.4 の shared editorial map を Home/Portfolio/detail/Now へ拡張し、同じ canon 内容を各案の構図・操作・時間表現へ落とす。


### 15.6 §15 再制作の完遂・独立視覚レビュー・AC-01〜09 集約（2026-12-10）

§15.1〜§15.5 の方針に基づき、31 ボードの個別修正と残り variant 制作を停止したまま、確定した共通情報設計（`MultiSlicer` → `宇部高専祭ウェブサイト2025` → `青春コンプレックス`）と作品固有素材対応のうえで、J（SCREENING ROOM）・K（FIELD NOTES）・L（WORKSHOP FLOOR）の 3 案を実 Web 実装として全面再制作し、AC-01〜09 の必要証拠を集約した。

- **共通正本ロック**: 3 ブランチの `src/editorial/{screening,field-notes,workshop}/canon.ts` および `src/routes/portfolio/lead-works.ts` を同一仕様へ揃え、サイト画面スクリーンショットによる代表作代用を廃止。`MultiSlicer` の実装模式図（`slicing-model.svg`）には「実装の模式図 — プラグインの実行結果ではありません」の誠実ラベルを全案で明記し、ADR-0019 `PortfolioEvidenceNotice` を維持した。
- **3 案の構造再制作**:
  - **J (`1266-proposal-j`)**: 暗色シネマステージ（Home・Portfolio・Detail・Now・About）、上段スクリーン＋下段 3 連スプロケットフィルムリール（`REEL 01`〜`03`）、`Projectorist` クリップ枠修正、Dark mode 反転不具合（`ScreeningMasthead` / `SceneBreak` / `/contact`）解消。
  - **K (`1266-proposal-k`)**: クリーム方眼紙＋コバルト `#1d4ed8` CTA、Home 見開き（`FIG.01`+`FIG.02`+`NOTE.01 FIELD COLOPHON`）、`/portfolio` 左縦台帳＋右標本シート、Mobile `/portfolio/multislicer` のタイトル・3 CTA 先頭化、`/now` モバイル横はみ出し解消、`PortfolioArchive` の `link-name` 修正。
  - **L (`1266-proposal-l`)**: `WorkshopStage` 3 深度パララックス上に代表 3 作品すべてを 1440×900 ファーストビューへ配置（水平継ぎ目線・二重 Melty・6 コマスプライト漏れ解消）、`/portfolio` 上部作業票ピル切替＋傾斜プレート、`/now` の灰色 `"NO COVER PUBLISHED"` 箱廃止・1.75fr:1fr カッティングマット・`captionFlush`・日付折り返し解消、`/about` テープずれ・`label-content-name-mismatch` 解消、Mobile `/portfolio/multislicer` の `JobTicket` 先頭化。
- **決定論監査（AC-05〜AC-07）**: 3 案とも `typecheck` / `architecture:check` / `log:redaction:check` / `biome check`（変更ファイル）/ `vitest` / `vite build` 通過。18 ルート × Light/Dark の `axe-core`（計 108 件）で **違反 0 件**、18 ルート × Desktop/Mobile のジオメトリ監査（計 108 件）で **横はみ出し 0 件・破損 eager 画像 0 件・生 epoch-ms 0 件**。初回同意・Portfolio 3/3 同期切替・Detail 遷移・`reduced-motion` 全通過、Home CLS ≤ 0.0007。
- **実サイト動画・原寸静止画・比較シート（AC-05 / AC-06 / AC-08）**:
  - 各案 4 本の実サイト MP4 動画（`home-scroll-reverse`, `portfolio-journey`, `mobile-journey`, `home-reduced-motion`）を `img/proposals/<name>/video-s15/` へ保存。
  - 各案 28 枚の原寸 PNG（主要 7 面 × Desktop/Mobile × Light/Dark）を `docs/visual/proposals/<name>/captures/s15-final/` へ保存。
  - 3 案横並び比較コンタクトシート 10 枚を `docs/visual/comparison/{desktop,mobile}/` へ生成。
- **独立ビジュアルレビュー（AC-08）**: 外部 `codex exec` が利用上限のため、Goal §7 に従い実装文脈を持たない独立視覚レビュアーによる冷徹批評を 2 段階実施。Pass A（中間 22 枚）の指摘を全面修正後、最終ビルドに対する Pass B で検出された `[defect]` 4 件（J Dark 反転・K Mobile Detail 順・L Mobile Detail 順・L Desktop `/now` 折り返し）をすべて修正し、Pass B-2 → Pass B-3 にて **`ALL 3 PASS`** を取得（記録: `docs/visual/comparison/reviews/pass-{a,b}.md`）。
- **比較資料更新**: `docs/visual/proposals-v2-comparison-2026.md` に §15 再制作版の構造比較・監査一覧・閲覧導線・採択指針・残余事項を追記。
- **v0.22.0 (`c4f10adf`) 追従と最終ヘッド（`guard: no violations`・実 pre-commit フック通過）**:
  - J (`1266-proposal-j`): `022d1e73`（`vitest` 557 PASS・マージ後主要 9 面ライブスモーク + `axe` 0 fails）
  - K (`1266-proposal-k`): `0dd4ba50`（`vitest` 558 PASS・マージ後主要 9 面ライブスモーク + `axe` 0 fails）
  - L (`1266-proposal-l`): `578248bd`（`vitest` 581 PASS・マージ後主要 9 面ライブスモーク + `axe` 0 fails）
  - Goal (`1266-three-design-goal`): 本コミットにて `origin/main` (`v0.22.0`) 追従・比較シート 10 枚・独立レビュー Pass A / B 記録を集約し `origin` へ push。採択・`main` 統合・公開は引き続き owner 判断。
