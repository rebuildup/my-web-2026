# Issue #1561 — /keyboard 再構成 証跡（ラウンド4 再提出）

`/keyboard`（read-only キーボード配列リファレンス）のプレゼンテーション chrome を
Home トーンへ再構成した Draft PR の視覚証跡。コミット済みスナップショット・
パーサ・キー位置ジオメトリ・safe display model は不変で、表示面のみの変更。

ラウンド4監査（NO-GO: 主役図の導入と操作密度）の再提出時に撮影し直した
全画像。Before は `origin/main`（e7a44e5b7）を排他 worktree で checkout して
撮影した実写（過去回の証跡完全性缺陷への再発防止 — ファイル hash は全て異なり、
旧デザインの `01 —`〜`04 —` eyebrow が見えることで本物と確認できる）。

## 並置スクショ（Before / After / Home）

- PC 1280px: `keyboard-pc1280-compare.png`
- SP 390px: `keyboard-sp390-compare.png`

## After 単体（フルページ）

- PC 1280px: `after-keyboard-pc1280.png`
- SP 390px: `after-keyboard-sp390.png`

## 代表状態（操作後・実写）

- レイヤー切替（HUB（大西）選択、キャプションと図が切替）:
  - PC: `after-state-layer-hub-pc1280.png`
  - SP: `after-state-layer-hub-sp390.png`
- キー詳細（Space 選択、tap/hold 分岐・alias・元の構文を表示）:
  - PC: `after-state-keydetail-space-pc1280.png`
  - SP: `after-state-keydetail-space-sp390.png`

代表状態は排他 worktree の Playwright chromium で操作後に
`section#keyboard-layers` を要素スクリーンショットしたもの。
レイヤー切替・キー詳細の挙動は `browser/pages/keyboard.spec.ts` 7/7 pass
（ビルド済み preview 対応。dev server では hydration 完了前の click で
3 test が不定期失敗する — main でも同様の既存環境差）。

## 撮影条件

- 同一 worktree（`.tmp/worktrees/1561`）、同一シード（D1 projects=73 / media=160）、
  Before = `origin/main`（e7a44e5b7）、After = ブランチ `1561` HEAD。
- Home は同一 worktree の `/`（全 74 画像の読み込み完了を確認済み）。
- データソース: `MY_WEB_2026_DATA_SOURCE=local` のローカル D1 + R2。
- 同意バナー状態は全撮影で同一（`同意する` を自動 click）。
- 右下の「解析の設定: 有効」バッジはローカル開発環境のデータソース
  インジケータであり、ページの構成要素ではない（全撮影で共通）。
- ローカル snapshot の最終同期が 62 日前のため、freshness 行は
  degraded 表示（⚠）。実データ・実日付のそのままの記録。

## ラウンド4の変更点（表示 chrome のみ）

- ページ全体（PageHero と全 section）を `containerVariant="wide"`（1024px
  ページキャンバス — Issue #1562 の utility opt-in）に統一。h1 と主役図が
  同じ基準線に載り、800px 計測で 7/12 列（≈456px）に 1 字折返ししていた
  64px h1「キーボード配列」が 1 行に収まる。
- レイヤー選択を 1 つの折返しクラスタへ（グループのモノ micro-label を
  インライン化し、SP で 1 グループ 1 行のラベル列積みを解消）。
  ベース幅ではチップを xs に。プラットフォーム pill が第 1 階層。
- freshness 記録（保護対象の事実）は主役 Panel の下のキャプション行へ移動。
  タイトル → 図の間には section 見出しと 2 段のコンパクトな選択行しかない。
- 図の内部横スクロール契約（ラベル付き region、390px で overflow > 0、
  ページ全体の横スクロールなし）は維持。既存機能・データ・リンク・
  アクセシビリティ挙動は不変（browser spec 7/7 pass）。
