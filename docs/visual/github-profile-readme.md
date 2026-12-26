# GitHub プロフィール README デザイン記録（Issue #1196 / rebuildup/rebuildup#5）

v0.11.3 の単一カード構成（ADR-0024）を撤回し、`github.com/rebuildup`
の README 全体をセクション構造で再設計した記録。配信側の契約は
`docs/adr/ADR-0025-github-profile-assets.md`、旧カードの契約は
ADR-0024（deprecated）が正本。

> **記録の読み方**: 本文が測定根拠として引用する
> `scripts/capture-github/profile-motion.mjs` と
> `scripts/audit/profile-frames.mjs` は Issue #1621 で削除した（出力していた
> 証跡画像は Issue #1622 で撤去済み）。以下の「16/16 PASS」「TOTAL issues=0」
> は削除時点の実測記録であり、現在の再現手順ではない。幾何・モーションの
> 現在の担保は `pnpm run test` と `pnpm run typecheck` が持つ。

## 1. 媒体としての制約（GitHub README の実測に基づく）

- カスタム CSS・`style` 属性・`class` はサニタイズされる。使える
  レイアウト手段は Markdown・`<img width>`・`<table>`・
  `<div align>`・`<sub>` 程度。
- 画像は Camo プロキシ経由の `<img>` として配信される。SVG を
  `<img>` で読む場合、外部サブリソースも data URI 以外の参照も
  読めない（ADR-0024 §2.1）。
- `<table>` はモバイルで縮まず、セル内画像は `width="100%"` で
  セル幅に追随する。列数を増やすほどモバイルのサムネイルは小さく
  なる — 「作品を十分な大きさで見せる」要求と直接トレードオフ。
- Pinned repositories と Contribution Graph は GitHub 標準で
  README の下に自動表示される。README 側で repo 一覧や草を
  再現すると重複になるため、README は「人物・作品・現在」の
  3 役割に絞る。

## 2. 検討した構造案

実素材（公開 portfolio の isCover ラスタ、最大 1200px WebP
~10–120KB/枚）を使い、GitHub が実際に受け付けるマークアップだけで
4 案を作成し、デスクトップ（830px）・モバイル（360px）で実
レンダリングした。スクリーンショットは
`docs/verification/github-profile/` に保存。

| 案 | 構造 | 画像数 | desk 高さ | mob 高さ | 評価 |
| --- | --- | --- | --- | --- | --- |
| A `a-grid` | hero 2 枚 + 4 列モザイク + Now | 7 | 772px | 506px | コンパクトだがモバイルで 4 列サムネイルが ~80px と小さく作品の訴求が弱い |
| B `b-index` | 縦リスト型（サムネイル+テキスト行） | 7 | 652px | 1276px | 一覧性は高いがモバイルで縦に伸び、作品が「行」になりビジュアルの主役にならない |
| C `c-hero` | 大 hero + カテゴリ別 4 列 ×2 + Now | 10 | 1056px | 653px | 媒体別分類は分かりやすいが画像 10 枚で転送量最大、AE ツールの正方形カバーを 4/3 に潰す構図が作品の個性を損なう |
| D `d-final` | hero 1 枚 + 4 列モザイク + Now | 6 | 969px | 635px | A の改良。hero で主従を作ったが 4 列のモバイル問題は残る |
| **E `e-final`（採用）** | hero 1 枚 + 2×2 グリッド + Now | 6 | 1467px | 835px | 作品が desk ~400px / mob ~160px と十分な大きさ。情報密度より作品の見せ方を優先 |

### 採用案 E の構成

```
After Effects tools · Web apps · Motion design
Website · Booth · X dev · X design          ← 最小リンク行

## Selected work
  ┌──────────────────────────────────────┐
  │  hero: my-web-2025（中央、幅720px）    │
  │  + 作品名キャプション（個別リンク）     │
  └──────────────────────────────────────┘
  ┌─────────┬─────────┐
  │multislicer│ seishun │   ← 2×2、各作品が個別リンク
  ├─────────┼─────────┤
  │kosen-fes│pomodoroom│
  └─────────┴─────────┘
  <sub>全作品 → rebuildup.dev/portfolio</sub>

## Now
  <status strip: GitHub activity + Discord presence>
```

## 3. 採用判断の根拠

- **作品の主役化**: 要求の中心は「実際の制作実績を一目で」。
  A/D の 4 列モザイクはデスクトップでは成立するが、GitHub
  プロフィールの主要流入であるモバイルで ~80px まで縮み、
  作品の視覚的個性（映像作品の構図、Web アプリの画面）が
  失われる。E の 2×2 はモバイルでも ~160px を確保する。
- **hero の役割**: `my-web-2025`（このサイト自身）を hero に
  置くのは「何を作っている人か」の最短回答になる。映像作品
  （seishun）は grid で十分な大きさを持つ。
- **B を退けた理由**: テキストリストは CV 的で分かりやすいが、
  「ビジュアルデザインから再構築」の要求に対し作品画像が
  従属要素に留まる。モバイル高さも最大。
- **C を退けた理由**: 10 枚は Camo フェッチ数・転送量ともに
  最大で、カテゴリ分け（Tools & apps / Motion & web）の境界が
  実際の作品分類（AE ツール・Web アプリ・映像・Web デザイン）
  と一致せず、かえって探しにくい。
- **転送量**: E の作品画像は最適化 WebP 5 枚で計 ~250KB、
  status SVG は ~5KB。旧カード 1.23MB より 1/5 以下。

## 4. 作品選定

`src/http/github-profile/works/manifest/catalog.json` が正本。選定基準:

- 公開 portfolio（published + public）に実在し、isCover の
  ラスタメディアを持つこと
- 媒体の多様性: Web プラットフォーム（hero）/ AE ツール /
  映像作品 / Web デザイン / Web アプリ
- 商用・顧客案件は公開面で既に公開済みのもののみ

`FEATURED_SLUGS`（model.ts、旧カード用）とは独立。旧カードは
deprecated のため選定を共有しない。

## 5. 動的ステータスの分離

作品画像（静的・ほぼ不変）と GitHub activity / Discord presence
（数分〜15 分鮮度）は更新頻度が異なるため、`Now` セクションに
独立した SVG（`GET /api/v1/github-profile/status`、数 KB・
ラスタなし）を置く。画像内に観測時刻を描く契約は ADR-0024 から
継承し、stale / unavailable を偽装しない。

## 6. 残課題・運用

- 作品の増減は `works.json` + `scripts/build-github/profile-works.mjs`
  の再生成 + README の表更新で行う（runbook 参照）。
- 掲載作品と portfolio 公開状態の整合は `works.test.ts` が
  fail-closed で検証する。
- Camo のキャッシュ特性・実画面検証はリリース後に
  `docs/runbook/sync/github-profile-card.md` の手順で実測する。

## 7. v2 再設計（Issue #1204 / #1205 / rebuildup/rebuildup#8）

v0.13.0 の「hero + 2×2 グリッド + status」は、Selected Work の
縦占有・status の視認性・テキスト主体の自己紹介が課題となり、
rebuildup/rebuildup#8 のレビューで**単一リール構成をベースに全面
再設計**が決定した（案Bの2×2アニメタイルは不採用）。

- **作品リール**: `reel.webp`（animated WebP 560×315@4fps）1本が
  5作品の公開 YouTube 映像を巡回。縦横比は crop/blur 構図で吸収、
  先頭フレーム輝度ゲートでローディング/暗転を排除。GIF 比較は
  約1.7倍の容量で WebP 採用。生成は `profile:reel:build`、
  公開境界は snapshot の published+public 解決で fail-closed。
- **スキルアイコン**: tandpfun/skill-icons（MIT）を自前ホストの
  静的 SVG として配信（描画システムは自作しない）。
- **統合 now**: `/api/v1/github-profile/now` が contributions /
  streak / top language / activity / Discord を1枚の SVG に統合。
  カード4枚の横並びは不採用。`/status` は互換のため残す。

## 8. v3 全面再設計（rebuildup/rebuildup#8、ADR-0026）

v2（リール + 8 アイコン + 統合 `/now`）は不採用。旧 STATUS のグラフ・動き・
独立更新を回復しつつ、ゼロから再設計した。

- **作品**: 単一リールを廃止し、`clips/<slug>.webp` の animated WebP
  タイル 9 点を 3 列グリッドで同時視認。Web アプリ・AE ツール・
  ツール・映像・UI の領域を混在させた。全フレーム輝度ゲート付き。
- **活動**: `/api/v1/github-profile/activity` がリポジトリ別活動バー +
  公開 feed を 1 枚の SVG で返す。時刻は Asia/Tokyo、観測スタンプは UTC。
- **Presence**: `/api/v1/github-profile/presence` が独立チップを返す。
  activity と別レスポンス・別キャッシュ。
- **スタック**: 旧 48 技術ツリーを起点に 48 技術の light/dark アイコン。
- **比較**: A=3×3 グリッド + 活動カード案を採用（B=スポットライト案は
  1 作品への偏りで不採用）。デスクトップ/モバイル・ライト/ダークの
  実レンダリング比較は `.tmp/profile-design/` のモックと
  `shots/` スクリーンショット、および本節のプロトタイプ評価を参照。

## 9. v3.1 修正（2026-11-24、レビュー指摘対応）

- **Selected Work**: 3×3 クリップグリッドは「動く一覧」であり要求の
  スライドショーではないとして不採用。`showcase.webp`（480×680 縦
  マーキー、6fps・18秒ループ・約2.9MB）に変更 — 作品タイルが
  セル状に常時上スクロールし、複数作品が常に同時視認・静止
  フレームなし・シームレスループ。個別リンクは README の
  テキスト一覧が担う。
- **Activity**: バーが events・見出しが commits だった意味論不一致を
  `EVENTS BY REPOSITORY` に修正。観測スタンプも JST に統一
  （presence チップ同様）。
- **スキル照合**: 旧 48 技術（my-web-2025 `skillRows`）と掲載アイコンを
  全件照合した結果、48 技術すべてが対応アイコンとして存在する
  （`C#`→`csharp`、`C++`→`cpp`、`Go`→`golang`、`tailwind css`→`tailwind`、
  `Adobe XD`→`xd` 等の命名差のみで欠落なし）。使用実績は my-web-2026 の
  依存関係と portfolio `technologies` メタデータと照合済み。
- **証跡**: レンダリング結果とレビュー用フレームを
  `docs/verification/github-profile/v4/` にコミットし PR から参照可能にする。

## 10. v3.2 修正（2026-11-24、レビュー第2弾対応・Issue #1214）

縦マーキー（v3.1）も「均一タイルの単調スクロール」として不採用。
横長・高さ抑制の **シーン構成モーションコラージュ** へ再設計した。

- **比較**: 実素材のプロトタイプ2案（A=常時ドリフトコラージュ、
  B=シーン構図+斜めマスク遷移）を生成・比較し B を採用。
  証跡は `docs/verification/github-profile/v5/`。
- **採用構成**: `showcase.webp`（800×360@8fps、約21秒、約2.9MB）。
  4 シーン + ループバックを斜めワイプ（xfade diagtl/diagbr/
  diagtr/diagbl 巡回）で接続。シーンごとに hero/脇役のサイズ・
  構図・尺が異なり（hero+脇役、左右分割、3作品トリオ、全高
  hero+脇役）、hero は Ken Burns push-in、脇役は位相の異なる
  正弦ドリフト。ループ継ぎ目は先頭/末尾の背景色 bookend フェード
  で構造的にシームレス化。
- **定義**: `showcase.json` を schema v2（scenes/items/wipes/
  loopBack）へ更新。生成は `profile:showcase:build`、
  `--review` で全編サンプルフレームを書き出せる。

## 11. v3.3 設計意図の修正（2026-11-24、レビュー第3弾・Issue #1214 継続）

v3.2 シーンコラージュも未受入。**表現手段（コラージュ・横スクロール・
斜めマスク・同時複数表示）を目的と混同していた**ことが根本原因。
設計意図を main/sub/decor のモーションデザインへ修正した（ADR-0026 §2.3）。

- **メイン**: その瞬間の主役。視線の中心。
- **サブ**: メインを補完する作品・ディテール。競合しない。
- **装飾**: 視線誘導・空間構成・場面転換を支える。

要素ごとの個別動作割当ではなく、構図・視線・動きの因果・時間展開を
一体設計。作品の常時複数表示は要件ではない。横長・低占有面積は維持。

- **視覚レビュー**: `agent review run`（dotfiles の vision 対応
  ハーネス）への委譲を必須化。輝度計測・ASCII マップは補助証跡で
  あり美的検証の代替にしない。
- **成果物**: 公開前プレビュー（プロフィール全体・ステータス拡大・
  showcase 実アニメ・desktop/mobile・light/dark）を `docs/verification/`
  に残す。
- **プロフィール全体監査**: 進行中プロジェクト表示とステータスの
  直感的アイコン表現のギャップを Issue #1216 として起票。

## 12. v4 実装（2026-11-24、main/sub/decor リレー）

v3.3 の設計意図を実装に落とした。`showcase.json` を schema v3
（`acts`/`slots`/`transition`/`fade`/`breathing`/`drift`）へ更新し、
`scripts/build-github/profile-showcase.mjs` を単一パスの合成へ書き換えた。

- **構図**: メイン 520×293 中央 + サブ 190×107 を3枠（次主役
  プレビュー・直前主役・コンテキスト脇役）+ 装飾レイヤー
  （サブ枠パネル・メイン枠線 PNG）。
- **リレー**: 5 act（prototype → flashbeat → foldlayers → homura →
  multislicer が順に主役、尺 6.0/5.0/5.5/6.0/5.5 秒で不均一。
  kosen の PV は動きのある区間が約 3 秒しかなく長い主役時間に
  向かないため脇役/ドックに回し、終幕は連続した画面収録の
  multislicer が務める）。PREVIEW
  は常に次 act の MAIN、PREV は直前 act の MAIN を指し、折り返し
  でも連鎖が一貫する。act 境界 0.75 秒の smoothstep で役割の変わる
  全要素がスロット間を移動し、移動は境界時刻に完了 — 次主役が
  プレビュー枠から拡大、退く主役がサブへ縮小する因果的受け渡し。
  act 順は素材のフリーズ区間（freezedetect 実測: kosen 16.5–19.6s、
  foldlayers 15.9–18.1s）を主役時間に重ねないよう配置。
  作品は 8 点（tegaki は素材が 1.46 秒・大半白紙の GIF のみで
  展示に耐えないため v5 レビューを受けて除外）。
- **ドック**: 役割を持たない作品は右下ドック（2×2・44×25、
  下部に配置し上部遷移経路と分離）へ退避。スロットは作品ごとに
  安定割当で毎 act の並び替えをしない。ドック背面に半透明
  プレート（fill+border）を敷き、全要素より先に描画する
  （通過中のカードはプレートの上を渡る）。
- **装飾モーション**: 全編 28 秒周期の緩やかな呼吸スケール
  （要素ごと位相差）+ 役割比例ドリフト（サブ ~3px、メイン 0）。
  サブ/ドックは役割スケール比例で減光（床 0.32・sub≒0.45）＋
  彩度 0.75＋18% 白リム（暗い UI を背景から分離）。素材ごとの
  `grade` 輝度イコライザ（暗い UI を持ち上げ・白飛び素材を抑える）
  を主役/サブ両方に適用する。
- **ループ**: 配置復帰のトランジションは bookend フェード開始前に
  完了し、先頭/末尾 0.35 秒の背景フェードで継ぎ目を構造的に
  シームレス化。要素は素材窓（既定は取得した全区間）を
  `elementSeconds` までループ再生する。
- **素材補正**: `clips.json` の各クリップに `crop`（レターボックス
  除去）・`offset`+`trim`（窓切り出し）・`segments`（区間連結で
  内部の白フラッシュ等を除去）・`grade`（輝度個別グレード、
  kosen=0.72）を許可。multislicer は 1.7–2.4s の白フラッシュを
  `segments` で除去して 7.0s を採用、kosen はソース末尾の
  フリーズ end-card と静止区間を `offset:0.3`+`trim:2.7` で
  切り出す。
- **合成**: フレームごとに sharp で決定的に合成（ffmpeg overlay の
  framesync が可変サイズストリームでフレームを誤ペアする問題を
  回避）。角丸マスク・役割比例ディム＋彩度低下・面積順 z-order・
  主役追従のアクセント枠をフレームごとに描画。
- **出力**: 800×360@8fps・224 フレーム。PNG シーケンスを
  img2webp（q70・sharp_yuv）で直接 animated WebP 化
  （ffmpeg→GIF 経路の 256 色ポスタリズムを解消）。輝度ゲート通過、
  `agent review run` によるフレーム列レビュー実施。
## 13. v4 リレー化とプロフィール全体収束（2026-11-24、Issue #1214 / #1216）

シーンコラージュ（v3.2）もレビューで「均一タイルの反復」と指摘され、
**メイン・サブ・装飾の3層リレー**へ再設計した（PR #1218）。
個別パラメータの調整ではなく遷移構造自体を見直し、作品の魅力が
伝わる構図（hero 大・脇役小・装飾は縁のアクセント）を優先した。

- **README 全体の収束**: ドラフトを
  `.tmp/rebuildup-profile/README.md` に確定。構成は
  タグライン+リンク → Selected work（showcase リレー）→ Now
  （`/current` 進行中カード + `/presence` Discord チップ）→
  GitHub activity（`/activity` + stats/top-langs/streak）→ Stack
  （48 技術のスキルアイコン、light/dark `<picture>` 対応）。
- **ステータス視覚の修正**（PR #1219）: `agent review run` の
  拡大カードレビューで検出した衝突・可読性問題を解消。
  `/activity` はパネル帯の再配置（ヒーロー数値とセクションラベルの
  衝突、行ピッチ、JST コンパクト表記、イベント種別グリフ、
  public/private の表記分離）、`/current` は行メトリクスの
  weight → 実測 → 更新日の優先順位と weight 色バレット、
  `/presence` は last seen のコントラスト向上。
- **github-readme-stats のアニメーション無効化**: stats /
  top-langs / streak カードは CSS キーフレームで `opacity: 0`
  開始するため、SVG を `<img>` として消費する環境（GitHub/camo
  含む）で行が不可視になり得る。パーソナル固定配信
  （Issue #1164）の方針に合わせ `disable_animations` を常時有効化し、
  streak-card にも同等オプションを追加した。
- **証跡**: `docs/verification/github-profile/v7/` — 全体
  レンダリング（desk/mob × light/dark）、拡大カード、
  showcase リレー動画（showcase-relay.mp4）、agent review JSON。

### 残存指摘と判断

- **モバイルでの SVG 縮小**: 840px カードが 390px viewport で
  約45%に縮み文字が小さくなるのは GitHub README の `<img>` 制約で
  あり、カード分割やフォント縮小では解決しない。→ §14 で
  `<picture><source media>` によるモバイル専用バリアントを導入し
  解消した。
- **stats/top-langs/streak の白テーマ**: カードは light 固定で
  カスタム暗色カードと色調が異なる。`<picture>` によるテーマ
  出し分けは query param が personal-fixed で無視されるため
  現状不可。暗色テーマ統一は別 Issue 候補。
- **current カードの weight ラベル**: weight level は
  `home/now/roster.ts` の手書き facts が公開された時のみ
  表示される（現行 roster は未公開）。メトリクスは実測値で
  代替表示しており、嘘をつかない設計を優先した。
- **フィード行の同一 PR 複数イベント**: `ref.state`
  （open/closed/merged）をラベルに含めて区別可能にしたが、
  同一 state の連続イベント（例: commented 連発）は snapshot の
  契約上これ以上区別できない。

## 14. 全体構成の作り直しとモバイルバリアント（2026-11-24、rebuildup/rebuildup#8 継続）

ユーザー指摘「無駄に縦長・横長で全体として綺麗に見えない」を受け、
カードの単純な縦積みをやめて構成自体を再設計した。カードを
そのまま並べるのではなく、要素をページ全体の中で組み合わせる
方針に転換し、既存の統合エンドポイント `/now`（stats + activity
+ presence + DECLARED FOCUS を 1 枚に描く SVG）を主役に据えた。

### `/now` の再構成（800×512）

従来は 680×700 で lifetime stats が上半分を占め「今」を埋めて
いた。ライブステータス優先のベンツォに組み替えた:

- 上段: GITHUB ACTIVITY（全幅・最新公開イベント + repo 活動数）
- 中段: DISCORD presence と DECLARED FOCUS を左右に並置
- 下段: contributions / streak / top language の 4 セルを
  コンパクト 1 行に集約

あわせて JST 表記への統一（`/activity` とタイムゾーンを一致）、
`PullRequestEvent` 等の生イベント名の人間可読化
（`friendlyEventType`）、全カードの角丸 + 1px `panelStroke`
（ダークモードでの輪郭確保）を行った。

### `/activity` の改善

- 左パネルを PAD マージンに揃え、右パネルとの左右対称を確保
- フィード行のタイムスタンプを 2 行目に下げ、ラベルが全幅を
  使えるようにして `Issue #158 ·…` 型の途切れを解消
- 同一 repo+type+ref の連続イベント（PR の open/close が数秒差で
  2 件出る GitHub 仕様）を最新 1 件に dedupe
- private repo 集計行を `(aggregated):` 表記 + 11px フットノート化
  してパネル内 overflow を解消
- repo 行ピッチ 30→32px、バーと次行アイコンの干渉を解消

### モバイルバリアント（`?layout=mobile` + `<picture>`）

§13 で「README 媒体制約上不可能」と記録したモバイル専用
レイアウトは、`<picture><source media="(max-width: 767px)">`
で実現できることが判明し導入した。`/now` と `/activity` の
両方が 560px 幅の積み上げ型 SVG を `?layout=mobile` で返す:

- `/now` mobile: GITHUB ACTIVITY → DISCORD → DECLARED FOCUS を
  全幅で縦積み、stats は 2×2 グリッド。狭いパネルでは冗長な
  補足コピー（`(activity, not projects)`、二重タイムスタンプ）を
  省略して中途半端な省略記号を防ぐ
- `/activity` mobile: EVENTS BY REPOSITORY と RECENT ACTIVITY を
  全幅パネルで縦積み。0 イベント repo は高さ節約のため除外、
  フッター下余白を拡大

### レビュー結果

`agent review run` を 4 ラウンド実施（v9 request-changes → v10
request-changes → v11 request-changes → **v12 approve**）。
全 11 件の前回指摘 + 4 件の追加修正が desk/mob × light/dark で
検証済み。残存は polish 級のみ: フィード最終行タイムスタンプと
パネルフッターの間隔、mobile の muted メタ文字サイズ、
repo 件数表示の desktop/mobile 差、Selected work WebP の
角丸なし（ラスタ資産の別パイプライン）、Stack の孤立アイコン。

- **証跡**: `docs/verification/github-profile/v8/` — 全体
  レンダリング 4 枚、モバイル activity 拡大、agent review JSON
  4 件（v9–v12）、preview-index.html。

## 15. Selected Work ドック遷移の収束試行（2026-11-24、Issue #1214 継続）

公開前収束で Selected Work の残存指摘（遷移中のドックプレート
周辺の衝突・滞留・デッドスペース）に対し、モーションと z-order
の両面から 9 ラウンドの `agent review run` を実施した。

### 採用した変更

- `transition` 0.75s → 1.0s、works ごとの出発 stagger 拡大
- park 行きカードの scale 早期縮小を 0.8s 前倒し（プレート到達
  時に必ずサムネイルサイズ）
- protagonist の z-order / アクセントボーダー移管を遷移終盤
  62% 地点へ
- 減光フロア 0.32 → 0.38、リム 0.18 → 0.26
- ドックプレートは全カードより下に固定（occlusion 変種は全て
  「消える/切れる」系の退行を生んだため撤去）

### 残存指摘（受理判断の記録）

- 遷移中 ~1s の intra-dock カード通過衝突（park スロット間の
  直進経路が駐機サムネイルと一時的に重なる）。スロット経路の
  再設計が必要な構造課題で、パラメータ調整では解消しない
- 遷移途中の一時的デッドスペース（Act 1→2 / 4→5）、極暗
  ソースコマの 350px での沈み込み、WebP 暗部ゴースト
- settled act・主役ハンドオフ・350px 可読性は全ラウンドで
  高評価。v6 以降の ACCEPT WITH FIXES 系譜と同水準であり、
  公開 README 切替時の実画面目視を最終確認とする

### 証跡

`docs/verification/github-profile/v9/` — agy review JSON 9 件、
遷移フレーム 12 枚、レビュー記録 md。

### GitHub/Camo・データ検証の整理（公開前収束）

- `<picture><source media="(max-width: 767px)" srcset>` は
  GitHub 公式ドキュメントおよび第三者実測でサニタイズ許可が
  確認済み（`media` 属性自体は値を問わず許可、メディアクエリは
  ブラウザ評価）。`srcset` の絶対 URL は Camo プロキシ対象、
  仮にプロキシされなくても rebuildup.dev への直接参照で成立。
  最悪ケースは `<img>` フォールバックによる desktop 表示で、
  graceful degradation する。100% の確定は公開 README での
  実測待ち（承認境界）。
- SVG カード（`/api/v1/github-profile/*`）は既存の
  github-readme-stats 系と同じ Camo 経路で実績あり。
- animated WebP（showcase.webp）は `data-animated-image` 対象外
  でも WebP アニメーションは GitHub で再生される（img タグ経由）。
- 検証データ: ローカル `pnpm dev` は **seeded D1**
  （`.tmp/d1state/v3` + `.tmp/seed-d1.mjs` で activity/presence
  スナップショットを注入）。**実データ検証は未実施** —
  `pnpm dev:production-data`（`MY_WEB_2026_DATA_SOURCE=
  production-readonly` + remote bindings）は `cf` CLI login
  が必要で、現在未認証のため operator 作業待ち。非公開データの
  公開境界は seeded 検証で維持。

## 16. Selected Work 構造再設計（2026-11-24、第2次収束）

v9 までのドック・スロット・主役リレー方式は、遷移中のドック内
衝突・滞留・デッドスペースをパラメータ調整では解消できなかった
ため、要求の意味的構造（メイン=主役 / サブ=文脈 / 装飾=縁取り）
に立ち返って再設計した。

### 構造変更

- **ドック撤去**: `slots.parks` を空にし、役割を持たない作品は
  `off`（画面外）へ。2x2 ドックプレートと occlusion 分岐を全廃。
- **off は「移動」ではなく「出現/消滅」**: `off` を端点に持つ
  遷移では、入場側は目的スロットへ不可視のままスナップしてから
  alpha フェードイン、退場側は現スロットでフェードアウト後に
  不可視で退避。**キャンバスを横断する移動はゼロ**となり、
  エッジでのクリップ・角丸なし切れ端は構造上発生しない。
- **alpha 実装**: sharp `modulate()` に alpha チャンネルは無い
  ため、uniform-alpha の `dest-in` マスクを追加適用
  （`alphaMask()`、accent frame にも同じフェードを適用）。
- **homura クリップ**: 元映像が静止イラスト中心の歌ってみた
  MV で、モーションは 1 秒級のバーストのみ。`segments`
  [[4,5.5],[6.3,7.8],[20,21.5]] でモーション区間のみを連結し
  常時動画が流れるよう再構成（作品の内容上の限界として記録）。

### レビュー結果（agy、v10〜v19）

- v12/v13: エッジクリッピングが残存（alpha 未適用だったため
  `modulate({alpha})` が no-op だったことが判明 → dest-in 修正）
- v14: **クリッピング系 defect ゼロ**を確認。残存 major は
  homura の静止映像のみ
- v15〜v19: homura を segments でモーション区間に限定。
  v19 verdict: **ACCEPT WITH FIXES**
  - 構造的条件は全フレーム PASS（クリップ無し・角丸維持・
    横断移動無し・dissolve/materialize 滑らか・因果的ハンドオフ）
  - major 残存: Act の静止区間が残る（映像ソースの内容限界。
    パラメータではこれ以上改善不能）
  - minor: BR デッドスペース恒常化・暗いサブのコントラスト・
    WebP 暗部マクロブロック・主役ボーダーの白背景での視認性

### #1216 コンテンツ改善（同リリース同梱）

- `roster.ts` に `weightLevel` を記述（my-web-2026=primary /
  ai-coding-agent=active / tastile=side / after-effects=side）。
  `/current` カードと `/now` DECLARED FOCUS の両方に反映。
- `statusJa` を内部構造の説明ではなく現在の活動が直感的に
  分かる表現へ書き換え（「〜を再構築中」「〜を開発中」等、
  進行形で統一）。

### 実データ検証（新規）

- Infisical prod の `CLOUDFLARE_D1_API_TOKEN`（スコープ付き
  API トークン、cf login 不要の正規経路）で本番 D1 の
  `github_activity_snapshot` / `discord_presence_snapshot` を
  読み取り、ローカル seeded D1 に投入して実データでカードを
  検証済み。非公開データ境界は維持（読み取りのみ）。

### GitHub/Camo 実レンダリング検証

- `docs/verification/github-profile/camo-render-test.md` に
  README ドラフトと同一の `<picture>/<source media>` 構文を
  配置。github.com の blob ビューでサニタイズ後の実レンダリング
  を確認するためのプローブ（公開プロフィールは不変）。

## 17. Selected Work 仕上げ反復（2026-11-25、第3次収束）

v19 以降の残存指摘（z-order ハンドオフ・デッドスペース・
WebP ghosting・白背景でのボーダー視認性・サブカードの
テキスト欠け）に対し、agy レビュー v20〜v26 の 7 ラウンドで
収束させた。

### 採用した変更

- **主役ハンドオフを時間基準へ**: `progActIndex()` を新設し、
  各 act 境界の **0.8 秒前**に incoming hero へ z-top +
  アクセントボーダーを移管（境界またぎのカード経路交差
  より前）。ボーダーの alpha はカードに追従するため、
  早期フリップでも半透明カードに枠だけ浮かない。
- **空きコーナーの全面ローテーション**: `VACANT_ORDER`
  [TL,TR,BR,TL,TR] で 4 スロット全てを巡回。BL は全 act で
  常に充填され、Act4 の空きが BR×暗い TR と重なる不均衡も
  解消（v23 指摘）。
- **サブカードの内側シーム vignette**: 主役カードに隠れる
  内側エッジへ向かう暗いグラデーション（帯域 w*0.55 /
  h*0.5、プラトー型 opacity 0.88）。hero の縁で切れる
  テキストが「断ち切り」に見えず奥行きとして読める。
  **罠**: sharp の `composite()` は先行 composite を置き換える
  ため、vignette は mask/rim と同一 ops 配列の先頭に置く
  必要がある（v21〜v24 は別呼び出しで毎回消えていた）。
  さらにハンドオフ中は slotOf 上まだ sub の incoming hero
  にも vignette が掛かるため `p.slug !== protagonistSlug`
  で除外（v25 の major regression を修正）。
- **アクセントボーダー強化**: 3px ストローク
  `rgba(140,188,246,0.78)` + 5px 暗色キーラインで、
  Act5 の白系グリッドや Act2 の黄カードでも 350px で視認。
- **WebP 圧縮**: quality 80、`-m 6`、`-kmin 8 -kmax 12`
  （全 act 遷移内にキーフレームが落ちる頻度）、サブの
  alpha 描画フロア 0.08。`-near_lossless` は高負荷下で
  エンコードが現実的時間に収まらず断念（検証済み: フラグ
  自体は受理される）。
- **aulymo-v02 grade 1.6→1.8**: Act2 BR の暗い UI クリップの
  潰れ込みを軽減。

### レビュー結果（agy、v20〜v26）

- v20: request-changes — サブテキスト欠け・Act4→5 z-order
  逆転（サイズ基準ハンドオフが outgoing 優位を継続）
- v21: request-changes — vignette 追加も効かず（後に
  composite 置換バグと判明）、z-order/border は改善
- v22: request-changes — 全 major 解消、残り minor のみ
  （vignette のシーム側・帯域・WebP ghosting・Act4 右側の
  不均衡）
- v23: request-changes — vignette の上下辺を修正するも
  帯域が min(w,h) 基準でシームに届かず、Act4→5 で
  vignette が incoming hero を半分黒くする regression
- v24: request-changes — 帯域を w/h 基準に修正・空き
  コーナー再編・alpha フロア 0.08。vignette は依然
  別 composite で消失（実効ゼロ）
- v25: request-changes — vignette を ops 内へ移し実効化。
  ただし incoming hero への誤適用が major regression
  として顕在化
- v26（PNG フレーム、圧縮前）: **APPROVE (ACCEPT)** —
  全 major 解消。残存は minor polish のみ:
  - サブ役のテキスト入りクリップ区間（FoldLayers 等）を
    sub 配置時に選ぶと mid-word 欠けが更に減る（コンテンツ
    改善、構造問題ではない）
  - Act2 BR・Act5 TL の暗いサブの視認性（クリップ輝度
    選定または dim floor 調整）
  - t≈21.75 の遷移中に全コーナーが一瞬空く beats
    （Act1→2 より sub materialize を ~0.25s 早めると揃う）
  - WebP 圧縮アーティファクトはエンコード後の最終
    showcase.webp で別途確認

## 18. 視覚主導への設計転換（2026-11-25、ユーザー受入不合格を受けた再設計）

候補 `5132ce10` はユーザーの視覚的受入で**不合格**。根本原因は
実装の巧拙ではなく、レビュー基準と情報設計の双方が
「テキストをSVGに埋め込むこと・カード化・bento配置」を
視覚化と誤認していたことにある。

### 根本要求（再確認・正本化）

- 文字を順番に読まなくても、情報の概要・関係性・重要度が
  伝わる構成であること。
- ステータス・活動の種類は視覚的に識別できること。
- 進行中プロジェクトの関係性・活動の変化は文字列列挙ではなく
  視覚表現で伝えること。
- GitHub 活動・ストリーク・指標はデータの意味に適した表現を持つ。
- アイコン・形状・色・配置・動きには情報伝達上の役割がある。
- テキストは固有名詞・数値・補足に限定する。
- 情報量を減らして見かけを取り繕わない。既存機能は維持する。

### レビュー基準の改訂

従来 spec（可読性・余白・整列・コントラスト中心）は
「情報がテキスト主体でないか」「視覚要素が情報の意味を担うか」
「一見で概要と重要度が把握できるか」を評価項目に含んでいなかった。
`.tmp/review-specs/profile-v13-proto.md` で M1–M7 の必須評価
（text-dependence / visual semantics / glance test / hierarchy /
honesty+legibility / GitHub fitness / improvement vs current）を
定義し、以後の全レビューで必須化する。

### プロトタイプ比較と採用判断（agy review v13）

実データ（D1 snapshot・presence・stats・streak・top-langs・roster）
を使い 3 案を生成・比較レビュー。結果 **A+B ハイブリッド採用**:

- **Band 1（Identity + Vitals + Focus）**: プロトタイプ A の
  vitals エンコーディング（streak 炎・言語比率バー・貢献 repo
  ドット・rank リング）+ C の editorial な identity ヘッダ。
  Focus は monogram/空リング/偽リンクを廃し、ドメイン意味を持つ
  グリフと weight/状態の正直な符号化による視覚マップへ。
- **Band 2（Repo Activity + 72h Pulse）**: プロトタイプ B の
  活動分解（30日 repo output + 72時間イベントパルス）。
  isotype は固定単位 + 凡例、パルスは now=右の一貫軸・
  イベント種別ダイヤモンド凡例・private 集約行を必須化。
- 単一 800×400 への詰め込み（A単体）・機能欠落（B単体）・
  情報削除による「すっきり」（C）はいずれも棄却。

証跡: `.tmp/profile-proto/`（gen.mjs・SVG×3・スクリーンショット）、
`agent review` JSON（conversationId 44538df8、verdict:
request-changes → ADVANCE A+B hybrid 指示）。

### 実装方針

- 2つのモジュラー SVG アセット（unboxed band）+ light/dark
  `<picture>` ペア + mobile 積み上げ variant。
- 全エンコーディングは線形・正直（比率・個数・時間軸方向）。
- Selected Work の showcase.webp は別系統として維持
  （main/sub/decor 要求は変更なし）。

### プロトタイプ反復と最終判定（2026-11-25）

採用方向を 2-band 構成（Band1: Identity+Vitals+Focus /
Band2: RepoActivity+72hPulse、各 800w desktop + 560w mobile、
dark/light）で精緻化し、agy レビューを v14→v19 まで反復。
主な収束内容:

- v14: 4件目 focus project 欠落・下端クリップ・列衝突・
  ラベル truncate・JST/UTC 不整合・mobile 42-dot 行を修正
- v15→v16: contributed ラベル/weight バー/凡例の衝突、
  72h チャートの右端クリップと mobile 空チャート
  （**根本原因: shape 生成関数の戻り値を `s` に append
  していない実装バグ**）、イベント種別 shape 凡例欠落、
  mobile の PR 指標・言語%・rank tier 削除、dark コントラスト
- v17→v18: desktop PR square/count 衝突（列再配分）、
  mobile PR square の大小逆転（cap 統一 + 'scaled' 正直表記）、
  72h 凡例とプロット領域の分離、weight 凡例復活
  （ヘッダ行右端）、言語 swatch 復活

**最終判定: agy review v19 = APPROVE**（conversationId
481030a2、verdict approve）。Band1/Band2 × dark/light ×
desktop/mobile の全組合せで M1–M7 MET、ブロッカー 0。
残存は ultra-minor 2件のみ（mobile 'day streak' の
字下げ、desktop 'of A+ tier' の折返し）— 非ブロッキング。

証跡: `docs/verification/github-profile/v11/`
（spec v13–v19、agy review JSON×7、承認済み生成器
`proto-gen6-approved.mjs`、v6b desk/mob webp）。
プロトタイプ SVG 実体は `.tmp/profile-proto/`。

### 実装への引き継ぎ

- レイアウト・座標・エンコーディングは
  `proto-gen6-approved.mjs` が正本。実装時はデータ源を
  ハードコードから実バインディング（github-readme-stats
  系・activity feed・presence・roster）へ差し替える。
- 既存 `/now` `/activity` `/current` 等のカード群は
  本バンド資産に置き換えるか併存させるかを Issue #1216
  で確定する（README 構成とあわせて判断）。

### 実装結果（2026-11-25）

- `src/http/github-profile/data/bands.ts` を新設。承認済み
  `proto-gen6-approved.mjs` のレイアウト・座標・エンコーディングを
  実データへ移植: `composeProfileCardModel` + `NowStats`
  （streak/top-langs/stats）+ `PROJECT_ROSTER` +
  `GitHubActivitySnapshotBody`（repos/feed/sources）を入力とする
  純粋モデル `buildBandsModel`/`composeBand1Model`/`composeBand2Model`
  と SVG レンダラ `renderBand1Svg`/`renderBand2Svg`。
- エンドポイント: `/api/v1/github-profile/identity`（Band1、
  800×360 / mobile 560）と `/api/v1/github-profile/activity-map`
  （Band2、800×340 / mobile 560）。`?theme=dark|light`、
  `?layout=mobile`。
- 72h パルスの x 軸 'now' は**観測時刻（snapshot observedAt）に
  アンカー**する。描画時刻ではなく観測時刻を右端に置くことで、
  未観測の空白期間を活動ゼロと偽らない（impl review v1 で検出・修正）。
- PR square は `ceil(prs/100)` cap 4・凡例 '■ ≈100 PRs' で
  単調性を保証（集約行が上位 repo を視覚的に追い越す逆転を解消）。
- presence が stale/unavailable の場合は橙ドット +
  'Discord stale' 等の正直な状態表示（'on Discord' と偽らない）。
- commit ドットの不透明度下限を引き上げ、集約行でも判読可能に。
- mobile の IN PROGRESS 行に tier pip（13×5）を復活、
  CONTRIBUTED TO はヘッダに総数・右下に '+N over'/'all time'。
- 既存 `/now` `/activity` `/current` `/presence` `/status` `/card`
  は残置（段階移行）。README ドラフトは `/identity` +
  `/activity-map` へ差し替え済み（`.tmp/rebuildup-profile/README.md`、
  `<picture>` は `max-width` × `prefers-color-scheme` の
  compound media で 4 象限を切替、light desktop を img fallback）。

### 実装レビュー（agy、M1–M7）

- impl v1（`.tmp/review-specs/bands-impl-v1.md`）: major 3・minor 2
  → 上記の通り全て修正。
- impl v2（`.tmp/review-specs/bands-impl-v2.md`、証跡
  `.tmp/profile-proto/review-impl2/`、agy-review
  `dc6c72ec`）: **APPROVE、ブロッカー 0**。全 8 領域
  （desk/mob × dark/light）で M1–M7 MET。

### 全体レビュー指摘への対応（2026-11-26、round 3–4）

マージ後の全体レビュー（pre-refresh / 前候補 5132ce10 /
現行 3c8f95ce の同条件比較）で REQUEST CHANGES となった
指摘を、bands.ts の round 3–4 で解消した。

- **mobile 可読性**: モバイル canvas を 560→**400px** に変更し、
  全タイポグラフィ・シェイプ・余白を 390px viewport 前提で
  再設計（band1 580h / band2 660h、vitals 2×2 カード化、
  streak 23px / repo名 13px）。
- **REPO OUTPUT エンコーディング**: commit dots を**比例バー**
  （トラック+塗り、凡例に最大値明示）へ置換。PR square は
  バー終端/トラック直後の固定カラムに移し、単位を適応化
  （`prUnitFor`: 最大行がトラックを埋める単位を算出、凡例に
  '■ ≈N PRs' を明記）。集約行（'+N more public'、
  'private repos · sum'）も同一バーで dim 描画し、
  非表示だった ~40% の 30d 出力を可視化。
- **focus マップ**: デスクトップは左端 'you' ハブ＋水平レール上の
  ノード配置（roster が宣言する関係＝SELF への spoke のみ。
  project 間の関係は捏造しない）。レールは最終ノードで終端。
- **不足メトリクス**: streak セルに '· best NNNd'（longest
  streak）、rank セルに 'NN,NNN all-time'（total contributions）
  を追加。mobile も同様。
- **CONTRIBUTED TO**: ドットの不透明度二重基準（24個明るい/
  残り dim）を廃止し全ドット均一化。'+N over' のみが
  オーバーフローを伝える。
- **72h パルス**: recent events の bullet をチャートと同一の
  per-type シェイプに統一。イベントシェイプを軸基線の上に
  クランプ。mobile のセクション間余白を拡大。
- **構造リファクタ**: 4 レンダラに重複していた
  theme→palette 解決を `skinFor()` に集約（責務境界:
  palette解決 / モデル合成 / SVG描画）。機械的分割は行わず、
  単一 obligation（github-profile bands）内の責務整理に留めた。

レビュー証跡: impl v3（REQUEST CHANGES、major 3 → 全修正）、
impl v4（**APPROVE、ブロッカー 0**、info 2件のみ）。
`docs/verification/github-profile/v11/` に spec・agy JSON を保存。

## 19. 第3フェーズ: アイコン実素材化とレーン型スタック（2026-11-26）

PR #1231 マージ後のユーザー却下（テキスト依存・嘘データ・汎用
ダッシュボード化・mobile 縦長）を受け、第3の再設計を実施した。
agy 独立デザインレビュー（design-review-v9〜v13、証跡
`docs/verification/github-profile/v12/`）で **v13 APPROVE** に到達。

### ユーザー指摘と対応

- **アイコンの文字代用・自作パス禁止**: 自作炎・`r` イニシャル・
  `ROSTER_GLYPH` を全廃。全アイコンは `public/github-profile/skills/`
  の Simple Icons / skill-icons 系 SVG（正規化 256 viewBox）を
  `scripts/build-github-profile/stack-icons.mjs` でキュレート・
  インライン化（`stack-icons.ts`、31 アイコン）。炎は Lucide `flame`。
- **Discord ステータスの模式的再現**: 「Discord」文字+色丸を廃止し、
  アバター右下のリング付きステータスドット（Discord UI 準拠:
  online=緑 filled / idle=黄 / dnd=赤 / offline=灰 hollow ring）+
  Discord ロゴ + ステータス語の1行プレゼンスに再構成。データ取得
  成功とオンライン状態を分離し、stale 時は 'Discord stale' と正直表示。
- **In Progress 虚偽表示の廃止**: 固定 roster / ハードコード文言を
  削除。実データ（GitHub 最新イベント・repo 出力・observed 時刻）に
  紐づく表現のみ残し、測れないものは描かない。
- **スタック縦幅圧縮**: 中央揃え多段羅列を廃止し、カテゴリレーン
  （Design & motion / Languages / Frameworks & runtimes /
  Infra & dev tools）+ デスクトップ 2×2 グリッド + mobile 縦積み。
  chip サイズで階層を表現（craft 40px / substrate 28px、
  mobile 42/30px）。

### agy レビュー推移（design review、実装適合とは別工程）

| round | verdict | 主な指摘→対応 |
|---|---|---|
| v9 | REQUEST CHANGES | Discord status 分断・meta 伸縮・rank% 自虐 stat・Band2 トラック誤読 |
| v10 | REQUEST CHANGES | アイコン位置の font-metric 推定誤差（gulf が左に移動）・metaGrid 右揃え段差 |
| v11 | REQUEST CHANGES | metaGrid 列位置・Discord 右端短fall・Band2 余白・モバイルリズム |
| v12 | REQUEST CHANGES | React アイコン黒 fill（stroke path に fill 未指定→SVG 既定黒）・行トラッキング gulf・dim 行の列揃え |
| v13 | **APPROVE** | minor polish のみ（Total 行の右列化・Band3 ヘッダ罫線・Discord ~15px・middot 間隔） |

設計上の学び: SVG テキストの前方要素配置は **textWidth 推定に依存
しない左アンカー構成**（アイコンは常にテキスト開始の固定オフセット）
が衝突を構造的に排除する。幅推定は「クラスタ全体の開始位置」決定に
のみ使い、要素間の相対位置には使わない。

### 残る minor polish（APPROVE 後の任意改善、次候補で検討）

- Band2 Total 行を commits|PRs 右列に揃える
- Band3 ヘッダ下の罫線（Band2 との構造対称）
- Discord クラスタ右端 ~14-18px の微調整
- Band2 event 行の repo 名↔middot 間隔の微差
- Band1 'BEST 206D' → 'PERSONAL BEST' 等の自然文言

## 20. 設計基盤フェーズ: レイアウト契約の先行構築（2026-11-26、Issue #1235）

PR #1233 マージ後のユーザー却下を受け、局所座標調整を打ち切り
「構造として設計されていない」ことを根本原因として扱う再設計。
ブランチ `1235-profile-layout-foundation`。

### 根本要求（正本化）

- 個別 SVG 生成関数が独立した座標・文字サイズ・余白を決める方式を
  廃止し、プロフィール全体に適用される**共通設計契約**を先に構築
  する。数値の定数化や均等グリッド化は設計システムとみなさない。
- 契約の構成要素: カラムグリッド/ガター/外周余白、ベースライング
  リッド、スペーシングスケール、タイポグラフィスケール（行高・
  ウェイト）、アイコンサイズと光学的整列、情報階層とモジュール構成
  規則、レスポンシブ再構成、モーションと時間的構成規則。
- 既存 `src/editorial/` の規則を活用し、汎用フレームワークは新設
  しない。GitHub 実表示サイズ（~800px / ~400px CSS 幅）で可読性を
  評価し、極小文字による情報詰め込みを禁止する。
- README 本体の見出し・余白・画像幅も設計対象に含める。

### 設計契約モジュール `design.ts`

`src/http/github-profile/render/design.ts` が契約の実装:

- `canvasSpec(mobile)` — デスクトップ 800px/外周 24/12 カラム/
  ガター 16、モバイル 400px/外周 16/6 カラム/ガター 12、
  ベースライン 4px。
- `gridX`/`gridRight`/`contentWidth`/`colWidth` — 全要素の水平
  配置はカラム境界から導出。`snap` でベースラインへ丸め。
- `SPACE` — editorial spacing トークンの SVG 内射影
  （s1=4/s2=8/s4=16/s6=24/s10=40）。ページ間のビートは README
  markdown 側の責務。
- `TYPE` — サイズではなく**役割**で定義（display/hero/title/
  body/data/meta 等）。`bandText` が全テキストを役割経由で描画
  （11px 下限）。
- `ICON` — アイコンサイズ階梯と `iconCenterY` による光学的整列。
- `MOTION.marqueeSpeed`/`marqueePeriod` — SMIL マーキーの速度と
  周期の規則。
- `gridOverlay(spec,height)` — `?grid=1` で赤ガイド+タイプ凡例を
  重畳する検証モード（ルータで identity/activity-map/stack に配線）。

### 各バンドの再構成

- **Identity（Band1）**: avatar+Discord リングドットの統合カード、
  focal stats（streak/contributions）と totals grid、言語シェア
  ピル、全モジュールが gridX/snap/TYPE を経由。高さは内容から算出
  （固定高さ定数を廃止）。
- **Activity（Band2）**: REPO OUTPUT テーブル（名前+コミット比例
  バー+件数列、集約行は脚注）、LAST 72 HOURS パルス（観測時刻
  アンカー、JST 表記）、RECENT EVENTS リスト（同一 repo ランの
  グループ化、tspan フローで衝突回避）。72h グラフと集約行は
  ユーザー指摘により復活・是正済み。
- **Stack**: 48 アイコン全件を 4 カテゴリレーン
  （Design & motion / Languages / Web & app frameworks /
  Infra & dev tools）に再編。各レーンは `<symbol>`+`<use>` で
  アイコンを1回だけ定義し、複製トラックを SMIL
  `animateTransform` で右→左にシームレスループ。レーン高は
  内容から算出（デスクトップ 332px / モバイル 368px）。GitHub の
  `<img>` 埋め込みでは CSS アニメーションと script が無効なため
  SMIL を採用。エッジフェードで視覚的な抜けを防止。

### 検証方法

- `?grid=1` オーバーレイ付き SVG と通常 SVG を全バリアント
  （3 バンド × 2 テーマ × desktop/mobile）でレンダリング。
- agy 独立デザインレビュー（実装適合とは別工程、全体構図と
  造形品質を評価）を `.tmp/review-specs/design-foundation-v1.md`
  で実施。証跡は `docs/verification/github-profile/` に PNG/WebP
  としてコミット（`.tmp`・トンネル非依存で第三者が確認可能）。

## 21. 全体構図の再設計（Issue #1235 round 2、2026-11-26）

v14（§20）の agy APPROVE は受入判定としない。コミット済み v14
証跡（全ページ・個別資産・グリッド付き PNG）を人間が直接確認した
結果、個別 SVG の整列は達成されたが**縦積み構成そのもの**が不合格
と判定された。本節はその指摘を正本へ反映する。

### 不合格の構造的原因

3 つの独立 SVG（identity / activity-map / stack）を README で縦に
積む構成は、各資産が別ページとして完結するため「貼り合わせ」に
なり、プロフィール全体の構図・視覚的重心・資産間の関係が存在
しない。`design.ts` のグリッドは個別資産の座標計算にのみ使われ、
全体構図には適用されていなかった。

### 新しい設計方針

- **単一の構成済みプロフィール SVG**（`/github-profile/profile`）
  に Identity・GitHub Activity・Stack の 3 セクションを 1 キャン
  バスへ統合する。セクション境界・共通スパイン・モジュール階層を
  グリッド契約から導出し、「縦積み」をやめる。旧 3 エンドポイントは
  互換のため残すが README は使わない。
- **Stack は 4 レーン前提を廃止**。48 技術全件を維持したまま 2 レーン
  のマーキーへ再編し、実測高さを旧静的版（desktop 235px / mobile
  365px）以下にする。高さ削減など定量要求は変更前後を実測する。
- **README 本体も設計対象**: 見出し・リンク・外周余白・画像幅・
  資産間リズムを一つの左スパインに揃える。Selected Work のサブ作
  品リンクは中央揃え羅列をやめ、左揃えの構造化リストにする。
- **Selected Work**: `showcase.webp` に light バリアントを追加し
  `<picture>` でテーマ追従。サブ作品の視認性とカード構造の単調
  さを見直す。
- レビューは agy APPROVE を受入判定とせず、今回の具体的指摘
  （アバター重複、Totals 窮屈、PR テキスト依存、パルスの弱さ、
  イベント極小文字、mobile 縦占有、リンク羅列等）を基準に反復
  する。

### 実測ベースライン（v14 = 049b7dff、2026-11-26 計測）

| 資産 | desktop | mobile |
|---|---|---|
| identity | 316px | 408px |
| activity-map | 468px | 672px |
| stack | 284px | 368px |
| **SVG 合計** | **1068px** | **1448px** |

Stack の旧静的版は desktop 235px / mobile 365px — マーキー化で
高さが増えており、これは定量的に不合格。

## 22. v0.15.0 共通設計契約: プロフィール全体の構図（Issue #1240 / #1241、2026-11-26）

v0.14.0 公開版を before 基準とし、#1240（`/profile` SVG）と #1241
（README Selected Work）が**独立した画面設計を行わない**ための共通
契約。個別資産の座標調整ではなく、ページ全体の構図・色面・情報階層・
資産境界を先に固定する。実装はこの契約の各条項に対応する。

### ページ構成（上から順）

1. 導入 chrome（tagline + リンク）— GitHub markdown 側の余白は制御
   不能なので、契約が決めるのは**資産の順序・画像幅・リスト構造**
   のみ。
2. `## Selected work` — `showcase.webp` をヒーロー媒体、サブ作品は
   構造化インデックス（#1241）。
3. `/profile` SVG — ページを閉じるデータプレート。内部順は
   Identity masthead → ACTIVITY → STACK の 3 ゾーン固定。

### 色面（surface）の三層

- **PAGE**: GitHub の markdown 面。SVG/画像がその上に載る。
- **PLATE**: `/profile` SVG が塗る全面背景 rect — ページ内で唯一の
  全面色面であり、「プロフィールのプレート」として機能する。
  内部モジュールに追加の面（panel）は敷かない — 面を増やすと
  貼り合わせ感が戻る。
- **MEDIA**: `showcase.webp` / works カバー — 内容を持つ画像。
  `<picture>` でテーマ追従（#1242 で light バリアント）。

### 情報階層（プレート内部）

- **H0 display**: セクションヘッドのみ。Identity masthead は
  ヘッドを持たない（それ自体が頭）。`GITHUB ACTIVITY` / `STACK`
  の 2 つだけ。
- **H1 title**: セクション内モジュールヘッド（`REPO OUTPUT` /
  `LAST 72 HOURS` / `RECENT EVENTS`）。
- **無ラベル state**: Identity ゾーンの VITALS / TOP LANGUAGES は
  モジュールヘッドを**持たない**。アイコン + 数値 + 言語バーは
  自己説明的であり、ラベルを外すことがテキスト依存の削減そのもの。
  standalone `/identity` バンドも同一構成を描く（ unlabeled state
  は単体でも自己説明的）。
- **body/strong/data/label/caption**: 既存 TYPE ロールをそのまま使用。

### 構図ルール

- **2 カラム・マストヘッド**（desktop）: 左列（cols 0–5）に
  アバター + 名前 + tagline + Discord presence を縦積み、右列
  （cols 6–11）に VITALS 3列×2行グリッド。全幅の横積みストリップを
  やめ、左右の図と地を作る。モバイルは 6 カラムの再グリッドで
  縦積みを維持（縮小ではなく再配置）。
- **縦予算（実測目標）**: `/profile` desktop ≤ 950px（現行 1092）、
  mobile ≤ 1180px（現行 1368）。
- **Stack レーン分類**: `Design & web` / `Languages & infra` は
  実内容と不一致（nodejs/dotnet/vercel が design 側、vscode/
  markdown/notion が languages 側）。実態に合わせ `Design & media`
  / `Code & platform` に再編し、全 48 アイコンを維持する。
- **モーション**: SMIL マーキー（STACK）と animated WebP
  （showcase）の 2 系統のみ。新規アニメーションは追加しない。
- **資産境界**: README は見出し・順序・リスト構造、SVG はプレート
  内部、WebP は媒体 — いずれも共通の左スパイン思想（GitHub 本文
  カラム内での左揃え）を共有し、SVG 内部は 12/6 カラム契約を継続。

### 検証

- 変更前後を同条件で実測（SVG 高さ・セクション占有）。
- before 基準: v0.14.0 公開版 `.tmp/v16-baseline/`（8 枚の実画面
  PNG + 4 SVG + showcase.webp）。証跡は `docs/verification/
  github-profile/` へコミット。
- レビューは最新全ページレンダリング + 実アニメーションを対象とし、
  過去の APPROVE を品質保証として引き継がない。

## 23. v0.15.0 設計方針更新: 単一 SVG 撤回と集計範囲拡張（2026-11-26、ユーザーレビュー反映）

v0.14.0 公開版へのユーザーレビューを受け、§21/§22 の一部前提を更新
する。**ビジュアルデザイン自体は改善済みであり、全面再設計は行わ
ない**。維持するもの: 共通グリッド（12/6 カラム）・視覚的階層
（display > title > state > body）・現在の構図（2 カラム
マストヘッド、セクション順、プレートとしての SVG 面）。改善対象:
モチーフアイコン、数値とラベルのグルーピング、余白、構造化。

### 23.1 単一 `/profile` SVG 方針の撤回 → データ源単位の分割

§21 で採用した「Identity・Activity・Stack を 1 キャンバスに統合」
は**撤回**する。視覚的統一は維持しつつ、配信単位をデータ依存・
更新周期・キャッシュ境界で分割する:

| 単位 | データ源 | 想定鮮度 |
|---|---|---|
| Identity（masthead + presence） | D1 `discord_presence_snapshot` 等 | presence 周期 |
| Vitals / Top Languages | D1 `github_activity_snapshot` 派生 | snapshot 周期 |
| Activity（REPO OUTPUT / 72H / EVENTS） | 同上 | 同上 |
| Stack | コミット済み静的資産 | 長期キャッシュ可 |

- 画像リクエスト起点の同期実行をやめ、**非同期同期 → 永続
  スナップショット（D1）→ 画像生成 → 配信**を分離する。既存の
  D1 ingest（`/api/v1/activity/github`）・`scripts/sync/github-activity.mjs`
  ・Infisical・Cache API を優先活用し、新規課金インフラは導入
  しない。
- データ源単位の鮮度管理・Last Known Good・障害分離（片方の stale
  が他方を止めない）・重複同期防止・キャッシュ無効化・取得失敗時
  の honest 表示を各単位で設計する。
- `microCache` の実装不整合を修正: コメントは「TTL: 5 seconds」
  だが `INTERNAL_TTL = 500_000`（= 500 秒 ≈ 8.3 分）。
- `/profile` は公開 README 切替まで互換維持（同一モデルの合成
  ラッパとして残す）。
- 分割前後でレスポンスサイズ・応答時間・上流 API 呼び出し数・
  キャッシュヒット・障害時表示を比較計測する。

### 23.2 GitHub 統計の集計範囲拡張

現行は**個人所有リポジトリ中心**の集計。監査対象:
`src/vendor/github-readme-stats-fast/{cards,fetchers}/{stats,
top-languages,streak-fetcher}.ts`、`calculateRank.ts`、
`scripts/sync/github-activity.mjs` と関連 API/データ契約。

- 所属 Organization・参加プロジェクト・外部コントリビュート先を
  **動的発見**（org 名固定列挙に頼らない）し、少なくとも公開
  リポジトリ上の本人活動を網羅集計する。発見経路・ページネー
  ション・重複排除・権限差・レート制限・増分同期を設計する。
- 指標を混同しない: 所有リポジトリの言語構成 / 参加リポジトリの
  言語構成 / 本人のコード変更量 / 本人の活動数は別指標。
  Stars 等のプロジェクト指標は所有と参加を区別する。
- 非公開リポジトリ・Organization 識別情報の既存公開境界
  （anonId/HMAC、fail-closed）は維持する。
- 旧 Rank 算出方式と現行方式を調査し、同一入力比較 + 集計範囲
  拡張による差分を検証する。Rank を恣意的に上げるのではなく、
  実態に合った集計を成立させることが目的。
- 「all-time」表記と実際の取得期間の不整合を是正する。

### 23.3 継続する視覚改善（#1240 系）

- モチーフアイコン（各指標・イベントの glyph 品質）
- 数値とラベルのグルーピング（stat numeral + noun の視覚的結合）
- 余白配分・構造化の改善
- これらは分割後の各 surface に対して適用する。分割単位の
  ビジュアル一貫性は §22 の契約を継承する。

### 23.4 Issue 分解と依存

- **データ層**: 集計範囲拡張（snapshot schema 拡張を含む）
- **配信層**: `/profile` 分割 + キャッシュ/鮮度/LKG 設計 +
  microCache 修正 + 計測比較
- **視覚層**: #1240（モチーフ/グルーピング/余白）・#1241
  （README Selected Work）・#1242（showcase light）
- ticket PR は局所検証で `release-0-15-0` へ統合。包括的検証は
  候補確定後。v0.14.0 公開維持、v0.15.0 リリースは明示承認制。

### 23.5 共通データ契約（2026-11-26 追加）

#1244（配信分離）と #1245（集計範囲）の共通データ契約の正本は
`docs/domain/github-profile-data.md`。要点: 帰属スコープ
`owned` / `org-member`（所属≠コントリビュート、実績計測で絞る）/
`collaborator` / `external-public`（affiliation 外の公開 repo も
search で回収）、全指標が `{scope, window}` を宣言、snapshot は
`github_activity_snapshot`（拡張）+ `github_stats_snapshot`
（新規・独立更新）+ `discord_presence_snapshot`（既存）に分離、
画像リクエストは上流 API を呼ばない、公開境界（anonId/HMAC）維持。

## 24. v0.18.0 設計方針更新: Identity の 2 アイデンティティ分割（2026-11-28、#1314）

v0.17.0 公開版への実表示レビューを受け、`/identity`（person
fragment）の構図を更新する。§23 の分割単位・データ源契約・
公開境界は不変で、変更は person fragment 内部の構成のみ。

※ §24 のサービス単位のアイデンティティ分割は歴史的決定。現行の配置契約は §29.17 を優先する。

### 24.1 問題

- 統計値分離（#1286）後も要素が左側へ集中し、右側が未使用。
- アバターへのテキスト整列と Discord ステータスの縦積みに
  違和感があり、GitHub（rebuildup）と Discord（samuido）の
  名義が 1 人格に見える構造だった。

### 24.2 決定: サービス単位の 2 カラム構成

- **Desktop**: 共通 12 カラムグリッドをそのまま使い、左列
  （cols 0–5）= GitHub アイデンティティ、右列（cols 6–11）=
  Discord アイデンティティ。各列の先頭に brand mark + tracked
  uppercase の service head（`GITHUB` / `DISCORD`）を置き、
  2 つのアカウントが構造上別人格として読めるようにする。
- **Discord 列の anatomy**: Clyde mark + profile 名 + status
  dot/word + activity（固定 2 行予約）+ `last synced` stamp。
  status dot は Discord クライアント慣用の filled/hollow ring
  （fresh=ブランド色、stale/未観測=色を推測しない）。
- **アクティビティ領域**: 固定 2 行を常に予約し、detail は
  word-wrap + 省略記号で収める。未観測は `—`。detail の
  有無・長さで構図もキャンバス高も変化しない（状態変化で
  崩れない契約）。
- **名義の分離**: `samuido` は authored identity（presence
  snapshot は display name を持たない）。snapshot 値を名義と
  して描かず、取得できていないアクティビティを固定値で
  捏造しない。
- **鮮度の分離**: 各カラムが自身の snapshot の `observedAt`
  から `last synced {JST}` を個別に描く。
- **アバター隅 dot の廃止**: presence は Discord 列の status
  row が唯一の責務。GitHub portrait はプレーンな avatar のまま。
- **Mobile**: 同一ブロック構造を全幅へ再グリッド（GitHub →
  Discord の縦積み）。コンパクトさと視覚的統一感を維持する
  ため、service head・avatar・tagline・stamp の各要素は desktop
  と同じ意味単位を保つ。
- **互換 `/profile`**: `drawIdentitySection` の `accountStats`
  既定値（true）経路は不変。split 構成は `/identity` 単体
  （`accountStats: false`）のみに適用する。

### 24.3 計測

before/after の Desktop/Mobile × Light/Dark 実画像と viewBox
寸法は `docs/verification/github-profile/` の該当 Issue 記録に
残す。

## 25. v0.18.0 設計方針更新: Stack band の静的配信（2026-11-28、#1333）

実表示レビューで「Selected Work に比べ他の画像資産の読み込みに
ラグ」と報告され、origin/Camo の TTFB・キャッシュ・サイズを
実測した（Issue #1333 に計測値）。原因は payload ではなく配信
経路: Worker レスポンスにエッジキャッシュが効かず
（`s-maxage` は Worker 生成レスポンスに適用されない）、全
リクエストが D1 read + request-time render を支払っていた。

### 25.1 決定: Stack はビルド時生成の Static Asset へ

- `renderStackSvg` は committed `stack-icons.ts` のみに依存する
  純粋関数なので、4 variant（dark/light × desktop/mobile）を
  `scripts/build-github-profile/stack-svg.mjs` で生成し
  `public/github-profile/stack/` にコミットする（stack-icons.ts
  ・works/*.webp と同じ generated-and-committed 運用）。
- `/api/v1/github-profile/stack` は非 grid リクエストを
  `/github-profile/stack/{theme}-{layout}.svg` へ **301** で
  転送する。公開 API URL は不変（README 無変更）、Camo・
  ブラウザは Static Asset を直接キャッシュする
  （`/github-profile/*` = max-age=86400、works/*.webp と同じ
  ポリシー）。
- `?grid=1` はレイアウト検証用に request-time render を維持。
- **immutable な版付き URL は採用しない**: デプロイは Static
  Asset を丸ごと置き換えるため、content-hash 入り URL を長期
  キャッシュすると次回デプロイで旧 URL が 404 になる
  （works/*.webp が immutable にしないのと同じ理由）。安定
  path + 86400 で「静的配信の速さ」と「内容更新の伝播」を
  両立する。アイコン集合の更新は release 単位で 1 日以内に
  伝播すれば十分。
- 48 アイコン・SMIL marquee・テーマ対応は不変（生成物の
  バイト列は従来の request-time render と一致することを
  確認済み）。

### 25.2 動的 surface の残課題

identity / vitals / top-languages / activity-map / presence は
snapshot 依存のため request-time render を継続する。snapshot
sync 時の SVG 事前生成（artifact 配信）と cache-miss 時生成の
比較・採用は #1333 の P1 として継続検討し、#1309（同期コスト）
・#1311（同期観測）と整合させる。

**解決（Issue #1331）**: 上記 5 surface は ingest 時に依存入力が
変化した分だけ `MEDIA` R2（`github-profile-rendered/` prefix）へ
SVG を事前生成し、GET は保存 bytes を返す（miss・`?grid=1`・
fresh-until 期限切れは live render fallback）。詳細は
`docs/domain/github-profile-data.md` §7.2。残課題は cache TTL・
URL versioning の判断のみ — `s-maxage=300` 維持のまま、計測後に
別 Issue で決定する。`/profile` 互換合成と `/status` `/now`
`/activity` `/card` `/current` は live render を継続。

## 26. Identity 補助モジュール化（2026-11-29、#1349）

v0.18.0 公開版の `/identity` がユーザーの実表示レビューで
**視覚的退行**と判定された（Desktop 224px / Mobile 332px —
分割前の 168px / 156px から大幅悪化）。§24 の 2 アイデンティティ
分割は「同格の独立プロフィール」として再構成されすぎており、
要求されていた「Discord を右の未使用領域へ移し全体を
コンパクトに」という意図から外れた。本節はその修正の設計
判断を記録する。§23 の分割単位・データ源契約・公開境界は不変。

※ §26 の Discord 専用 panel・独立した handle/status row・avatar 上の status dot 禁止は §29.17 により撤回。固定寸法とデータ源ごとの鮮度の原則は維持する。

### 26.1 問題

- service head（`GITHUB` / `DISCORD` の tracked uppercase
  label）と hero 名義 `samuido` が `rebuildup` と同格に並び、
  情報階層が平坦化 — GitHub/Discord を同格の独立プロフィール
  として再構成してしまった。
- activity 予約域・service head 2 段・縦積み block の余白で
  高さが 224/332px に膨張。
- avatar とテキストの光学整列、Discord status の縦積みに
  違和感。

### 26.2 決定: GitHub 主役 + Discord 補助モジュール

- **主役は GitHub のみ**: avatar + hero `rebuildup` + tagline +
  `last synced` の masthead。hero tier の名義は `rebuildup`
  だけ — `samuido` は `strong` tier（desktop 14px / mobile
  15px）に降格し、Clyde glyph・bounded geometry・補助 stamp
  が module 性を担う。
- **service head 廃止**: `GITHUB`/`DISCORD` の tracked label を
  削除。同格の大見出し構造をやめ、Discord は「補助モジュール」
  として読める構造にする。
- **Desktop**: Discord module は cols 7–11 の quiet panel
  （`T.panel` 地 + `T.line` 枠、masthead band 内で垂直中央
  配置）に収める。anatomy = Clyde glyph + `samuido` +
  status dot/word + 固定 activity 2 行 + 右寄せ `last synced`。
- **Mobile**: 同一 anatomy を margin 軸の open rows へ再
  グリッド。panel は高さ budget（≤200px）を超えるため不採用。
  masthead → GitHub stamp → Discord module（name/status +
  1 行 activity + stamp）の 1 本の流れで、独立プロフィールの
  単純縦積みを避ける。
- **アクティビティ領域**: desktop 2 行・mobile 1 行を固定
  予約。未観測は `—`、長文は word-wrap + 省略記号。detail の
  有無・長さで viewBox 高さは不変（test pin）。
- **鮮度**: GitHub stamp は avatar 下の左軸、Discord stamp は
  module 内右端。各側が自身の snapshot `observedAt` を描く
  独立性は維持 — stale Discord が fresh GitHub を装えない。
- **アバター**: Discord status dot は avatar に置かない
  （presence は module の status row が唯一の責務）。

### 26.3 却下した構図案

実装前に複数案をレンダリング比較した（`.tmp/cand/` の試作
パイプライン、最終形は `renderBand1Svg` 経由で実データ評価）。

- **Full-width footer strip**: masthead 下に Discord module を
  全幅 panel で横断する案 — desktop 228px・mobile 212px 超で
  高さ budget を破り、masthead 直下に第 3 band が積層する
  構造的問題があったため不採用。
- **Service head 併存案**: #1314 の peer-split が生んだ平坦な
  情報階層の原因であり、#1349 の要求に反するため廃止。

### 26.4 計測

before/after・状態網羅の実画像と viewBox 寸法は
`docs/verification/github-profile/v21-identity-aux/` に記録。

| layout | before (v0.18.0) | after (#1349) | 目標 |
|---|---|---|---|
| desktop | 800×224 | 800×152 | ≤168 |
| mobile | 400×332 | 400×188 | ≤200 |

mobile の +32px（対 v0.17.0 の 156px）は Discord module の
name/status/activity/stamp 4 要素を確保する対価であり、
service head・hero `samuido`・縦積み余白の削減で相殺した。
文字の過度な縮小は行っていない（type scale の legibility
floor: desktop 12px / mobile 13px SVG px を維持）。

## 27. モーション設計契約: surface 登場アニメーション（2026-11-29、#1359）

v0.19.0 で profile surface に登場アニメーションを追加する。外部の
README STATUS 実装（github-readme-stats / github-readme-streak-stats /
github-profile-summary-cards）の調査と自前プローブの実測を経て、
モーションの役割・duration・easing・stagger・フォールバックを本節で
正本化する。§24〜26 の構図・データ契約・公開境界は不変。

### 27.1 外部実装の調査結果

| project | carrier | iteration | stagger | opt-out |
|---|---|---|---|---|
| github-readme-stats | `<style>` `@keyframes` | once (`forwards`) | index 比例 delay | `disable_animations` |
| github-readme-streak-stats | `<style>` `@keyframes` + inline `style` | once | 要素ごとの固定 delay | `disable_animations` |
| github-profile-summary-cards | `<style>` `@keyframes` | once（`rgb*` のみ infinite） | preset 別 | `animation=none` + `prefers-reduced-motion` |

3 者とも **embedded CSS `@keyframes`** を採用し SMIL は不使用。
共通項は「登場のみ・一度再生・`forwards`」「要素単位の stagger」
「静的フォールバックの明示的用意」。

### 27.2 自前プローブの実測（2026-11-29、Chromium + `<img>` 埋め込み）

`data:` URL の SVG を `<img>` で埋め込み、Playwright で
50/250/450/900ms の時系列キャプチャを pixel サンプリング比較
（`.tmp/motion-probe/`、worktree ローカル）:

- **CSS `@keyframes` は `<img>` 内 SVG で再生される**
  （opacity・transform ともに中間フレームを確認）。
  外部 CSS・JS・外部参照は不要で、Camo は byte をそのまま
  proxy するため `<style>` は剥がれない。
- **実 GitHub README 閲覧時の視認可能性（2026-12-02 追加実測、#1435 / §29.19）**:
  `gh api markdown` および実 `https://github.com/rebuildup` への Chromium
  実測により、(1) GitHub の GFM sanitizer が `<img loading="lazy">` を除去し
  全 README 画像が eager load されること、(2) 現行 README では `Selected work`
  の下にある Profile 4 surface が初期ビューポート外（desktop `top=992–1499px` /
  mobile `top=1573–2093px`）から開始すること、(3) Blink はオフスクリーン画像の
  デコード完了時（cold 0.8–2.0s / warm 0.1s）に SVG 内 CSS `@keyframes` の
  タイムラインを開始するため、初期位置に 1–3 秒留まってから通常スクロールした
  場合、到達時には一度きりの出現演出（≤1.8s）が終了済み（`diffVsFinalPx = 0`）
  となることを確認した。一方、初期ロード直後の即スクロール・縦長ビューポート・
  単独 `<img>` 埋め込みでは滑らかに視認される。無条件ループ化・過剰遅延による
  回避は行わず、**完成状態（settled）を一次の閲覧体験、一度きりの出現演出を
  progressive enhancement** と位置づけ、単独再生品質と実 README スクロール
  視認性を区別して §29.19 で連続動画（30fps 以上 MP4）により検証する。
- **`prefers-reduced-motion: reduce` は SVG 内 `<style>` の
  `@media` で記述する** — top-level document では `animation: none`
  で最終状態へ即収束することを確認。ただし **`<img>` 埋め込みでは
  embedder の reduced-motion 設定が SVG image document に伝播
  しない**（v22-motion README の probe15/16 実測）。GitHub の
  `<img>` + Camo 経路での kill-switch 実効性は engine 依存の
  制約として残り、その経路では base = 完成状態が fallback に
  なる。
- SMIL `<animate>` も再生されるが **メディアクエリを参照できず**
  reduced-motion を表現できない。既存の stack marquee は
  SMIL のまま維持する（連続ループであり登場演出ではない）。

### 27.3 carrier 決定

**登場アニメーションは SVG 内 `<style>` + `@keyframes` を使う。**
SMIL は reduced-motion を表現できないため登場演出には不適。
stack の marquee（infinite・SMIL）は本契約の対象外で変更しない。

### 27.4 フォールバック規則（必須）

1. **base = 完成状態**: 各要素の presentation attribute / inline
   style は常に最終値を持つ。CSS が解釈されない環境では
   アニメーションなしの完全な静的カードがそのまま出る
   （github-readme-stats の `opacity:0` base + `disable_animations`
   依存パターンは採用しない）。
2. **`animation-fill-mode: both`**: delay 中は `from` 状態、
   終了後は `to` 状態を維持する単一キーワード（backwards +
   forwards を兼ねる）。`forwards` 単独では delay 中に完成状態が
   一瞬見えるため backwards 相当が必須。fill-mode は longhand
   `animation-fill-mode` で宣言する — Blink の SVG-as-image CSS
   parser は shorthand の 2 fill-mode keyword 表記を drop する
   実測があるため（`both` は有効な単一値）。旧記述の
   `backwards forwards` 2 キーワード連結は CSS 仕様上不正な値で
   宣言ごと drop される欠陥があり、#1370 で `both` へ修正した。
3. **`@media (prefers-reduced-motion: reduce)`**: surface ごとの
   animated class 全てに `animation: none !important` を適用し、
   base = 完成状態で即時静止表示。
4. **出現演出は一度のみ、局所アンビエントは意味限定（§29.20 で改定）**:
   出現系 role（`rise` / `fade` / `pop` / `settle` / `drawx` / `drawy` / `drawarc`）は
   引き続き `iteration-count: 1`（≤1.8s）とし、全体の再出現・テキストや計測値の消失を
   禁止する。一方、GitHub README の通常スクロール閲覧時にもモーションを視認可能に
   するため、完成状態（テキスト・数値・バー長・Rank 弧の実測値）を 100% 維持したまま
   ライブ／アクティブ計器マークのみを低頻度で駆動する局所アンビエント role（`halo` /
   `breath` / `sheen` / `arcgleam`）を §29.20 の契約に従い許可する。すべての局所
   アンビエント role も `@media (prefers-reduced-motion: reduce)` で全停止する。

### 27.5 モーション語彙（role）

| role | keyframe | 用途 |
|---|---|---|
| `rise` | opacity 0→1 + translateY(6px→0) | テキスト・見出し・行の立ち上がり |
| `fade` | opacity 0→1 | 面・パネル・補助要素 |
| `draw` | stroke-dashoffset 全長→0 / scaleX 0→1 | グラフ・バー・リングの描画伸長 |
| `pop` | scale 0.6→1 + opacity | 数値・バッジ・ドットの着地 |
| `settle` | opacity 0→1 + 微小 translateX | 補助モジュールの滑り込み |

一律フェードは禁止 — 各 surface は情報階層に対応する role を
割り当てる（hero 名義は `pop`、数値は `draw`/`pop`、
モジュール panel は `fade`、行要素は `rise` + stagger）。

### 27.6 timing token

- `dur-fast` 0.25s / `dur-base` 0.45s / `dur-slow` 0.7s
- easing: `cubic-bezier(0.22, 1, 0.36, 1)`（ease-out 系）を標準、
  `linear` は draw-on の伸長のみに限定
- stagger step: 0.06s（行要素）、module 間 0.12s
- sequence: masthead → 補助モジュール → band 内 module の順に
  information hierarchy の降順で遅延を割り当てる

### 27.7 surface 別の初期設計

- **Identity**: avatar `pop` → hero 名義 `rise` → tagline/stamp
  `rise` stagger → Discord aux module `settle`（masthead 完了後）
- **Vitals**: 数値 `pop` + ラベル `rise` stagger、stat 行は
  index 比例 delay
- **Top Languages**: 言語バー `draw`（scaleX 0→1、左から伸長）+
  ラベル `rise` stagger
- **Activity-map (REPO OUTPUT / LAST 72 HOURS / RECENT EVENTS)**:
  module head `rise` → pulse バー `draw` → recent events 行
  `rise` stagger
- **Stack**: 既存 marquee 維持（登場アニメーションは bar 自体の
  fade のみ許容、marquee timing は不変）

### 27.8 計測・証跡

- 静止画シートだけでなく、登場開始〜完了を連続撮影した**30fps 以上の等速・無編集 MP4 動画**
  （各 surface 単体＋実 `github.com/rebuildup` 通常スクロール閲覧の 2 層）を
  `docs/verification/github-profile/` に保存し、人間がリンクから再生確認できる状態で提示する
  （§29.19 で強化）。静止画のみの APPROVE はモーション品質の保証としない。
- before/after で viewBox・ファイルサイズ増分・TTFB を記録し、
  配信・キャッシュ・同期コストを悪化させないことを確認する。

## 28. v0.19.0 視覚改善: 残 surface のモチーフ・色面・数値・グラフ表現（2026-11-29、#1314）

§24〜27 で Identity（#1349 の aux module 化 + §27 の entrance
motion）と Stack（#1333 の静的配信）は確定済み。本節は #1314 の
残スコープ — 「他の surface についてもモチーフ・色面・数値・
グラフの表現を改善」— を Vitals / Top Languages / Activity-map
へ適用した設計判断を記録する。§22 の共通グリッド・unboxed band
契約・honest-data 規則・§27 の motion 契約は不変。

### 28.1 問題

- `/vitals`: output 群（commits / PRs / issues / stars）の icon が
  全て muted で、headline 群（streak / contributions）だけが色を
  持つ非対称。label が icon 列の下に置かれ、numeral とは 22px
  離れて「数値とラベルの結合」が弱い。
- `/top-languages`: 分節 gradient bar が背景へ直接浮き、share が
  「メーターの目盛り」ではなく「浮いたリボン」に見える。scope
  caption は無地の faint text で、モチーフも単位（bytes）も
  読み取れない。
- `/activity-map`: module head が text のみで motif を持たない。
  repo table は罫線なしの浮いた行群。72h pulse は日境界が
  axis 下の tick にしか現れず、plot 内に暦構造がない。RECENT
  EVENTS の verb は全行 muted で、pulse の type 色と連動しない。

### 28.2 決定（surface 別）

**Vitals** — metric icon 全 6 種に semantic swatch を付与。
色相は feed の `TYPE_COLOR` と同じ語彙に揃える: PRs=purple
（PullRequestEvent）、issues=green（IssuesEvent）、stars=pink
（star = WatchEvent）、commits=accent（push 系の青。contributions
と同色になるが別 group・別行で、共に「GitHub 活動の青」として
矛盾しない）。label は icon ではなく **numeral の真下**へ移し、
`stat` 数値と `label` 名詞を 1 つの結合単位として読ませる
（icon は cell の leading marker に退く）。group 間 hairline・
scope note は不変。

**Top Languages** — 各 bar の背後に `T.panel2` の meter tube
（gradient より上下左右 2px ずつ大きい pill track）を敷き、
share を「目盛りへの fill level」として読ませる。track は静的
家具で、`drawx` は gradient のみに適用（track が先に見える
ことで描画途中も「器」が成立する）。legend の air は track
分 +2px ずつ確保。scope caption は motif glyph を前置
（combined=`layers` / owned=`folder` / participated=`git-fork`、
新規 Lucide path は licensed upstream のみ）し、末尾に
`· BYTES` を付けて share の単位を contract どおり明示
（`github-profile-data.md` の languages.* = repo languages
byte 合計。repo 数・commit 数との混同を防ぐ）。

**Activity-map** — module head に motif glyph を前置:
`REPO OUTPUT`=`commit`、`LAST 72 HOURS`=`activity`（新規
Lucide polyline）、`RECENT EVENTS`=`bell`（新規）。title は
glyph box + s2 分だけ右へずれ、head 全体は既存の `rise`
group に内包される（新規 role・timing なし）。repo table の
named row 間に hairline（`T.line` @0.7）を引き、ledger として
の罫線構造を与える — aggregate rollup 行は footnote block の
まま罫線なし。72h pulse は既存の JST-midnight tick と同じ x に
plot 内へ whisper vertical（`T.faint` @0.18、stripTop→baseline、
bar より先に描画）を通し、日境界を暦グリッドとして可視化。
RECENT EVENTS の verb は muted から event type の `typeColor`
へ変更し、pulse bar・glyph と同一の色語彙で ledger を histogram
へ結び付ける。

### 28.3 却下した案

- **repo 行ごとの folder glyph**: name 列は desktop 160px /
  mobile 残幅で固定 truncate 設計。icon 分のインデントで
  `tool-history-quiz` 級の名前が省略記号化する実害があるため
  不採用（モチーフは head・count glyph・event glyph が既に担う）。
- **RECENT EVENTS の timeline rail**: 22px pitch の行に縦線を
  敷くと Lucide stroke glyph と干渉して ledger が騒がしくなる。
  日付構造は pulse の暦グリッド側が担うため二重化しない。
- **pulse の area fill / 縦グラデーション**: 72 bucket の半透明
  面は density が上がると泥状になり、peak guide の参照線を
  埋もれさせる。bar 形状と暦グリッドで十分と判断。
- **surface への panel 追加**: §22 の unboxed band 契約に反する
  ため、色面は meter tube（bar の器）と caption glyph のみに限定。
- **`/presence` chip の変更**: 460×34 の単一行 chip は既に
  Discord mark + status dot + stamp の最小 anatomy で、情報階層の
  改善余地がないため据え置き。
- **`/stack` の motif 変更**: #1333 の静的配信 + SMIL marquee +
  48 icon + theme variant の pinned 契約を崩すコストに見合う
  改善がないため据え置き。
- **`/identity` の変更**: #1349 で 152/188px に確定済み
  （高さは test pin）。本節の変更は `accountStats` 経路を通じて
  互換 `/profile` 合成へは波及するが、standalone `/identity`
  （`accountStats: false`）の構成・高さは不変。

### 28.4 motion との整合

新規要素は全て §27 の既存 role に乗るか静的: meter tube・
hairline・暦 vertical は静的家具、module head の glyph は head
の `rise` group 内、scope caption の glyph は caption と同一
delay の `rise`/`fade`。新規 role・`infinite`・timing 変更なし。
viewBox 幾何は motion の有無で不変（`transform` は opacity /
transform のみ、§27.4）。

### 28.5 計測

before/after の SVG と viewBox 寸法は
`docs/verification/github-profile/v23-visual/` に記録。
fixture は `bands.test.ts` と同一データ + 1 repo 追加の render
pipeline（`.tmp/v23/`、worktree ローカル）。

| surface | layout | before | after | 差分 |
|---|---|---|---|---|
| vitals | desktop | 800×196 | 800×196 | ±0 |
| vitals | mobile | 400×240 | 400×240 | ±0 |
| top-langs | desktop | 800×144 | 800×148 | +4（meter track 分の legend air） |
| top-langs | mobile | 400×212 | 400×216 | +4（同上） |
| activity-map | desktop | 800×416 | 800×416 | ±0 |
| activity-map | mobile | 400×544 | 400×544 | ±0 |
| profile（互換合成） | desktop | 800×920 | 800×924 | +4（identity 内 langBar track 由来） |
| profile（互換合成） | mobile | 400×1176 | 400×1180 | +4 |
| identity | desktop/mobile | 800×152 / 400×188 | 同左 | ±0（#1349 pin 維持） |
| presence | — | 460×34 | 460×34 | ±0（据え置き） |

### 28.6 データ契約

`docs/domain/github-profile-data.md` の変更不要 — `· BYTES` は
既存 contract（languages.* = byte 合計）の言い換えであり、
schema・意味・鮮度契約は不変。#1331 の ingest pre-render は同一
renderer を通るため保存 key・freshness 契約も不変。

## 29. 受入状態の区別と全体構図の再設計プログラム（2026-11-29、#1393）

### 29.1 機能実装完了とデザイン受入の区別

v0.19.0（tag `v0.19.0`、merge `97c23420`）は #1359（モーション）・
#1331（動的画像配信分離）・#1314（残 surface の視覚改善）の
**機能実装を完了**し、リリースとして公開済みである。しかし
ユーザーの視覚レビューでは**デザインは未受入**と判断された。

以後、本ドキュメントおよび関連 Issue では次を区別する:

- **機能実装完了**: renderer・配信・同期・監視の契約が実装・
  検証され、Issue が close される状態
- **デザイン受入**: ユーザーの視覚レビューで構図・表現・
  モーションの品質が承認される状態。CI PASS・画素差・
  レビュー APPROVE のみでは完了扱いしない

### 29.2 v0.19.0 不合格の構造的評価

- §22 の共通グリッド・unboxed band 契約は維持するが、
  **テキスト主体の構造にアイコン・配色・登場アニメーションを
  追加する局所改善の積み重ね**では造形品質の要求に達しない
- §27 の motion 契約（一度のみ再生・role 語彙・reduced-motion
  宣言）は機能として成立したが、**モーションが情報階層と
  一体の構図として設計されていなかった**（機械的 stagger の
  性質が残る）
- §28 の surface 別改善（icon swatch・meter tube・hairline・
  暦 vertical・type 色連動）は局所の正しい修正だが、
  **全体構図の見直しを代替しない**

### 29.3 再設計プログラムの要求（#1393）

現行実装の局所修正を繰り返す方式から脱却し、以下を実施する:

1. 固定 SHA の確認: skills-lock.json の design-skills `v0.7.1`
   （最新 tag と一致確認済み）および採用済み Skill
   （design-discipline / composition-review / visual-review /
   motion-system 等）を適用する
2. 外部参考調査: 外部 README STATUS 実装の**実際の表示と
   アニメーション**を調査し、優れた構図・表現手法を抽出する
3. 複数構図案: 公開 README が実際に使用する分割画像の
   **全体構成**を対象に、情報階層・モチーフ・色面・グリッド・
   余白・コンパクトさを設計段階で成立させた複数案を制作・
   比較する。互換用 `/profile` 単一 SVG は対象外
4. モーションの一体設計: 静的構図と一体で設計し、意味のある
   情報単位が組み上がる演出とする。SVG 独立配信による再生
   開始時刻差を許容し、複数画像間の厳密同期に依存しない
5. レビュー: 実データ・全表示バリアント・実際の `<img>`
   埋め込み状態で、動画・時系列画像を含め評価する。
   途中状態の視覚的破綻も評価対象
6. 維持: v0.19.0 の画像事前生成・静的配信・LKG・同期・監視
   基盤、既存データ・機能、Stack の既存アニメーション

### 29.4 運用環境の分離（#1394）

v0.19.0 デプロイ後、discord-presence の launchd ジョブが開発
worktree の node_modules 不完全に起因して約7時間失敗した
（手動 install で復旧済み）。sync 系3ジョブ（discord-presence /
github-activity / github-stats）の運用 checkout を開発
worktree から分離する恒久対策を #1394 で扱う。

### 29.5 ラウンド1結果とゴール・受入条件（2026-11-30、v24-proposals）

第1ラウンドの全体構図比較（`docs/verification/github-profile/
v24-proposals/`）で A ATELIER / B KIKU / C LEDGER GRID を実データ
モックで制作・比較した。ユーザー評価:

- B のタイポグラフィによる情報階層と A の計器的造形性は有望
- ただし**両案とも現行より縦占有が増加**（baseline 4面計 1,004px
  に対し A 1,156px / B 1,082px / C 1,150px）し、視覚的破綻も残り
  そのままでは採用不可
- 方向選定は最終受入ではない。比較・制作・検証・改善を自律的に
  反復し、ゴールへの収束を優先する

#### ゴール（到達条件）

- 公開 README が実際に使う分割画像4面の**全体構図**が、
  コンパクトで視覚的に豊かで、静止構図とモーションが一体として
  成立する状態
- v0.19.0 の画像事前生成・静的配信・LKG・同期・監視基盤を維持

#### 受入条件（終了条件）

- **コンパクトさ**: desktop 4面の合計高は現行 1,004px を**上回ら
  ない**（各 surface の高さは現行値を目安に、情報の再配分で
  総量を抑える）。mobile も同様に現行を上回らない
- **造形品質**: テキスト行の羅列ではなく、情報単位が形を持つ
  （大数字・比例バー・ring・dot 等の計器要素と、タイポ階層の
  両方が機能する）。局所修正の積み重ねではなく構図として成立
- **視覚的破綻なし**: text/image の衝突・クリップ・不自然な
  余白・途中状態の崩れがないことを実レンダリングで確認
- **モーション一体設計**: 意味のある情報単位が組み上がる演出。
  SVG 独立配信の開始時刻差を許容（複数画像の厳密同期に依存
  しない）。§27 の契約（once・forwards・reduced-motion 宣言）
  を維持
- **レビュー**: 実データ・全表示バリアント・実際の `<img>`
  埋め込みで動画/時系列を評価。画素差・CI PASS・AI APPROVE
  のみを受入根拠にしない
- **データ契約**: `docs/domain/github-profile-data.md` の意味・
  鮮度契約を維持（honest-data: 未計測の比例表現を捏造しない）

### 29.6 ラウンド2結果: proposal H の採用と実装（2026-11-30）

ラウンド1の A/B/C に対し、縦占有を増やさず計器的造形とタイポ階層を
両立する **proposal H**（`docs/verification/github-profile/v24-proposals/h/`）を採用し、実 renderer（`src/http/github-profile/data/bands.ts` ほか）へ実装した（PR #1401、release-0-20-0）。

#### 構図の要点

- **identity**: リング付き円形 avatar seal + Discord accent-bar
  aux module（パネル廃止）。hero は `heroNum` type role で大数字化
- **vitals**: hero 数値ペア（streak / contributions）+ rank arc
  （`drawarc` motion role による描画モーション）+ stat strip
- **top-langs**: 3 scope（combined / owned / participated）の
  small-multiples 構成（`langScopeBlock`）
- **activity-map**: repo table の mobile 単一行化、72h pulse・
  recent events・repo output の一体構成
- モーションは静的構図と一体設計（情報単位の組み上がり）。
  SVG 独立配信の開始時刻差を許容し、複数画像の厳密同期に依存
  しない。§27 契約（once・`animation-fill-mode:both`・
  reduced-motion 宣言）を維持

#### 受入条件との対応（viewBox 実測）

fixture 実データ（`bands.test.ts` と同一）:

| surface | desktop | mobile | v0.19.0 desktop | v0.19.0 mobile |
|---|---|---|---|---|
| identity | 800×140 | 400×196 | 800×152 | 400×188 |
| vitals | 800×196 | 400×228 | 800×196 | 400×240 |
| top-langs | 800×156 | 400×232 | 800×148 | 400×216 |
| activity-map | 800×368 | 400×452 | 800×416 | 400×544 |
| **計** | **800×860** | **400×1,108** | 800×912 | 400×1,188 |

production D1 snapshot 実データ（2026-11-30 取得の
`github_stats_snapshot` / `github_activity_snapshot` /
`discord_presence_snapshot` を v0.19.0 ops checkout と本実装の
両 renderer に通した同一データ比較）:

| | v0.19.0 | proposal H | 差 |
|---|---|---|---|
| desktop 計 | 956px | **952px** | −4 |
| mobile 計 | 1,188px | **1,172px** | −16 |

- **コンパクトさ**: desktop 計は §29.5 baseline 1,004px を下回り、
  同一実データ比較でも v0.19.0 を下回る。mobile 計も同一実
  データ比較で v0.19.0 を下回る。vitals mobile は rank caption
  と footnote の衝突回避（CodeRabbit #1402 指摘対応、PR #1403）
  の過程で participated footnote を `contributed repos` に短縮し
  同一行配置を回復、strip→footnote の gap を s4→s2 に詰めて
  260→228px に収束させた
- **造形品質**: heroNum 大数字・rank arc・scope small-multiples・
  avatar seal ring 等、情報単位が形を持つ構成。局所修正の
  積み重ねではなく構図として再設計
- **視覚的破綻**: getBBox 監査 16/16 clean
  （`audit-svg` による text/image 衝突・クリップ検査）
- **モーション一体設計**: drawarc・pop・rise・settle role が
  情報単位と対応。`docs/verification/github-profile/v22-motion/`
  に `<img>` 埋め込み実測の時系列コンタクトシート・
  capture-report（16/16 variant PASS: progressed=3..5,
  settleVsReplay=0, docReduce=0）を保存。再現 harness は
  `scripts/capture-github/profile-motion.mjs` に永続化
- **データ契約**: `docs/domain/github-profile-data.md` の意味・
  鮮度契約を維持（honest-data、未計測の比例表現なし）

#### 維持条件の確認

- v0.19.0 の画像事前生成・静的配信・LKG・同期・監視基盤は不変
  （rendered.ts は bands.ts renderer をそのまま呼ぶ構成を維持）
- #1394 運用分離は適用済み: 3 launchd ジョブは専用 ops checkout
  `~/work/my-web-2026-ops`（release tag pin）から実行。2026-11-30
  朝の定期実行で activity（55 repos/30 feed pushed）・stats
  （pushed）・discord-presence（running・定期 push）が ops
  checkout から正常動作することを確認

#### 残件

- **デザイン受入**: §29.1 の区別どおり、ユーザーの視覚レビュー
  による受入判定が残る。機械的検証（CI・画素差・getBBox・
  motion report）は全て PASS 済みだが、受入完了の宣言は
  ユーザーの実画像レビューをもって行う
- **リリース**: release-0-20-0 の release PR #1402 は freeze
  round 2（`c605b1b7`）・Phase A attestation・operator gate
  全 PASS で CLEAN。公開は明示承認待ち

### 29.7 v25 証跡レビュー: 空白 still の切り分けと証跡要件の是正（2026-11-30）

#### レビュー結果

v0.20.0 公開後の視覚レビューで、`v25-readme-whole/` の全ページ
still（`page.screenshot({fullPage:true})`）において profile
surface 4 領域が未描画・空白で写っていることが判明した。
初回表示・登場途中・完成状態のいずれにおいてもコンパクトで
視覚的に豊かな構図として成立することがゴールであり、完成状態の
証跡として不十分と判断された。

#### 実表示と撮影の切り分け

blank の原因を実表示側と撮影側に分離して検証した:

- **実表示は正常**: 同一ページ・同一 viewport で surface を
  scroll 中央に置いた viewport 撮影では、img 正確領域に
  colorful 0.95%・dark 4.03% の実描画を確認。lazy-load →
  SVG load → entrance animation（約 0.9s、fill-mode both で
  完成状態を保持）→ 一度のみ再生の実読者経路は機能している
- **Camo 配信も正常**: `camo.githubusercontent.com` が SVG を
  `200` / `image/svg+xml` / animation CSS 入りで返す
- **原因は撮影手法**: `fullPage:true` は撮影時に viewport を
  全高へ一時拡張する。この瞬間にページ内の全 lazy `<img>` が
  一斉に viewport 入りし、SVG image document の load と
  entrance animation が撮影瞬間に開始・replay されるため、
  opacity-0 の未描画フレームが still に写っていた

結論として製品コードの変更は不要であり、証跡 harness の
撮影手法を実読者経路（scroll → lazy-load → animation → settle）
に合わせることが正しい対処と判断した。

#### 証跡要件の是正（実装前に本節へ記録）

- still は `fullPage:true` 一括撮影を廃止し、**scroll-stitch**
  方式（viewport tile を実 scroll + settle で撮影し縦に
  composite）とする
- stitch 後に DOM 実測の profile surface 4 領域の **ink 率を
  検査し、blank（<1%）または surface 未検出なら撮影を失敗**
  させる — 空白を「完成状態」として記録しない構造とする
- motion 証跡は scroll 位置固定区間と scroll 通過区間を分離し、
  時間由来の変化と位置由来の変化を区別可能にする
- 同一条件での変更前後 README 全体実画像、完成状態および登場時の
  時系列証跡、配信性能の非退行を Proof とする
- §29.3 の原則は維持: 機械的証跡は受入根拠にせず、#1393 の
  視覚受入はユーザーの実画像レビューによる

#### 独立画像レビューの反映と裁定（2026-12-01）

agy の visual review quota は枯渇（Gemini / Claude+GPT weekly
0%、reset は 2026-12-03 / 2026-12-04）していたため、`agent
review` 契約を迂回せず同一 spec を OpenCode Zen の vision route
（`nemotron-3.5-super-vl-free`）へ渡し、uncropped の profile
crop 4 枚と motion sheet（desktop 1 枚 + mobile 3 分割）を
再レビューした。結果は **approve / findings は suggestion・info
のみ**だったが、機械的検証で 1 件の実 defect を確認した。

裁定:

- **実 defect（修正対象）**: mobile `activity-map` の
  `REPO OUTPUT` aggregate 行で `Other public (42)` が
  `Other public (4…` に truncate される。prod
  `/api/v1/github-profile/activity-map?theme=light&layout=mobile`
  の SVG 本文でも同じ文字列を確認した。mobile の aggregate 行は
  meter を描かないため、named row 用の狭い name column を
  そのまま使う必要がなく、解放された meter 列を label に
  使うのが正しい修正。label を短くして count を隠す方向は
  honest-data 契約に反するため採らない
- **spec-mismatch ではない**: mobile `vitals` の rank は desktop
  header arc を持たず `rank B+ · top 40%` caption で読む設計
  （`bands.ts` の mobile re-grid コメントどおり）。欠落ではなく
  canvas 幅に応じた意図的な再配置
- **意図的仕様**: identity の `last synced` が GitHub / Discord
  で 2 本あるのは source 別 freshness を各 identity に持たせる
  既存契約（`composeBand1Model` / §18 系の設計）であり、重複
  表示の defect ではない
- **撮影 artifact として棄却**: 初回 crop の右端 clipping、
  scroll-stitch の sticky nav 重なり、contact sheet 解像度での
  mid-entrance 判定不能は製品 defect の根拠にしない。v2 crop と
  分割 sheet で再確認済み
- **suggestion のみ**: mobile `top-languages` の scope legend が
  2 行に dense に並ぶ点は可読であり、今回の defect にはしない

この独立レビューは受入根拠ではなく、§29.3 のとおり最終受入は
ユーザーの実画像レビューに残す。

#### 修正と Proof（2026-12-01）

実 defect 1 件を `1393e`（PR #1416 → `release-0-20-0`）で修正し、
同一条件の before/after 証跡を
`docs/verification/github-profile/v26-readme-mobile-rollup/` に
記録した。

- mobile `activity-map` aggregate 行の label 幅を、meter を描か
  ない分だけ bar zone 側へ拡張（`dimNameW`）。desktop は無変更
- 実ページ + Camo override で同一 snapshot の before/after を撮影:
  全 variant broken 0・surface ink PASS、override hit 記録済み
- surface 限定画素差は desktop-light 0、mobile-light/dark は
  `activity-map` aggregate label のみに局在（0.00015 前後）
- mobile SVG は `Other public (4…` → `Other public (44)`、
  desktop SVG は byte 完全一致、応答サイズは mobile で 1 B 減
- prod warm TTFB（mobile light 3 回）は 0.15–0.33s で非退行
- 機械的証跡は受入根拠にせず、#1393 の視覚受入はユーザーの実画像
  レビューに残す

#### ゴール（本ラウンド）

公開 README が、初回表示・登場途中・完成状態のすべてにおいて、
コンパクトで視覚的に豊かな構図として成立すること。表示速度と
モーション品質を両立させ、配信性能を非退行とする。正式公開は
改めて明示承認を要する。

### 29.8 v0.20.1 収束評価: 受入条件の対応確認と残件の記録（2026-12-01）

#### 対象と適用 Skill

- 対象: `release-0-20-1`（`release-0-20-0` tip `87bf7562` 起点。
  #1416 の mobile 集計行修正と v26 証跡を含む）。公開済み
  v0.20.0 の製品コードは変更せず、今回の製品差分は v0.20.1
  保守リリースとして収束させる
- aude-skills は最新正式版 **v0.14.2**（2026-11-29 release）を
  適用済み: #1406 で `skills/resource-efficiency` を vendor し、
  `skill-selection` を byte-identical sync、`github-delivery` は
  意図的 fork として v0.14.2 の ruleset-repair narrowing のみ
  移植（AGENTS.md §10 fork table 参照）。design-skills は
  **v0.7.1** = 最新 tag で §29.3 の固定 SHA 条件を維持

#### 受入条件との対応（release candidate での確認）

§29.5 の受入条件を `release-0-20-1` の実コードで再確認した:

- **コンパクトさ**: production D1 snapshot 実データを現行
  renderer に通した viewBox 実測（`.tmp/realdata` harness、
  2026-12-01 再実行）で desktop 計 **952px**（140+196+156+460）、
  mobile 計 **1,172px**（196+228+232+516）。§29.5 baseline
  1,004px を下回り、§29.6 の v0.19.0 同一データ比較（956→952 /
  1,188→1,172）を維持。#1416 は aggregate 行の label 幅のみの
  変更で viewBox は不変
- **造形品質**: proposal H の構図（heroNum 大数字・rank arc・
  scope small-multiples・avatar seal ring）は §29.6 のまま不変
- **視覚的破綻**: getBBox 監査 16/16 clean（§29.6）に加え、
  v26 scroll-stitch still で全 variant broken=0・surface ink
  PASS。mobile `activity-map` aggregate 行の `Other public (4…`
  切断は #1416 で修正済み（`Other public (44)` を SVG 本文で
  再確認）
- **モーション一体設計**: §27 契約（once・forwards・
  reduced-motion 宣言）と v22-motion の `<img>` 埋め込み時系列
  証跡を維持。#1416 は静的 label 幅のみで motion 経路に変更なし
- **レビュー**: v25 で是正した scroll-stitch + ink gate harness
  による同一条件 before/after（`v26-readme-mobile-rollup/`）と
  独立画像レビュー（approve、実 defect 1 件を修正・裁定記録済み）
- **データ契約**: `docs/domain/github-profile-data.md` の意味・
  鮮度契約を維持（honest-data、未計測の比例表現なし）
- **配信性能非退行**: prod warm TTFB 0.15–0.33s（v26 記録）

#### 未達事項の反映

- 機械的・手続き的な受入条件は全て証跡付きで充足した
- §29.1 の区別どおり、**デザイン受入の最終判定はユーザーの
  実画像レビュー**に残る。#1393 の close はユーザーが v26
  証跡パッケージを確認した時点で行う。本評価は受入宣言ではなく
  到達条件の対応確認である
- v0.20.1 の正式公開はリリースゲート（`validate:release`・
  operator gate・release PR merge の明示承認）成立を条件とする

## 29.9 v0.20.1 ユーザー視覚評価 — 不合格と設計原則への還元（2026-12-01、#1393）

### 判定

v0.20.1（tag `v0.20.1` / merge `7f74edc1`）の公開 README は
**ユーザー視覚評価で不合格**。proposal H を確定構図とする前提を
**撤回**する。v0.20.1 の技術的成果（mobile 集計ラベル修正・
release 工程・運用反映）は維持するが、視覚設計としては
収束点ではない。

### 指摘の設計原則・受入条件への還元

ユーザー指摘を局所修正リストではなく、以後の全構図・全帯域に
適用する設計原則 P1–P8 として固定する。新構図は実装前に
これらへ照合し、Proof は原則ごとの証跡を対応付ける。

- **P1 書体の統一**: SVG 内の全テキストは設計された書体
  ファミリー集合（見出し・本文・数値の役割別に意図的に選んだ
  最小限のセット）からのみ構成する。帯域ごと・モジュールごとに
  異なるフォント指定を持ち込まない。欧文・和文・数値で
  書体が意図なく混在する状態を禁止する
- **P2 装飾的着色の禁止**: 文字色は情報階層（見出し/本文/
  補足/数値強調）を表す意味的な役割色のみ。単語・文字・数値への
  装飾的な色付け（プログレスやステータスを示さない色分け、
  rainbow 的着色、装飾的ハイライト）を禁止する
- **P3 意味のある区切りのみ**: 罫線・区切り・カード境界は
  情報の実際のグルーピングを示す場合のみ描く。装飾目的・
  均等グリッド埋めのためだけの区切りを禁止する
- **P4 Discord の視覚的識別**: Discord presence を他要素と
  誤認なく識別できる視覚言語（ブランド色・アイコン形状・
  ラベル規則のいずれか一貫した手段）を持つ
- **P5 Rank の文脈配置**: ランク表示は孤立した飾りではなく、
  比較対象・母集団・意味を伴う情報として文脈に置く
- **P6 数値と単位の関係**: 数値とその単位・期間・母集団の
  関係が視覚的に明確であること（数値だけが浮き、単位が
  小さすぎる・離れすぎる・省略される状態を禁止）
- **P7 空間構成の一貫性**: 全帯域が同一の余白・グリッド・
  ベースライン・垂直リズム契約に従い、帯域の境界で
  構図が破綻しない
- **P8 モーションの一貫性**: 登場・遷移モーションが全帯域で
  同一の時間・イージング・意図の体系に従い、途中状態でも
  構図が破綻しない（§27 の once・forwards 契約を維持）

### プロセス要件

- **構図の再設計**: 既存構図（proposal H 系）の局所修正を
  繰り返さず、P1–P8 を前提に複数構図案を制作・比較する
- **既存資産の維持**: データ・機能・配信基盤（snapshot、
  works 選定、activity、presence、stack、camo、事前生成・
  LKG・同期・監視）は維持する。視覚層のみ再設計する
- **aude-skills**: 最新正式版を適用し、design-discipline /
  composition-review / visual-review / motion-system の
  該当 Skill を工程に組み込む
- **Proof**: 設計原則と実装の整合性、実データによる README
  全体の完成画像、実際の登場アニメーション、変更前後の
  比較証跡を `docs/verification/github-profile/` 配下に記録
- **受入ゲート**: ユーザーの視覚受入まで #1393 は open。
  正式公開は別途明示承認を要する

## 29.10 proposal J "INDEX" の実装と実データ検証（2026-12-01、#1393）

### 判定と前提

v0.20.1 の視覚不合格（§29.9）を受け、P1–P8 を前提に構図案
I/J/K を制作・独立レビューし、**案J "INDEX"** を確定方向と
した（`v27-proposals/`、desktop APPROVE・mobile v3 APPROVE）。
本節はその J を `src/http/github-profile/data/bands.ts` の 4 surface
renderer へ実装した記録であり、**デザイン受入の宣言ではない**
（§29.3 の区別を維持）。

### 実装範囲

- identity / vitals / top-langs / activity-map の 4 renderer を
  J 構図へ置換。model composition・snapshot 契約・honesty 規則
  （未計測は `—`、fake zero 禁止）・§27 once-only entrance 契約は
  不変
- データ・機能・配信基盤（snapshot、works 選定、camo、事前生成・
  LKG・同期・監視）は §29.9 の維持条件どおり無変更
- 実装過程で検出・修正した実 defect:
  - mobile Discord row の `unknown · never s…` 途中切断
    （chip・gap を mobile で引き締め、`fitFlow` の word-boundary
    fit へ変更）
  - status dot の `samuido` への接触（両側 ~4px の空気を確保）
  - `github` → `GitHub` の brand 表記
  - footnote の scope 曖昧性（`53,555 stars across 28 contributed
    repos` へ copy 修正）

### P1–P8 と実装の整合

独立レビュー（MiniMax-M3 pi CLI vision、最終状態・ネイティブ
解像度）の原則別監査で P1–P7 PASS、P8 は once-only 契約どおり
最終状態で全要素完了・途中状態も破綻なし（`v28-j-index/motion/`
の surface 別 sheet で確認）。R1 レビューの activity band 欠落・
vitals grid 欠落・lang bar 不整合等の指摘は、縮小した登場途中
frame の誤読と裁定し、最終状態 capture で全て否定された。

### 最終受入級 audit（R4）と修正

commit 済み after/ 証跡 6 点への独立視覚 audit（MiniMax-M3
pi CLI vision）が NEEDS-FIXES を返したため、各指摘を SVG
source・approved J mock（`v27-proposals/j/gen.py`・
`j/mobile/gen.py`）・実データ render に照合して裁定した。

- **実 defect として修正**:
  - desktop top-langs の scope label 列が固定 146px で、
    `PARTICIPATED REPOS`（letter-spacing 込み ~159px）が bar
    第 1 segment の下に潜り込み末尾 glyph が消失していた
    → 最長 label + tracking から列幅を算出（bar 左端
    170→200px、回帰 pin 追加）
  - vitals rank の scope tail `all-time model inputs` が
    desktop のみで mobile は `rank B+ · top 40%` と母集団を
    欠落 → percentile を母集団に結合した
    `top X% of all-time model inputs` へ両 canvas で統一
    （mobile 列 368px に対し ~281px で収まることを確認、
    回帰 pin 追加）
- **裁定（対応不要）**: `bar = commits · max X` caption は
  desktop/mobile 双方に存在し approved mock と同位置、
  stack marquee 端 icon の「不可視」は edge-dissolve mask の
  途中状態、vitals hero 右余白・event ledger の右寄せ
  timestamp・Total 行語順は approved mock どおり、
  light/dark still の `Selected work` frame 差は GitHub
  chrome 側の標本差
- 修正後、after/ 全成果物を同一 real-data snapshot で再撮影
  （`v28-j-index/README.md` R4 節に詳細）

### Proof

`docs/verification/github-profile/v28-j-index/`:

- **README 全体実画像**: `before/`・`after/` の 4 variant
  scroll-stitch still（実 github.com + camo 差し替え、同一
  production snapshot dump）
- **完成状態**: `stacks-{before,after}/` の surface 縦積み比較と
  surface ink 検査（after 全 variant 4/4 surface 検出、broken 0）
- **登場アニメーション**: `before|after/motion-*-sheet.png`
  （18 フレーム）と `motion/*-sheet.png`（surface 別 7 時点）
- **変更前後比較**: before = proposal H 系（v0.20.1 相当）、
  after = J。寸法は desktop 952→1,168px、mobile 1,172→1,584px
  （J は whitespace 主導の再設計で、高さ予算は §29.9 で再固定
  されていない）

### 残件

- **#1393 のデザイン受入はユーザーの実画像レビュー待ち**。
  本節と v28 証跡は受入の代替ではない
- 正式公開は別途明示承認を要する

## 29.11 proposal J "INDEX" の視覚評価 — 不合格と累積要件の再固定（2026-12-01、#1393）

### 判定

v28-j-index の実装（PR #1421、release-0-21-0 merge `9c2d54dc`）は
**ユーザー視覚評価で不合格**。J を確定構図とする前提を撤回する。
H・J いずれも確定構図として扱わない。v0.21.0 の公開は未承認のまま
維持する。

### 不合格の構造的評価

J は「文字と余白だけで構成する INDEX」として成立を目指したが、
累積要件の複数を同時に破った:

- **縦占有の退行**: 同一実データで desktop 952→1,168px、
  mobile 1,172→1,584px。§29.5 の compactness 受入条件
  （現行を上回らない）を大きく超過
- **Discord 配置の違反**: §26.2 の「desktop は cols 7–11 の
  補助モジュール（masthead band 内・垂直中央）」を、masthead
  下の全幅テキスト行へ置き換えた。右側未使用領域の活用という
  #1349 の要求からの退行
- **グラフィカル表現の喪失**: rank arc・モジュール motif・
  pulse grid・計器的要素を全て除去し、情報単位をテキスト行へ
  還元した。§29.5「造形品質: 情報単位が形を持つ」への不適合
- **色面・モチーフの喪失**: Discord brand chip 以外の意味的
  色面が消え、帯域が無彩色の文字組版へ退行

### 累積要件の再固定（新ラウンドの前提）

J の不合格を受け、以後の全構図案は以下の**累積要件**を同時に
満たすこと。新しい設計原則の追加は、既存要件の撤回として
扱わない。

- **C1 コンパクトさ（§29.5 継承）**: desktop 4 surface 合計高は
  同一実データで H 実装値 952px を**上回らない**。mobile は
  1,172px を上回らない（外側の bound は §29.5 baseline
  1,004px / 1,188px）
- **C2 造形品質（§29.5 継承）**: 情報単位は形を持つ — 大数字・
  比例バー・ring/arc・dot・sparkline 等の計器要素とタイポ階層の
  両方が機能する。文字行の羅列のみの構成は不適合
- **C3 単一プロフィールと補助情報の空間分離（§29.17 改訂）**: desktop は左に単一の本人情報・Discord presence badge、右にアクティビティ・補助統計を配置する。サービス別プロフィールや Discord 専用カードに分割しない。mobile は同じ情報役割を再配置し、状態に依存しない安定した高さを維持する。
- **C4 グラフィカル表現・モチーフ・色面**: 帯域に意味を持つ
  図形・モチーフ・色面を復活させる。装飾のためだけの色・
  形は禁止（P2/P3 と両立する「意味的」な図形のみ）
- **C5 書体統一（P1 継承・維持）**: J で確立した書体ファミリー
  集合の規律を維持する
- **C6 文字色規律（P2 継承・維持）**: 文字への装飾的着色禁止を
  維持する
- **C7 意味ある区切りのみ（P3 継承）**: 実グルーピングを示す
  区切りのみ
- **C8 視覚要素のテキスト化禁止**: 図形・モチーフ・色面の要求を
  「テキスト label の追加」で代替してはならない。豊かさは
  形と色で実現する
- **C9 Rank の文脈配置（P5 継承）**: 孤立した飾りにしない —
  比較対象・母集団・意味を伴う。ただし arc/ring 等の形は
  C2/C4 の下で許容される（文脈を失わない範囲で）
- **C10 数値と単位（P6 継承）**: 数値+単位+期間+母集団の
  視覚的結合を維持
- **C11 空間・モーション一貫性（P7/P8・§27 継承）**: 全帯域が
  同一の余白・グリッド・ベースライン・リズム契約に従い、
  モーションは once・forwards・意味のある単位の組み上がり
- **C12 データ契約・配信基盤**: honest-data（未計測の比例を
  捏造しない）・snapshot/works/camo/事前生成/LKG/同期/監視は不変

### プロセス要件（改訂）

- **設計案そのものの妥当性を評価する**: 「実装がモックに忠実か」
  ではなく「その構図が C1–C12 を同時に満たすか」を評価軸とする
- **視覚的豊かさ・理解しやすさ・コンパクトさ・静止/モーション
  一貫性の同時成立**がゴール。単一軸の最適化（例: 最小化・
  テキスト化）は他軸を犠牲にするため不適合
- 構想は複数案を実データモックで制作・比較し、独立レビューを
  経て選定する（§29.5 のラウンド方式を継続）
- **受入ゲート不変**: ユーザーの視覚受入まで #1393 は open。
  正式公開は別途明示承認を要する

## 29.12 proposal L "GAUGE" の選定・実装・独立監査（2026-12-01、#1393）

§29.11 で再固定した累積要件 C1–C12 に対し、ラウンド3 として
3 案の全構成モックを実データ（2026-11-30 本番 snapshot）で制作・
比較した（`docs/verification/github-profile/v29-proposals/`）。

### 案と独立レビュー

| 案 | 方向 | R1 | R2 |
|---|---|---|---|
| `l/` GAUGE | instrument panel（rank ring・share meter・72h pulse・Discord quiet panel） | REVISE | **選定** |
| `m/` PLATE | tinted plates（blurple Discord card・donut langs・dual meters） | REVISE | REVISE |
| `n/` SPARK | radial/field（streak gauge・equalizer・event scatter） | REVISE | REVISE |

- MiniMax-M3 独立レビュー R1: 全案 REVISE。L の指摘 4 件
  （rank の母集団文脈・streak meter の ratio・pulse の単位/
  peak 未定義・注釈色コントラスト）を修正
- R2 残件は全て裁定: streak 比率はピクセル計測で 57.5% 完全一致
  （誤読）、mobile Discord は open-row が契約（§26.2/C3 の右側
  配置は desktop のみ）、`Other public (42)/(44)` は renderer の
  集約差で忠実（v28 R4 と同裁定）
- **方向確定: L GAUGE** — desktop 952px / mobile 1168px、C1 予算内。
  M/N は desktop のみで mobile 未検証 + 固有の比例/可読性課題

### 実装（`src/http/github-profile/data/bands.ts`）

- vitals: CURRENT STREAK（flame glyph + hero numeral + 365-day
  meter、fill = streak/365 厳密）と CONTRIBUTIONS（hero + last-year
  share meter = Y1/total 厳密 + rank ring、arc sweep = percentile、
  `39.8 percentile · of all-time model inputs`）+ bound number+unit
  detail strip
- top-langs: 3 scope（ALL REPOS / OWNED / PARTICIPATED）× scope
  label + 比例 hue segment bar on track + dot/name/share legend
- activity-map: repo rows（commit meter on track）+ Total row +
  LAST 72 HOURS pulse（24×3h buckets、peak tag）| RECENT EVENTS
- identity: Discord を desktop 右側補助モジュール / mobile
  open-row（§26.2/C3）
- motion: §27 once/forwards を既存 class 機構で（pop/drawarc/
  drawx/rise/growy/fade）
- `stats-source.ts` は additive のみ（`contributionsY1`・
  `currentStreakStart` を既存 snapshot から配線）、data contract
  不変

### 検証

- `pnpm vitest run src/http/github-profile/` 155/155 pass、
  `tsc --noEmit` 0 errors、biome clean
- **C1 非退行（同一実データ）**: desktop 計 **952px** / mobile 計
  **1,172px** — H baseline の上限ちょうど（J 確定形の 1,144/1,584
  から desktop −192px・mobile −412px 回復）。per-surface: desktop 140+196+160+456、
  mobile 172+328+252+420
- **独立視覚 audit（MiniMax-M3、実データ render）**:
  - R1 は animation 途中 capture による誤検出（'missing modules'）
    → settle 後再撮影で解消
  - R2（dark render 同士の比較）で実 defect を検出 → 修正:
    mobile activity header の caption 誤配置（pulse/events 分離 +
    `bar = commits · max` 凡例復帰 + hairline 隔離）、dark track
    コントラスト（`Theme.track` 新設）、mobile rank の `B+` 重複、
    Discord mobile の `no current activity` 文言統一、stars の
    scope 明示（`53,555 stars across 28 contributed repos`）
  - **R4: light/dark × desktop/mobile 全 4 render APPROVE・指摘
    ゼロ**（修正確認 + コア要件の再照合）
- 実 README 全体 still・登場時系列・surface stack の証跡は
  `docs/verification/github-profile/v30-l-gauge/` に収録
- 機能・配信: route/集計/camo/事前生成/LKG/同期経路は不変。
  SVG byte 数は J 比で増加（ring・meter・pulse の造形分）するが
  render 経路は同一で TTFB 影響なし

### 残ゲート

- **#1393 の視覚受入はユーザーの実画像レビューに残る**（v30 証跡
  パッケージ）。受入まで issue は open、v0.21.0 正式公開は未承認

## 29.13 proposal L "GAUGE" ユーザーレビュー — 6 件の不整合と修正要求（2026-12-01、#1393）

v30-l-gauge 証跡に対するユーザー評価: 方向性は改善しているが
視覚受入・正式公開は未承認。以下 6 件を「実装と設計原則の
不整合」として確定し、累積要件 C1–C12 を撤回せず修正要求と
する。実装前に本節で要求を固定する。

### R1 等幅フォントの再導入（タイポグラフィ一貫性）

- hero 数値は mono 化済みだが、data role 全体で等幅の適用が
  不統一。数値・単位・割合・順位など「計測値」を表す glyph は
  sans/mono の混在を許さず、data 表現の書体契約を一本化する
  （mono を再導入する対象範囲を design.ts の role 契約として
  明文化する）

### R2 Discord モジュール内部構成

- desktop panel / mobile open-row とも、chip・handle・status・
  activity の内部配置が場当たり的。brand chip・handle・status
  dot/word・activity・sync stamp の視覚的主従と整列を一つの
  構成契約にまとめる（§26.2 補助モジュールの格を保ちつつ）

### R3 根拠の弱いメーター

- streak の `of a 365-day year` meter は「365 日」という恣意的
  参照系であり、分母としての根拠が弱い。share meter
  （last-year/total）も同様に「比率の見せ方」が実データの
  意味を超えていないか監査し、比例カプセルが正直な分母を
  持つ形へ修正する（§29.9 P6 / C12: 視覚量と数値の矛盾禁止、
  数値なき比例帯の禁止 — design-discipline §4）

### R4 Rank の文脈と配置

- rank ring は percentile arc + `39.8 percentile · of all-time
  model inputs` を持つが、「何の順位か」の文脈（model inputs
  の内訳・比較母集団の説明）が不足し、配置も contributions
  instrument の右端に孤立している。文脈を補い、情報階層上の
  位置を再検討する（§29.9 P5: rank は孤立させない）

### R5 Desktop の所有 Stars 欠落

- mobile footnote は `179 stars owned · 53,555 across contributed
  repos` と owned/participated を区別するが、desktop vitals の
  phrase は `53,555 stars across 28 contributed repos` のみで
  **所有 stars が欠落**。同一情報契約を desktop にも適用する

### R6 未観測状態の誤表示

- `discordActivityLines` は未計測時に `['—','—']` を返し、
  ラベルなしの裸のダッシュ 2 つが積まれる（dark audit A2 でも
  指摘済み）。未観測・未同期・オフラインの状態を「値がない」
  のではなく「観測されていない」状態として正しく表示する
  （C12 honest-data: `—` は未計測の表現だが、何が未計測かを
  示さない裸の記号は誤表示にあたる）

### プロセス

- 本節を実装前の確定要求として Git 正本へ記録。修正は累積
  要件 C1–C12（高さ予算・Discord 配置・造形・モチーフ・色面・
  書体統一・単位結合・grid/モーション一貫性・honest-data）と
  整合させる
- 修正後は同一実データで寸法（desktop ≤952 / mobile ≤1172）・
  配信性能の非退行を確認し、全 variant の完成状態・登場
  モーションを再証跡化する
- **視覚受入と正式公開は引き続き人間の明示承認が必要**

## 29.14 §29.13 R1–R6 の実装と再証跡（2026-12-02、#1393）

§29.13 の 6 件を `src/http/github-profile/` へ実装（commit
`6327e2d1`、PR #1427）:

- **R1 等幅フォント**: `heroNum`/`stat`/`detail` role を mono 化し、
  `dataRuns()` が散文中の数値 token を MONO tspan で包む契約を
  design.ts に明文化（識別子・単語は sans 維持）
- **R2 Discord 内部構成**: header row（chip+handle+status）と
  body row（activity|sync stamp）の一契約へ desktop panel /
  mobile open-row を再構成
- **R3 メーター分母**: streak を `streak/longestStreak`（自己記録
  への進捗、恣意的 365 日分母を廃止）、share caption を
  `18,970 in last year · 47.2% of all-time` へ結合、未計測は
  labeled `—`
- **R4 Rank 文脈**: `rankInputs` を `snapshot.rank.inputs` から
  配線し `commits·PRs·issues` / `reviews·repos·stars·followers`
  を両 canvas で列挙
- **R5 Desktop 所有 stars**: detail phrase を
  `179 stars owned · 53,555 across 28 contributed repos` へ
- **R6 未観測状態**: `commits —`/`PRs —`/`rank —` 等 labeled dash
  へ統一、裸の `—` を解消

検証: 158/158 tests（§29.13 regression describe 追加）、tsc/biome
clean、実データ render で desktop 952px / mobile 1,172px 非退行。
v30-l-gauge の after/ 証跡を同一 snapshot で再撮影（capture-report
全 variant 200・4/4 surfaces）。SVG byte 数は desktop 59,596B /
mobile 55,717B（J 比 +27.4%/+20.4%、造形増分・render 経路不変）。

**独立視覚 re-audit（quota 代替経路で実施・裁定済み）**:
MiniMax-M3 / codex は quota 切れのままだったため、opencode の
`nemotron-3.5-super-vl-free`（vision 対応 free route）で after/
実画像を audit した。初回の broad audit は NEEDS-FIXES を返した
が、全 5 指摘を SVG 本文・ピクセル計測へ照合した結果すべて
誤検出と裁定した:

- 「数値が非等幅」→ 誤検出。`vitals` SVG の `40,187` は
  `font-family="ui-monospace,…,monospace"` で、PNG 上の字幅を
  計測すると `1` を含む全数字が同一 advance（約 60px pitch）。
  focused 再質問でも「even-width/tabular digits」と確認
- 「Discord module 不在」→ 誤検出。identity SVG 本文に
  `samuido / unknown / activity not observed / never synced`
  （desktop は panel、mobile は open-row）が全 variant に存在。
  初回 audit は GitHub ページ右 rail を見て card 内 module を
  見落とした。focused 再質問では desktop/mobile とも YES
- 「owned stars 行なし」→ 誤検出。`179 stars owned · 53,555
  across 28 contributed repos` が vitals detail strip に存在
  （小 caption のため reviewer が判読不能だったのみ）
- 「メーター分母なし」→ 誤検出。`bar = commits · max 2.9k`、
  `per 3h bucket · peak 9`、streak/longestStreak、
  `18,970 in last year · 47.2% of all-time` が全て明記
- 「言語ラベルが brand 色」→ 誤検出。brand hue は segment bar
  rect と legend circle のみで、name/percent の text fill は
  中立色（#525c68 等）

dark variant の broad audit は実在しない文字列
（`Discord now offline` / `GLOBAL DATA sync … UTC` — SVG 本文に
非存在）を報告したため hallucination として破棄。dark も
SVG 本文の同一構造 + テストで検証済み。focused light audit
（desktop/mobile）では clipping・truncation・空 panel・裸の
`—` も検出されず、実質的な defect 指摘はゼロだった。

**残存する正直な留保**: 使用したのは free tier の軽量 VL
モデルであり、MiniMax-M3 等の強モデルによる再 audit は quota
回復まで未実施。ただし今回の audit で提起された全指摘は客観的
証拠で反証済みであり、R1–R6 の実装が正本へ反映されていることは
SVG 本文・ピクセル計測・158 テストで確認されている。
**#1393 視覚受入・v0.21.0 正式公開は引き続き人間の明示承認待ち**。

## 29.15 §29.14 候補の視覚評価 — R1 解釈是正・構図と視認性の再設計要求（2026-12-02、#1393）

### 判定と前提

`4195ea55`（`release-0-21-0` / §29.14 候補・v30-l-gauge R1–R6
修正版）は**視覚受入・正式公開ともに未承認**。本節を実装前の
確定評価・設計要件として Git 正本へ反映し、既存の正常な改善を
維持したまま、設計そのものの妥当性を評価して自律的に収束させる。

### 維持する既存の正常な改善

- **C1 コンパクトさ**: 同一実データ（2026-11-30 snapshot）で
  desktop 4 面合計 ≤ 952px・mobile ≤ 1,172px
- **R3 の誠実な分母**: streak の恣意的 `365-day` 分母廃止
  （`streak / longestStreak`）と last-year share 分母の明示
- **R5 の情報完全性**: desktop / mobile 双方で所有 stars と
  participated stars/repos を欠落なく表現（視認性・識別性は下記で是正）
- **R6 の未観測状態**: 裸の `—` を廃し、何が未観測かを明示する
  ラベル付き表記（`activity not observed` / `commits —` 等）
- **C3 配置（当時の要件）**: §26.2 の Discord 補助モジュール。現行要件としては §29.17 により撤回・置換された。
- **C12 データ契約・配信基盤・モーション契約**:
  `docs/domain/github-profile-data.md`、事前生成・静的配信・LKG・
  同期・監視、Stack マーキー・Selected Work アニメーション、§27
  once/forwards/reduced-motion 契約

### 是正対象（実装前の確定要件）

1. **§29.13 R1 の要求解釈是正（書体統一 ≠ 等幅フォント適用拡大）**:
   - §29.13 R1 の趣旨は「L GAUGE で再導入された等幅フォントによる
     書体不統一（sans と slashed-zero monospace の混在）の是正」で
     あり、等幅フォントを全数値へ拡大適用することではなかった。
   - `skills/numeric-typography` に従い、書体統一は設計された単一の
     sans-serif 書体ファミリーで行う。桁揃えが必要な比較・計測数値
     は monospace 置換ではなく同一ファミリーの
     `font-variant-numeric: tabular-nums` を用いる。`heroNum` /
     `stat` / `detail` の `mono: true` および散文中の `dataRuns()`
     による `<tspan font-family="ui-monospace...">` 差し替えを廃止する。
2. **Rank の説明追加による構図悪化の是正（R4 再設計）**:
   - §29.14 では rank ring 下に `commits·PRs·issues` /
     `reviews·repos·stars·followers` の 2 行列挙を押し込んだ結果、
     desktop では detail 罫線へ接触、mobile では stats 行へほぼ接触し、
     `all time` と ring の余白も圧迫された（C8 違反: テキスト追加に
     よる構図悪化）。
   - Rank の文脈（比較母集団・意味）は、内部スキーマ項目名の羅列
     ではなく、一見で「何のランクか」が伝わる簡潔な文脈表現と
     安定した空間配置で成立させる（P5 / C8 / C9）。
3. **指標の視覚的識別と実描画の構図欠陥の是正**:
   - vitals の commits / PRs / issues / stars（owned・participated）
     および activity-map のイベント種別等が、無差別な色ドットや
     単調なテキスト行ではなく、`skills/iconography-system` に沿った
     一貫した幾何アイコン・計器モチーフ・意味色で直感的に識別できる
     構成とする（P2 遵守: テキストの装飾着色ではなく、意味的グリフ
     と明確な階層で識別する）。
   - `v30-l-gauge/stacks-after/` の実描画監査で確認された構図欠陥も
     同一ラウンドで是正する:
     - `top-langs` desktop: `share of repository language bytes` が
       `PARTICIPATED` 凡例の `TypeScript` と衝突している
     - `activity-map` desktop: `30 events · per 3h bucket · peak 9` が
       右側 `RECENT EVENTS` 見出し上に置かれ、左の `LAST 72 HOURS`
       パルスとの帰属がずれている
     - `activity-map` mobile: `RECENT EVENTS` 上の区切り罫線が
       見出し・件数行へ極端に近接／干渉している
     - `identity` desktop/mobile: Discord モジュール内の `Discord never
       synced` の右下孤立による L 字空白、mobile での `samuido` と
       ステータスドットの接触
     - `vitals` desktop: streak 炎アイコンと `210` と `days` の間の
       不均衡な横余白、所有 stars 表現の視認性・識別性不足
4. **データの存在確認と視認性評価の混同の是正**:
   - §29.14 の re-audit 裁定では「SVG 文字列に存在する」「字幅が
     等幅である」というデータ存在・機械属性をもって、視認性・識別性
     の欠陥指摘を誤検出として棄却した。
   - 以後、データ存在確認（SVG テキスト・unit test）と視認性／構図
     評価（実描画画像の原寸目視・SVG `getBBox` 幾何衝突監査・独立
     視覚レビューの first-encounter / grounded critique）を明確に
     分離する。SVG に文字列が存在しても、小文字で埋もれる・隣接要素
     と衝突する・視覚的に識別できない場合は実 defect として修正する。
   - 特定外部レビューモデルの quota 回復を作業継続・完了の前提にしな
     い。既知の未達事項が残る限り自律作業を完了扱いしない。

### Skill 適用

- `aude-skills` 最新正式版 **v0.15.0** を適用（`skills/debug-execution`
  を verbatim vendor、`skills-lock.json`・`AGENTS.md` §10 更新）。
- `design-skills` 最新正式版 **v0.7.1** を維持し、`design-discipline`
  / `numeric-typography` / `iconography-system` / `composition-review` /
  `visual-review` / `motion-system` / `design-review-routing` を適用。

### Proof と承認境界

- **Proof**: 累積要件 C1–C12 + 本節 4 是正項目への適合、同一実データ
  による全 4 バリアント（desktop/mobile × light/dark）の完成画像
  （README 全体 + surface stack）と実モーション（`<img>` 埋め込み時系列
  + per-surface 途中状態監査）、寸法（desktop ≤ 952px / mobile ≤
  1,172px）・機能・配信性能の非退行。
- **承認境界**: 視覚受入と正式公開のみ人間の明示承認を必要とする。

## 29.16 §29.15 の実装・独立視覚レビュー・Proof（2026-12-02、#1393）

§29.15 の確定要件および `aude-skills` v0.15.0（`skills/debug-execution`）を反映し、`src/http/github-profile/{design,bands}.ts` へ実装・検証した（branch `1393m`, PR #1429）。

### 実装内容

- **R1 書体統一の是正（`design.ts`, `bands.ts`）**: `heroNum`/`stat`/`detail`/`data` の `mono: true` と散文中 `dataRuns()` の `<tspan font-family="ui-monospace...">` を全面廃止し、単一 sans-serif ファミリー＋`font-variant-numeric: tabular-nums` へ統一（`skills/numeric-typography`）。
- **Rank 構図の再設計（R4）**: 内部スキーマ 7 項目列挙の詰め込みを廃止。desktop は縦罫線 `x=582` で区切る専用 `GITHUB RANK` カラムとし、vendored `calculateRank` と一致する到達度 `1 - percentile/100` のリング横に `Top 39.8% / all-time model / 7 activity metrics` を配置。mobile もリング横 2 行構成に収束。
- **指標の視覚的識別と空間整合**: `design.ts` に `ICON` / `iconCenterY` を再定義し、16×16 / 1.55px stroke の統一幾何アイコン（flame / commit / PR / issue / star / repo / lock / event-type 各種）を導入。desktop `vitals` 下段は 4 主指標（commits / PRs / issues / stars owned）＋ `x=582` 縦軸揃いの participated scope（`53,555 stars / across 28 contributed repos`）。`top-langs` フッター衝突・`activity-map` キャプション帰属ずれ・mobile 罫線干渉・Discord 内部空白と mobile マージン軸配置を全て是正し、desktop のバー左軸を `x=200` で統一、集約行バーをニュートラル色化して実名リポジトリの視認性を回復。
- **モーション途中フレームの修正**: 実データ `<img>` モーションシート目視で検出した `vitals` ネスト `<svg>` アイコンの `gp-pop` 原点ドリフトを `gp-rise` へ修正し、全 4 surface で途中フレーム破綻ゼロを確認。

### 検証と Proof

- **ユニットテスト**: `pnpm vitest run src/http/github-profile/` 158/158 pass（`ui-monospace` 不在・`tabular-nums`・アイコン・Rank・owned/participated stars・未観測状態を固定）。
- **寸法非退行（2026-11-30 実データ）**: desktop **944px** ≤ 952px（136+196+156+456）、mobile **1,168px** ≤ 1,172px（156+324+232+456）。
- **配信サイズ・性能**: desktop 61,159 B（+2.6%）・mobile 57,546 B（+3.3%）。事前生成・R2 静的配信・LKG・同期・監視・Camo 経路・Stack マーキー・Selected Work は無変更。
- **幾何・モーション監査**: settled 実データ 16 SVG + エッジ状態 8 SVG + 途中フレーム 16×7 時点ですべて **0 issues**。`scripts/capture-github/profile-motion.mjs --check` 16/16 PASS。
- **独立 2 パス視覚レビュー**: Round 1 `REVISE`（mobile 行間/PR 右揃え、`bar = commits` 境界、Streak→Contributions 余白等の 6 defect + 2 提案）を全件修正後、Round 2 で全 4 バリアント **`APPROVE`**（特定外部レビューモデルの quota に依存しない独立検証）。
- **Proof パッケージ**: `docs/verification/github-profile/v31-unified-gauge/`（`stacks-before/`, `stacks-after/`, `after/readme-*.png`, `after/motion-*-sheet.png`, `after/capture-report.json`, `motion/*-sheet.png`, `motion/motion-report.json`, `README.md`）。

**残ゲート**: #1393 の視覚受入および v0.21.0 の正式公開は人間の明示承認待ち。

## 29.17 v31 視覚受入差戻し — 単一プロフィールと補助情報の空間分離・Rank 是正（2026-12-02、#1393 / #1433）

### 判定・適用範囲

v31（PR #1429、release candidate PR #1432）は視覚受入不合格。既存の C1–C12 および正常な改善を維持し、本節と矛盾する §24・§26.2・§29.11–§29.16 の配置・Rank 表現の規定を本節で置き換える。過去の実装・検証記録は履歴であり、新しい受入の証拠ではない。

### C3 — 情報の統合と空間の分離

一人のプロフィールを表示する。GitHub と Discord のサービス単位で本人情報を二つに分けない。一方、desktop の左右のレイアウト分割は維持する。分割の基準はサービスではなく、情報の役割である。

| 左：本人情報 | 右：変動情報・補助統計 |
| --- | --- |
| 単一の avatar、名前、自己紹介、本人と対応付けた Discord presence badge | Discord の現在のアクティビティ、および同じプロフィールに属する補助統計 |

- 左の本人情報は一つの視覚的なまとまりとし、右側で avatar・名前・自己紹介を重複させない。Discord の識別とオンライン状態は明瞭なバッジとして表現する（avatar との対応を示す）。idle / DND / offline / 未観測も誠実に区別する。
- 右側はアクティビティやその他の補助統計を表示するためのレイアウト領域であり、Discord 独立プロフィールでも Discord 専用カードでもない。サービス固有の囲み・独立 panel を廃止し、共通のグリッド・余白・タイポグラフィ・意味のある区切りで全体を構成する。
- アクティビティを左の名前・自己紹介の下に一列で追加する構成は desktop の解としない。右側に独立した空間を割り当てることで、内容量が変動しても本人情報と全体構図が縦に伸びたり崩れたりしないようにする。
- 右側に置く補助統計の具体的な選択・配置、列幅、座標は構図設計の裁量とする。既存の vitals・activity-map 等の主要情報を無目的に重複・移動させない。mobile は情報役割を維持して幅に応じて再グリッドする。
- activity 有無・長文・未観測・取得失敗・対応済みの複数 activity に対し、決められた高さの中で構図を成立させる。非アクティブ時は不自然な空白や孤立したラベルを残さず、未観測と区別する。実データのない統計・状態を捏造しない。GitHub/Discord の観測時刻・鮮度の独立性は維持する。
- C1 の全体寸法上限（desktop 952px / mobile 1,172px、同一実データ）を維持し、既存機能とデータ契約・事前生成・静的配信・LKG・同期・監視・Stack/Selected Work の契約を維持する。

### C8/C9 — Rank の視覚階層

大きくする対象は Rank の専用カラムや文字説明ではなくリング自体である。現行の desktop 半径 23px / mobile 半径 18px を基準にリング自体を明確に拡大し、Rank を一見で識別できる主計器として構成する。リング・評価文字・percentile・補助説明の主従を明確にし、他計器との空間配分を見直す。説明の追加、囲み、領域の拡大だけでは受入不可。比較の意味を失わず、全体の寸法・階層と整合させる。

### Rank 算出の整合性

過去の A 表示と現行の B 表示の差異を、表示変更とは独立して解明する。過去の実装・契約・保存済み入力を特定し、集計期間・対象・private contributions・7 入力・欠損値・重み・閾値・vendor 実装との整合を照合する。同一入力で旧・現行の算出結果を比較し、実データの変化と計算回帰を分離する。取得可能な証拠を用いて不整合を是正し、正しい結果を回帰テストで固定する。A をハードコードしたり評価を恣意的に上げたりしない。B が正しい場合は再現可能な根拠を示す。過去の入力が取得できない場合はその限界を記録し、比較可能な入力で検証する。データの意味論変更が必要な場合のみ `docs/domain/github-profile-data.md` と同期する。

### 全体整合・受入条件

構図全体で余白・グリッド・書体・数値・アイコン・罫線・色面・状態表現・モーションを共通の視覚ルールに揃える。局所的な例外の積み重ねによる修正を避け、必要な共通プリミティブを是正する。既存の正常な改善は維持する。

Proof:
- 同一実データによる v31 との desktop/mobile × light/dark 完成画像比較（README 全体・surface stack）。リングの実寸増加と視覚階層、単一プロフィール、左本人情報と右変動情報の構図、共通スタイルを確認する。
- Discord のオンラインバッジ、activity あり・なし・長文、offline/idle/DND、未観測等の状態比較。状態間で高さ・本人情報の位置が安定し、右側の構図が成立することを実描画で確認する。
- Rank の旧・現行比較、算出根拠、回帰テスト。既知の不整合を未解明のまま完了扱いしない。
- 変更範囲の契約テスト・モーション・データ配信の非退行。独立視覚レビューは上記の意味的・造形的条件を評価する。文字列の存在、衝突ゼロ、CI PASS、独立レビュー APPROVE は単独で視覚受入の代替にならない。

通常 ticket PR の検証は変更範囲に応じた最小十分なものとし、全体検証・freeze・attestation は修正候補の収束後に集約する。#1393 の視覚受入と #1432 の main マージ・タグ・公開は引き続き人間の明示承認を要する。

## 29.18 §29.17 の実装・Rank 回帰解消・独立視覚レビュー・Proof（2026-12-02、#1433 / #1393）

§29.17 の差戻し要件を branch `1433`（PR #1434 → `release-0-21-0`）で実装・検証した。

### Rank 算出回帰（A → B）の独立原因解明と是正

- **原因**: Issue #933（`c5a7bef5`）で `src/vendor/github-readme-stats-fast/calculateRank.ts` を移植した際、上流 `Pranesh-2005/github-readme-stats-fast@8e2c76e5` の `src/calculateRank.js`（`anuraghazra/github-readme-stats` と byte-for-byte 同一）とは異なる独自係数・重み（`mu=5.5, sigma=1.5, lambda=0.05`, 重み合計 40）が誤記され、#1245/#1262 がその誤記版を現行として採用していた。
- **是正**: `src/vendor/github-readme-stats-fast/calculateRank.ts` を上流 `8e2c76e5` と厳密一致する式へ復元し、`src/http/github-profile/works/stats-source.ts` / `src/http/github-readme-stats/card-source.ts` で保存済み `rank.inputs` から正規評価するよう統一。`docs/domain/github-profile-data.md` §3.1 も同期更新した。
- **同一入力比較（2026-12-02 本番実データ）**: 誤記版 `B+ (39.8%)` → 上流一致復元後 **`A+ (10.0%)`**（`src/vendor/github-readme-stats-fast/__tests__/calculateRank.test.ts` 6 tests + `scripts/sync-github/stats.test.mjs` 11 tests で固定）。

### §29.17 C3・C8/C9・共通プリミティブの実装

- **C3（左：単一本人情報 / 右：変動情報＋補助統計）**:
  - Discord 独立パネル・枠線・重複 handle（`samuido`）を廃止。
  - 左（desktop cols 0–6）に単一の avatar seal＋角のノックアウト付き状態ドット（`statusMark`）＋`rebuildup`＋コンパクトなインライン Discord プレゼンスバッジ（`presenceBadge`）＋タグライン＋独立した `GitHub synced` を配置。
  - 12 列ガターの静かな縦ヘアライン（`gutterMid(spec, 7)` = `x=464`）を挟み、右（cols 7–11）に固定高の動的 `ACTIVITY` スロット（`Discord synced` 独立維持、長文未分割トークンの文字単位省略、複数 activity の `+N more` 非欠損、非アクティブ／オフライン／未観測の誠実な区別）と、他サーフェスと重複しない補助統計 3 項目（`owned repos` / `followers` / `reviews (1y)`）を共通 `metricCell`・16×16 幾何アイコンで配置。
  - mobile は役割順（本人 → `ACTIVITY` → 補助統計）を保ち再グリッドし、全 9 状態で desktop `140px` / mobile `168px` の厳密固定高を維持。
- **C8/C9（Rank リング自体の拡大と視覚階層）**:
  - `design.ts` に `gutterMid` と `TYPE.rankGrade`（26px desktop / 22px mobile, weight 800）を追加。
  - Rank リング自体を desktop `r=23px` → **`r=37px`（`sw=7px`, 外径 81px, +61%）**、mobile `r=18px` → **`r=28px`（`sw=6px`, 外径 62px, +56%）** へ明確拡大し、`ring → A+ → Top 10.0% → all-time GitHub` の明快な階層で主計器化。desktop の区切りヘアラインは `gutterMid(spec, 8)`（`x=528`）で下段 participated scope と縦軸一致。

### 検証・Proof・独立視覚レビュー

- **テスト・ゲート**: `pnpm vitest run src/vendor/github-readme-stats-fast/ src/http/github-profile/ src/http/github-readme-stats/`（14 files / 180 tests PASS）、`node --test scripts/sync-github/stats.test.mjs`（11/11 PASS）、`node scripts/capture-github/profile-motion.mjs --check`（16/16 PASS）、`node scripts/audit/profile-frames.mjs`（16×7 時点 `TOTAL issues=0`）、`typecheck` / `architecture:check` / `docs:contamination:check` / `lint:check` / `format:check` 全 PASS。
- **寸法・配信非退行（2026-12-02 実データ）**: desktop **944px** ≤ 952px（v31 比 +0px）、mobile **1,168px** ≤ 1,172px（v31 比 +0px）。全 52 SVG 静的 `getBBox` 衝突 0 件。実 `github.com/rebuildup` README 全体静止画 4 バリアントすべて `broken=0`・`inkMin ≥ 0.09`。
- **独立 2 パス視覚レビュー**: **`APPROVE`**（P0: 0 / P1: 0 / P2: 3 非ブロッキング）。
- **Proof パッケージ**: `docs/verification/github-profile/v32-profile-rank/`（`stacks-before/`, `stacks-after/`, `states/`, `after/`, `motion/`, `metrics-summary.json`, `README.md`）。

**残ゲート**: #1393 の人間視覚受入および PR #1432 の `release-0-21-0` → `main` 正式公開・タグ作成は未承認のまま維持する。

## 29.19 v33 追加要件 — Discord 状態重複解消・連続動画モーション検証・意味論整合（2026-12-02、#1435 / #1393）

v32（#1433 / PR #1434）の単一プロフィール・拡大 Rank リング・上流 `calculateRank` 復元を維持しつつ、以下 3 領域の追加要件を実装前に本節へ確定する。

### 1. Discord 状態表示の重複解消（右側統合の決定）

- **廃止**: `rebuildup` 名前横のインライン Discord プレゼンスバッジ（ピル枠）を廃止する。
- **維持**: アバター右下の状態インジケーター（`statusMark`: Online 緑丸 / Idle 琥珀三日月 / DND 赤バー / Offline 灰中抜き丸 / Unobserved 灰破線丸）は維持する。
- **統合先の比較と決定**:
  - **案 A（左側補助情報への統合）**: 静的な本人情報列（avatar / handle / tagline / GitHub stamp）に動的な Discord 状態行を再混入させることになり、役割分割（左＝本人・右＝変動情報と補助統計）が濁る。また mobile の 400px 幅では avatar 横の縦積みが過密になる。
  - **案 B（右側アクティビティ領域ヘッダへの統合 — 採用）**: 右側アクティビティ領域の見出しを `[Clyde] DISCORD · <Status>`（`Online` / `Idle` / `DND` / `Offline` / `Unobserved`）＋右寄せ独立鮮度 `Synced <JST>`（未同期は `Never synced`）へ統合する。左列は完全な単一本人情報として静謐に保ち、右側ヘッダと直下のアクティビティ行が 1 対 1 で対応する。
  - **不変条件**: 専用カード・囲み枠・重複 handle（`samuido`）は再導入しない。非アクティブ時の状態文言もヘッダと重複させず、`No active activity`（Online/Idle/DND 無活動）・`No live activity`（Offline 確認済）・`Activity not observed`（stale / unavailable）の 3 種を明確に区別する。全 9 状態で desktop `140px` / mobile `168px` の固定高・本人情報配置を不変に保つ。

### 2. 出現アニメーションの実再生・実 README 視認性の再評価

§27.2・§27.8 の実測を踏まえ、**SVG 単体の再生品質**と**実 GitHub README 閲覧時の視認可能性**を明確に分離して契約化する:

| 閲覧経路 | 実測挙動（Chromium / 実 `github.com/rebuildup`） | 契約上の位置づけ |
| --- | --- | --- |
| **Layer 1: SVG 単体・`<img>` 埋め込み** | 0ms〜約 1.4s で全 4 surface が階層順に出現（`scripts/capture-github/profile-motion.mjs --check` 16/16 PASS、途中フレーム幾何問題 0）。 | 30fps 以上の等速・無編集 MP4 で開始〜完了の連続品質を保証する。 |
| **Layer 2: 実 `github.com/rebuildup` 通常スクロール（cold / warm cache）** | GitHub GFM sanitizer が `loading="lazy"` を除去し全画像が eager load（warm ~0.1s / cold ~0.8–2.0s）。`Selected work` 配下の Profile 4 surface は初期ビューポート外（desktop `top=992–1499px`, mobile `1573–2093px`）にあり、Blink はオフスクリーン読込完了時点で一度きりの CSS `@keyframes`（≤1.8s）を開始するため、上部に 1–3 秒留まってから通常スクロールすると到達時には完成状態へ収束済み（`diffVsFinalPx = 0`）。一方、初回読込中の即スクロール（`diffVsFinalPx: 8486→5160→325→0`）や縦長ビューポートでは視認される。 | GitHub/Camo/SVG 制約（`<img>` 内 SVG は親スクロールを観測不可、`loading="lazy"` 不可）の下で、**無条件ループ化（`infinite`）や過剰遅延（読込直後の空白化）による回避は禁止**。完成状態（settled）を一次の閲覧体験とし、一度きりの出現演出は読込直後に視界内へ入った場合の progressive enhancement として維持する。実 README の cold/warm スクロール動画（30fps 以上 MP4）で実際の見え方を誠実に証跡化する。 |

### 3. 残存する意味論・正本間不整合の是正

1. **Rank の `all-time` 表記と `reviews` 1 年窓の矛盾解消**: `rank.inputs.reviews` は 1 年窓（`reviewsY1`）であり `stars`/`followers` は現在累計であるため、データ正本 §1 原則 3（「`all-time` は `window=allTime` の指標にのみ使う」）に従い、`vitals` の Rank 補助表記を `all-time GitHub` から **`weighted standing`**（入力欠損時は `inputs unmeasured`）へ改める。
2. **Mobile 補助統計の期間・集計範囲欠落の解消**: `identity` モバイル下段の補助統計を `repos` / `reviews` から desktop と同一の **`owned repos`** / **`followers`** / **`reviews (1y)`** へ統一し、集計範囲・窓を欠落させない。
3. **Rank 算出と表示丸めの責務分離**: `src/vendor/github-readme-stats-fast/calculateRank.ts` および `scripts/sync/github-stats.mjs`（`calculateRankLegacy`）は上流 `src/calculateRank.js` と同じく**未丸めの厳密浮動小数 `percentile = rank * 100`** を返し、閾値判定・リング弧角は厳密値で評価する。小数第 1 位への丸め（`toFixed(1)`）は描画層（`bands.ts`）のみの責務とする。
4. **データ正本（`docs/domain/github-profile-data.md`）の同期**: §3.1 に混合窓・未丸め責務を明記し、§7.1 に残存していた旧 #1349 Discord パネル／`samuido`／アバタードット禁止の記述を現行単一プロフィール＋右側統合構成へ更新する。

### Proof 要件（#1435）

- Discord 配置変更前後（v32 vs v33）および全 9 状態×4 バリアントの実描画画像。
- 各 surface（`identity` / `vitals` / `top-langs` / `activity-map`、desktop & mobile）の出現開始〜完了を連続撮影した **30fps 以上・等速・無編集 MP4**。
- 実 `https://github.com/rebuildup` を開き通常スクロールで各 surface を閲覧する **30fps 以上・等速・無編集 MP4**（cold cache / warm cache、desktop & mobile）。
- 実再生・視認可能性の実測レポートおよび契約テスト・独立視覚レビュー・リリース候補再検証。

**承認境界**: #1393 の人間視覚受入および #1432 の `main` マージ・タグ・正式公開は引き続き未承認のまま維持する。

### 実装・検証サマリ（#1435、2026-12-02）

- **実装**: `src/http/github-profile/data/bands.ts`（`presenceBadge` 廃止・右側 `discordHeader` 統合・非アクティブ `No live activity` 非冗長化・mobile 補助統計 `owned repos` / `reviews (1y)` 復旧・Rank `weighted standing` 化）、`src/vendor/github-readme-stats-fast/calculateRank.ts`・`scripts/sync/github-stats.mjs`（未丸め厳密 `rank * 100` 返却へ統一）。
- **テスト・ゲート**: `vitest` 14 files / 180 tests PASS、`scripts/sync-github/stats.test.mjs` 11/11 PASS、`scripts/capture-github/profile-motion.mjs --check` 16/16 PASS、`scripts/audit/profile-frames.mjs` 16×7 時点 `TOTAL issues=0`、静的 `getBBox` 全 52 SVG 衝突 `0`、寸法 Desktop **944px** ≤ 952px・Mobile **1,168px** ≤ 1,172px（v32 比 +0px）。
- **Proof & 30fps MP4 動画**: `docs/verification/github-profile/v33-discord-motion/`（v32 vs v33 比較、Discord 全 9 状態×4 バリアント、30fps 等速無編集 MP4 15 本 — Layer 1 単体 10 本 + Layer 2 実 `github.com/rebuildup` スクロール 5 本、`videos/video-report.json`, `metrics-summary.json`, `README.md`）。
- **独立 2 パス視覚・映像レビュー**: **`APPROVE`**（P0: 0 / P1: 0 / P2: 5 非ブロッキング、うち証跡数値由来表記を即時反映）。

## 29.20 GitHub README 通常閲覧で視認可能な局所アンビエント計器モーションの確立（2026-12-02、#1439 / #1393）

v33（#1435）で実測した「GitHub GFM sanitizer が `loading="lazy"` を除去するため、初期ビューポート外の Profile 4 surface は通常スクロール到達時に一度きりの出現演出が完了済み（`diffVsFinalPx = 0`）になる」という事象に対し、要求の再定義だけで済ませず、**実際の GitHub README 通常閲覧体験を判断基準**として実現可能な方式を比較し、採用方式と受入条件を本節に確定する。v33 の構図・寸法（desktop ≤ 952px / mobile ≤ 1,172px）・Discord 状態表示・Rank 整合性は一切変更しない。

### 1. 方式比較（GitHub README / Camo / `<img>` SVG 制約下）

| 方式 | 実 `github.com/rebuildup` 通常スクロール視認性 | 静止画品質・可読性・データ誠実性 | 採否と理由 |
| --- | --- | --- | --- |
| **案 A: 現行（一度きりの出現演出のみ）** | 到達時 `diffPx = 0`（視認不可） | 良好 | **不採用** — 通常閲覧では動きが一切見えず、単体 SVG 再生成立と実 README 閲覧体験の乖離が解消しない。 |
| **案 B: 完成状態維持＋意味に紐づく局所アンビエント計器モーション** | 到達後も常時視認可能（瞬間最大変化面積 `< 1%`、6.5s 累積 `1.49%`） | **最良** — 全テキスト・数値・ラベル・バー長・Rank 弧は 100% 静止・実測値固定。任意フレームの静止画も完成状態と一致。 | **採用** — 静止品質・可読性・データ誠実性を一切損なわず、通常スクロール閲覧時に精密計器としての生きた質感を提供できる。 |
| **案 C: ゲージのみ周期再描画（バー・弧を 0→実測値へ周期リセット）** | 視認可能（6.5s 累積 `5.35%`、瞬間最大 `top-langs 12.5%` 消失） | **不可** — 周期的にバーや Rank 弧が 0% へ空になり実測値を一時的に偽るうえ、読書中に大面積が明滅し注意を奪う。 | **不採用** — データ誠実性と可読性を損なう。 |
| **参考棄却: 全体再出現 / 固定遅延ハック** | 不安定（固定遅延は初期到達時に空白化） | **不可** — 読解阻害・空白画面・装飾過多。 | **不採用**（制約で明示禁止）。 |

### 2. 採用方式（案 B）の設計契約

1. **出現演出の維持**: 既存の 1 回限り出現演出（`rise` / `fade` / `pop` / `settle` / `drawx` / `drawy` / `drawarc`、≤1.8s）は、即スクロール・縦長ビューポート・単独 `<img>` 埋め込み向けにそのまま維持する（出現系 role への `infinite` 適用は禁止）。
2. **局所アンビエント role（完成後 `delay ≥ 1.6s` から開始、テキスト・レイアウト不動）**:
   - **`gp-halo`**（3.6s 周期、前半 45% で穏やかに拡散フェード・後半 55% は静止休止、base `opacity="0"`）:
     - `identity`: Discord が**ライブ状態（`online` / `idle` / `dnd`）の時のみ**アバター右下状態ドット周囲に同心円ハロー。**`offline`・`unobserved` では描画しない**（状態の誠実性を担保）。
     - `activity-map`: `LAST 72 HOURS` のピーク点（`peak > 0` の時のみ）周囲に穏やかなレーダー波紋。
   - **`gp-breath`**（3.4s 周期、移動・拡縮なしの極小輝度呼吸）:
     - `identity`: アクティブな Discord activity がある時のみ波形アイコン。
     - `vitals`: `currentStreak > 0` の時のみ炎マーク（ゼロ／未計測時は静止）。
   - **`gp-sheen`**（5.2s 周期、約 1.4s で通過し約 3.8s は静止休止、base `opacity="0"`、`clip-path` で計測済みバー領域内部へ厳密クリップ）:
     - `vitals`: `CURRENT STREAK` / `CONTRIBUTIONS` の塗潰しバー内部（`frac > 0` 時のみ）。
     - `top-langs`: 主表示 **`ALL REPOS`** バー内部のみ（従属 `OWNED` / `PARTICIPATED` は静止させ主従を維持）。
     - `activity-map`: 最上位実名 repo バー内部のみ（先頭行かつ非 `dim`・`commits > 0` 時のみ）。
   - **`gp-arcgleam`**（5.2s 周期、約 1.6s で到達弧に沿って光沢セグメントが通過し約 3.6s 静止休止、base `opacity="0"`）:
     - `vitals`: `GITHUB RANK` の**到達済み弧の上**を短い光沢弧が滑走（下層の紫到達弧・`A+`・`Top 10.0%` は常時 100% 不動、`rankPercentile === null` 時は非描画）。
3. **アクセシビリティ・静的フォールバック**:
   - 全アンビエント class を `@media (prefers-reduced-motion: reduce)` で `animation: none !important` とし、加算オーバーレイ（`gp-halo` / `gp-sheen` / `gp-arcgleam`）は base `opacity="0"` のため reduced-motion・CSS 非対応環境では余計な残像なく完全な静止計器のみが表示される。
   - すべての `<svg>` で属性重複のない厳密な XML 妥当性を保証し、静的 `getBBox` および途中フレーム幾何監査で衝突 `0` を維持する。

### 3. 受入条件と Proof（#1439）

- **比較動画**: 案 A / 案 B / 案 C の実 `github.com/rebuildup` 通常スクロール **30fps 等速・無編集 MP4** と変化面積・視認性の定量比較。
- **実 README 通常閲覧視認性**: 採用案 B による実 `github.com/rebuildup` 通常スクロール（cold / warm / light / mobile + Discord online ライブ状態）の **30fps 等速・無編集 MP4** で、通常閲覧中にモーションが視認でき、かつ全数値・テキスト・バー長・Rank 弧が一切欠損・明滅しないこと。
- **非退行**: v33 の構図・寸法（Desktop 944px / Mobile 1,168px）・Discord 全 9 状態固定高・Rank 整合性・`prefers-reduced-motion: reduce`（document-mode `animated === 0`）・契約テスト全 PASS・独立視覚／映像レビュー `APPROVE`。

**承認境界**: #1393 の最終視覚受入および PR #1432 の `main` マージ・タグ・正式公開は未承認のまま維持する。

### 4. 実装・検証サマリ（#1439、2026-12-02）

- **実装**: `src/http/github-profile/motion.ts`（`AmbientRole` 4 種 `gp-halo` / `gp-breath` / `gp-sheen` / `gp-arcgleam`、`SHEEN_GRADIENT_DEF`、`0%{opacity:0}` 待機契約、`@media (prefers-reduced-motion:reduce)` 全 11 class 停止）、`src/http/github-profile/data/bands.ts`（未変換外側 `<g clip-path="url(#...)">` による塗潰し領域内厳密クリップ、状態連動ゲーティング、XML 属性非重複）、`src/http/github-profile/data/bands.test.ts`・`scripts/capture-github/profile-motion.mjs`（§29.20 契約回帰テスト・局所アンビエント上限 `< 2.5%` ゲート）。
- **検証・ゲート**: `vitest` 14 files / 180 tests PASS、`scripts/sync-github/stats.test.mjs` 11/11 PASS、`scripts/capture-github/profile-motion.mjs --check` **16/16 PASS**（全 16 バリアント `docReduce=0`）、`scripts/audit/profile-frames.mjs` 16×7 時点 `TOTAL issues=0`、`scripts/check-reduced/motion.mjs` OK、静的 `getBBox` 衝突 `0`、寸法 Desktop **944px** ≤ 952px・Mobile **1,168px** ≤ 1,172px（v33 比 +0px）。
- **Proof & 30fps MP4 動画**: `docs/verification/github-profile/v34-ambient-motion/`（3 方式比較 3 本 + 実 `github.com/rebuildup` 通常スクロール 5 本 + 単独 surface 4 本の計 12 本の 30fps 等速無編集 MP4、完成スタック静止画 4 枚、`comparison-report.json`, `proof-summary.json`, `README.md`）。
- **独立 2 パス視覚・映像レビュー**: **`APPROVE`**（P0: 0 / P1: 0 / P2: 4 非ブロッキング、うち正本数値表記・JSDoc 同期・動画補足注記を即時反映）。

## 29.21 タイポグラフィスケール再設計 — 数値の過剰強調の解消（2026-12-02、#1393 / PR #1441）

v34 の情報構成・データ整合性・アンビエントモーションを維持したまま、Current Streak / Contributions の数値が過剰に巨大化していた視覚的不整合を解消する。トークンを「使っていること」ではなく、**全プロフィールを通した実際の視覚的統一感**を受入基準とする。

### 1. 問題

旧 `heroNum` は Desktop 50px / Mobile 40px で、セクション見出し（`display` 22px）の約 2.3 倍、プロフィール名（`hero` 30px）の約 1.7 倍だった。ラダー上の位置を持たず、レンダラー側に `heroLs`（-1.2 / -0.9）と専用の数値幅テーブル `heroNumWidth` が並存し、サイズ・字間・幅推定がトークンと実装に分断されていた。

### 2. 採用した共通ラダーと役割対応

サイズ・字間・行間は **T0〜T6 の一段のラダー**のみが供給し、役割はそこへ投影する（Desktop / Mobile の 2 投影、役割ごとの `msize` パッチは廃止）。行間は常に 4px ベースライン grid の整数倍。字間は段が上がるほど締まるが、大文字 kicker のみ意味として正の値を許す。

| 段 | Desktop / Mobile | track | lh | 対応する意味的役割 |
|---|---|---|---|---|
| T0 | 12 / 13px | 0 | 16 | `caption`（400）, `label`（500）, `kicker`（700 / +1.2 のみ） |
| T1 | 14 / 15px | 0 | 20 | `body`（400）, `strong`（700）, `data`（600 / tabular）, `title`（700 / +1.2） |
| T2 | 16 / 16px | -0.1 | 20 | `detail`（700 / tabular）, `surface`（700 / +0.6）, `unit`（500） |
| T3 | 20 / 19px | -0.2 | 24 | `stat`（700 / tabular） |
| T4 | 24 / 22px | -0.3 | 28 | `display`（700 / +1.2）, `rankGrade`（700） |
| T5 | 28 / 26px | -0.5 | 32 | **`heroNum`（700 / tabular）** |
| T6 | 32 / 29px | -0.6 | 36 | **`hero`（800 / 本人名）** |

階層の判断: 本人名を最上位 T6 に置き、計測数値をその一段下 T5、セクション見出しと Rank 評価を T4、集計指標を T3、単位・詳細を T2、本文を T1、注記を T0 とする。数値のウェイトを 800→700 に下げ、名義のみ 800 を保持することで、「数値が主役を奪う」状態を構造的に解消する。単位（`days` / `all time`）は数値と同じベースラインに T2 で結合し、幅推定は全テキスト共通の `flowWidth` と役割の track から求める。炎アイコンは `ICON.lg` / `ICON.md` のトークン尺寸に揃える。

### 3. 同一データ・同一倍率の比較と採否

証跡: `docs/verification/github-profile/v35-typography/`（全 4 バリアントの静止画、各案の `type-scale.json` / `manifest.json`）。

| 案 | 数値 / 名義 | 視覚評価 | 採否 |
|---|---|---|---|
| 現行 | 50 / 30px・800 | 数値が面を支配し、名義・セクション見出しとの階層が破綻。 | 不採用 |
| A（抑制的最小） | 32 / 32px・800 | 巨大多値は改善するが数値と名義が同格で、依然として数値主導。 | 不採用 |
| **採用** | **28 / 32px・700 vs 800** | 名義が明確な主役、数値は十分大きく計器として功能し、単位・バー・キャプションとの関係が自然。 | **採用** |
| C（過小） | 24 / 32px・700 | 数値がセクション見出しと同格になり、Vitals の計器としての存在感が失われる。 | 不採用 |

### 4. トークンと実装の責務分離（棚卸し）

- 廃止: `heroNumWidth`（数値専用の第 2 の幅テーブル）→ `measuredFigureWidth` は `flowWidth` + 役割 track に統一。
- 廃止: 呼び出し側の `ls: -1.2 / -0.9 / 1.2 / 1.1 / 1.0` 上書き → `hero` / `kicker` 役割へ集約。`bands.ts` に `ls:` は残存しない（`scripts/check-github/profile-typography.test.mjs` が固定）。
- アイコン: 炎の 30 / 24px の直書きを `ICON.lg` / `ICON.md` へ置換。
- Mobile: `typeTable()` が同じ段をモバイル・ラダーへ再解決し、役割ごとの `msize` は存在しない。

### 5. 受入条件と非退行

- 同一データ・同一倍率で現行案と 3 案を比較し、採用案の全プロフィール静止画（Desktop / Mobile × Dark / Light）を提示する。
- 桁数変化（`7` / `999`、`1,234` / `1,234,567`）でも幅・高さ・配置が不変で、単位・キャプションとの衝突がないこと。
- v34 の構図・Discord 状態・Rank 整合性・データ値・モーション（§29.20）を変更しない。既存寸法は上限として扱い、空白確保のための固定は行わない。
- `design.test.ts`（ラダー単調性・役割階層・モバイル再解決）、`bands.test.ts`（トークン由来のサイズ）、`scripts/check-github/profile-typography.test.mjs`（実装側上書きゼロ）、全 vitest、motion gate、typecheck / lint / format / architecture / contamination が PASS すること。

**承認境界**: 本節の採用は自律検証の完了であり、#1393 の人間による最終視覚受入および PR #1432 の `main` マージ・タグ・正式公開の承認ではない。いずれも未承認のまま維持する。

## 29.22 Status 右側ブロックのコンパクト化 — 左右バランス改善（2026-12-02、#1446）

v0.21.0 最終視覚受入に向けた微調整。§29.17–§29.21 の情報構成・データ整合性・タイポグラフィラダー・アンビエントモーションを維持したまま、identity バンド右側（Discord activity + 補助統計）の占有面積を縮め、左側の本人情報に対する視覚的重量を是正する。構造全体の再設計は行わない。

### 変更内容（desktop のみ）

- activity スロットの 2 行 baseline を `y0+27 / y0+44` → `y0+25 / y0+42`、単一行・非アクティブ状態の光学中心を `y0+35` → `y0+34` に集約。
- 補助統計の区切り hairline を `y0+55` → `y0+52`、数値 baseline を `+22` → `+18`、単位 baseline を `+37` → `+32`（rule 基準）に引き上げ、統計ブロック全体を 5–6px 上方へ集約。
- 左右を分ける縦 hairline の下端を `y0+96` → `y0+90` に追随。
- 結果として desktop identity バンド高は **140px → 132px**（全 9 Discord 状態で同一・状態不変は維持）。右カラムのインク占有は約 99px → 約 91px に縮小し、左カラム（約 77px）とのバランスが改善する。モバイルは再グリッド契約どおり変更なし（168px 固定高を維持）。

### 維持した契約

- 文字サイズ・太さ・タイポグラフィラダー（§29.21 T0–T6）・行間は不変。余白・グルーピング・レイアウトのみの調整。
- 情報・機能・アニメーション（§29.20 局所アンビエント 4 種）・`metricCell` 共有セル文法・全 9 状態の固定高・非アクティブ時の誠実な状態区別（`No active activity` / `No live activity` / `Activity not observed`）を維持。
- C1 寸法上限（desktop ≤952px / mobile ≤1,172px）は desktop 合計が 944px → 936px に縮小し、より余裕を持つ。

### Proof

- `docs/verification/github-profile/v36-status-compact/` — 同一実データ（本番 D1 snapshot、presence=Offline）による修正前後の実 `github.com/rebuildup` README 静止画 4 バリアント比較と Status 部分クローズアップ、寸法メトリクス。
- 契約検証: `src/http/github-profile/` + `src/http/github-readme-stats/` vitest、`scripts/capture-github/profile-motion.mjs --check`（16/16）、lint / format / typecheck / architecture / contamination。

**承認境界**: 本節の変更は ticket PR 統合と最終候補の再 freeze・リリースゲート再確立までを範囲とし、#1393 の人間による最終視覚受入および PR #1432 の `main` マージ・タグ・正式公開の承認ではない。いずれも未承認のまま維持する。

## 29.23 v0.21.0 最終視覚受入とリリース（2026-12-03、#1393）

§29.22 までの構成（L GAUGE 系統の統一ゲージ・単一プロフィール左＋右側変動情報・Discord 状態の右ヘッダ統合・Rank リング実寸拡大・タイポグラフィラダー・局所アンビエントモーション）に対し、owner が最終候補 `51c20bc719f95fcf8c5dedb6f2fe18ea6a1e868e` の視覚受入を明示承認した（PR #1432 comment `7352983018`、2026-12-03 JST「はい 承認してリリースしましょう」）。

### 受入の範囲

- 承認対象: #1393 最終視覚受入、release PR #1432 の `main` マージ、merge commit `57ae79103e1796f1f5074191476f503d8dfb0efc` への tag `v0.21.0`、GitHub Release 公開。
- 承認境界の確認: PR head `e0a93407` との差分は #1449 の検証記録 2 ファイルのみ（compare 確認済み）で、実装差分の追加は承認対象外だった。リリース作業中にコード変更は行っていない。
- 機械的証跡: freeze run 46920707887（`51c20bc7`）success、Phase A attestation/byte comparison PASS、Phase B（tag target `57ae7910`、dispatch run 46938994559 — main push run は GitHub Actions 障害で未発火のため tag commit 自身の dispatch run で代替）byte 完全一致 PASS、step 9 operator gate 全 PASS、prod-smoke（run 46944561898）profile surfaces + camo PASS、本番 `/api/v1/health` `version: "0.21.0"` 確認。
- 運用受入: ops checkout を `releases/v0.21.0`（tag commit）へ更新、discord-presence 再起動・稼働確認、github-stats / github-activity の手動 publish で snapshot fresh を確認（`docs/verification/release/0.21.0-post-deploy.md`）。

### 結論

#1393 のデザイン受入プロセスは v0.21.0 をもって完了とする。v0.19.0 不合格（§29.2）からの再設計プログラム（§29.3 要求 1–7）は、複数構図案の比較・選定（J INDEX 不合格 → L GAUGE 採用）・実データ全バリアント・実 `<img>` 埋め込み・30fps 連続動画を含むレビューを経て、owner の最終視覚受入に到達した。
