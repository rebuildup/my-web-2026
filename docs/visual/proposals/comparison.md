# #1266 — G/H/I 採用判断用比較資料

正本 `docs/visual/three-design-proposals-goal-2026.md` §6.6 に基づく比較資料。
視覚品質の最終判定は owner の実見を要する。本資料は実装構造・証跡・運用特性に基づく。
証跡: `img/proposals/{g,h,i}-*/`（first-view / full-page / contact-sheet / video / reduced-motion）、`img/proposals/compare-1266v3/`、`equivalence.md`、`evidence.md`。

## 本質的な違い（構造・時間・空間の3軸）

| 軸 | G Specimen Archive | H Signal Deck | I Companion Garden |
| --- | --- | --- | --- |
| 比喩 | 収蔵庫・標本・目録 | 放送デッキ・番組表・計測 | 庭・小道・観察日誌 |
| hero 構造 | accession label + 標本プレートの二層。copy/来歴と evidence/標本を罫線で分ける | master monitor + program guide。copy/readout と monitor/rail を signal 罫で分ける | meadow/sky + seed packet の二層。copy と packet/rail を dashed container で分ける |
| 見出し | 3px の catalog rule + mono eyebrow。番号・採集票の語彙 | hairline rule + amber mono eyebrow。channel/timecode の語彙 | 罫線を消し、丸い seed marker と leaf eyebrow。field note の語彙 |
| 記録面 | catalog row / specimen tray / ledger。朱・藍・黄土の archive grade | channel row / console panel / program record。signal green・amber・alert | garden bed / packet / field note。coral・sun・skyblue・soil shadow |
| 色 | warm paper / warm ink、light=閲覧室・dark=収蔵庫 | cool console、dark=control room・light=試験放送室 | sky / grass / leaf、light=晴れた庭・dark=夜の温室 |
| 時間性 | 棚を辿る連続、標本がわずかに持ち上がる | 番組進行、copy と monitor が逆方向にずれ、scanline が ambient | 小道を歩く連続、空の blob・packet・dot がゆるやかに連動 |
| スクロール連動 | works/media part が上昇+微回転、hero::before が下降 | copy/focus 上昇、media/plate 下降、progress scaleX | hero::before が斜めに移動、works/media 上昇、drift dot |
| reduced-motion | JS 変数除去 + CSS animation/transition 停止。静止した収蔵票 | 同上。scanline 停止、program guide は静止構図 | 同上。drift 停止、field note は静止構図 |

3案とも hero だけでなく nav・見出し・panel/record/index/media の文法が全ページで異なり、構造差分は `data-proposal` + `proposal.css` に閉じている（route/データ/機能は同一）。

## 閲覧者への訴求

- **G**: 「作ったものを記録・分類する人」としての信頼性。Portfolio/detail の作品閲覧、Stack/Activity の時系列、About の経歴提示に最も素直に寄り添う。採用担当が「整理して見せられる人」と読む設計。
- **H**: 「計測して作り、放送するエンジニア」としての精度と推進力。Tools/Stack/Activity のデータ面、Portfolio の作品一覧で channel/timecode のリズムが効く。技術的根拠を前に出す文脈で強い。
- **I**: 「一緒に作り、育てる人」の親しみやすさと記憶性。About/Now/Commission/Contact で人物像と相談導線が最も伝わりやすい。Melty の案内役としての存在感もこの案が最も自然。

## 強み / 弱み / 維持運用上の代償

- **G**
  - 強み: 作品を「証拠」として扱う構造が Portfolio/detail と最も親和的。紙・罫線・番号の文法は情報密度の高い面でも破綻しにくい。Light/Dark の温度差が明確。
  - 弱み: 収蔵庫比喩は Tools の実操作や Contact の即応性ではやや距離がある。装飾が控えめなため第一印象の強さは H/I より弱い可能性。
  - 代償: plate/ledger 表現は今後のコンテンツ追加時に「標本として破綻しないか」の分類規則が要る。素材加工は CSS grade 中心で、新規作画・合成は未実施。
- **H**
  - 強み: 状態・時系列・チャンネルの視覚化が最も明確。mono label と signal rule がデータ面の階層を支える。scanline/corner tick など機器の文法が統一感を作る。
  - 弱み: console 語彙が硬く、映像・グラフィック作品の情緒を抑制し得る。mono 多用は日本語組版・可読性とのトレードオフ。Light mode は Dark ほど世界観が立たない可能性。
  - 代償: monitor/bezel 表現は画像や iframe を「画面」として扱うため、実素材の縦横比・欠落時の見え方を継続監視する必要がある。
- **I**
  - 強み: キャラクター（Melty）と実素材の関係が最も自然で、人物・活動・制作の楽しさを伝える。角丸・dashed・色面の組合せは記憶に残りやすい。
  - 弱み: 装飾密度が高く、Stack/Activity/法務系の情報密度の高い面では調整が前提。丸みと drift は他案より視覚ノイズが多い。
  - 代償: packet/pot/field-note 表現は reduced-motion とモバイルでの再構成コストが高い。キャラクターの反応設計を今後拡張する場合、重複表示・操作妨害の監査が必要。

## 参考作品との具体的観察と本サイトへの変換

- **yell-movie2024.com（数分間のエールを）**: 縦書きの短いコピーを hero の主役に据え、TRAILER 映像・CHARACTER 選択 UI・TICKET 商品面・STAFF&CAST クレジットを「場面」としてスクロール遷移させる。グラフィック（手描き/アニメ調）と情報面が一体で、キャラクターが体験の中心。
  - G への変換: 「場面」を「標本/目録」に置き換え、キャラクターは収蔵室の案内役に限定。yell のようなキャラクター選択 UI 相当は未実装で、AC-03 の残課題。
  - H への変換: 「場面」を「番組/segment」に置き換え、TRAILER を monitor feed、STAFF&CAST を program record に対応させた。情報の時間性は強いが、手描きの情緒は弱い。
  - I への変換: 「キャラクターと一緒に見る」構造を最も直接的に借用し、Melty を案内役、作品を seed packet/polaroid として場面化した。親しみやすさは3案で最も近い。
- **実在の archive / broadcast / garden・field-guide サイト群**: G は目録・収蔵票・標本ラベルの文法、H は ON AIR・timecode・monitor bezel の文法、I は園芸札・観察日誌・pressed specimen の文法を参照元とする。いずれも「実物の UI/物の文法」を借りる点で yell と同じ制作方法だが、実データ（作品・活動）との結び付きは各案で異なる。

## 推奨（暫定・要 owner 判断）

就活ポートフォリオの目的（作品と技術力を短時間で伝える）では:

1. **第一候補 G** — 作品を証拠として整理する構造が Portfolio/detail と最も親和的で、情報密度の高い面でも破綻しにくい。採用担当が「整理して見せられる人」と読む設計として最も無難に強い。
2. **第二候補 I** — 人物・活動・制作の楽しさを最も強く伝える。About/Now/Commission での訴求は突出するが、全ページでの装飾密度に追加調整コストが見込まれる。
3. **第三候補 H** — 技術的信頼性・時系列の視覚化では最も明確だが、作品の情緒と日本語組版のバランスで相対的に弱い。エンジニアリング力を最重視する場合の選択肢。

ただしこれは構造・運用特性に基づく暫定評価であり、最終判定は owner が `img/proposals/` の原寸画像・動画・contact sheet を実見して行う。3案とも同一の機能・データ契約上にあり、選定後の差し替えは `proposal.css` + `data-proposal` 層に限定される設計。

## 未了（正直な記録）

- **独立視覚レビュー**: 実行エージェント（SWE-2 Flash Medium）は画像入力をサポートしないため、スクリーンショットの直接観察による美的批評は未実施。DOM geometry / computed style / HTTP / console レベルの機械検査は実施済み。owner または視覚入力可能なレビュアーによる実見が必要（環境制約であり未検証の成功扱いはしない）。
- axe e2e（preview build 前提の正式 harness）、実機 a11y 監査。本番ビルド性能は local skeleton seed の preview で再計測済み（`equivalence.md`、3案間に性能差なし）。
- AC-03 の残課題: SiteMark/Melty のキャラクター性のページ横断展開、実制作物の抽出・合成・再撮影・新規作画等の素材加工。
