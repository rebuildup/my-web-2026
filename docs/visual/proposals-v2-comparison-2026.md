# #1266 v2 — 3案比較（2026-12-03 時点）

J/K/L の実装済み案を AC-01〜AC-09 と制作原則に照らした比較。G/H/I を含む既存9案は比較資料（`docs/visual/proposals/` on each `1266-proposal-*` branch）。本書は採択判断の材料であり、最終採択は owner が行う。

## 前提となる検証状態（3案共通）

- 全 public route + 動的 route 267件で機能同等性を確認（parity/dynamic-equiv）
- axe: iframe 内部を除き違反 0、geometry overflowX=0（dotfiles mobile は J/K/L 全て解消済み）
- preview 性能: CLS=0.0000、LCP<60ms（ローカル計測）
- interaction: focus order/ring/遷移/consent/mobile tap 記録済み
- 視覚批評ラウンド1: 全案 FIX 判定 → 修正ラウンド進行中（§11.3）

## 構造的差異（制作原則との対応）

| 軸 | J SCREENING ROOM | K FIELD NOTES | L WORKSHOP FLOOR |
| --- | --- | --- | --- |
| 中核比喩 | 映画館の上映進行 | 制作の採集・観察日誌 | 傾斜した作業台の物理空間 |
| 構造の単位 | 場面（Scene）・上映時間 | 日付・観察エントリ（FIG.xx） | 物の配置・棚/工具箱エリア |
| 時間的演出 | scroll=上映進行、場面転換 | scroll=日誌を遡る、sticky 日付目盛 | scroll=カメラ滑走、要素の持ち上がり parallax |
| 空間 | 劇場の闇 + 映写光の二層 | 方眼紙 + 中央綴じ目 | 木目/カットマットの床面 + 影/テープ/ピン |
| 素材加工 | フィルムコマ化・スプロケット・タイムコード生成 | 切り抜き写真化・注釈線・マスキングテープ | 紙片/写真/工具化・ピン留め・付箋ラベル |
| Melty の役割 | 映写技師（光源側） | フィールド調査員 | 作業場の常駐者 |

3案とも `data-proposal` 外観差し替えではなく route composition の新規実装であり、「既存ページ構造を前提とした CSS skin ではない」という差し戻し条件を構造的に満たす。

## 視覚批評ラウンド1 が示した強みと弱み

### J SCREENING ROOM
- **強み**: index/portfolio の「現在上映中→次回上映→予告編集」の語彙連鎖は3案中最も一貫。縦/横フィルムが実作品を運ぶ構成は固有性が高い。
- **弱み**: 下層4画面（tools/about/contact/design-system）が「黒帯+汎用本文」に留まり映画館語彙が浸透していない。Melty の index 3箇所重複。予告コマの識別性。

### K FIELD NOTES
- **強み**: LOG.01/FIG.01/欄外注釈/フィールドキットの編集意図が最も明確で、portfolio の「標本シート」への展開も自然。
- **弱み**: 中央綴じ目帯が全画面で本文・画像・色見本を横断する最重要欠陥。tools/contact/design-system への語彙浸透不足。

### L WORKSHOP FLOOR
- **強み**: index/portfolio/tools の「紙片・テープ・ピン」の物理配置は実制作物を使った最も作り込まれた画面群。カメラ parallax が時間軸を体現。
- **弱み**: about/contact/design-system で作業場の温度が消失。portfolio 見出しカードの組版（4行折返し+説明文接触）。index mobile の本文切断。

## 比較上の観察

- **完成度の階層**: いずれも index/portfolio/tools は固有性が高く、about/contact/design-system が汎用化する傾向は3案共通 — 下層への語彙浸透が採択後の統合でも最大の作業量になる。
- **リスク**: K の綴じ目帯は修正必須（コンテンツ横断）。J の下層浸透は工数大。L は parallax の実装複雑度が最も高いが reduced-motion 契約は確認済み。
- **採択判断の軸候補**: (a) index/portfolio の第一印象の独自性、(b) 全 route への世界観浸透の実現可能性、(c) 実装・保守コスト、(d) owner の美的嗜好。

## ステータス（2026-12-03 更新・第2次）

- **owner 第2次差し戻し（goal §12）を受けて全面再制作**: first-view 6ページの欠陥チェック PASS は全ページ品質と混同しない、という指摘に基づき、全14公開 route の full-page capture に対するデザイン完成度レビュー方式へ移行。既存コンポーネントからの構図導出ではなく、ページ目的からのグラフィック・素材・空間・動きの設計に作り直した（J `d815eba7` / K `ff18181a` / L `6fc7b554` 系の route 再構成）。
- **design-quality round 1**: 全15シート FIX。共通 THIN は `/contact` `/links` `/commission` `/portfolio/$slug` `/stack`（+L `/about`）。THIN 修正ラウンド（J `42486f43` / K `fb5e2711` / L `114d493b`）に続き、ADEQUATE 頁の深化ラウンドも実施（J `53b06dd1` / K `da41ab17` / L `fb35053c` + 回帰修正 `2402b5fb`/`ffc59a64`/`d9d0bf24`）。
- **機械検査は最終状態でグリーン**: axe = `tools-color-palette` iframe 内部 baseline のみ、geometry overflowX=0、parity/dynamic-equiv クリーン。監査 JSON は `*-audit-r2.json` として各案に commit。
- **design-quality round 2**: polish 後の全ページシートに対し codex exec 再批評を実施中（クォータリセット後）。結果は各案 `vision-review/design-round-2/` に archive 予定。
- head: J `5718ba83` / K `f0bca148` / L `6487fb34`。
- 初代 batch（first-view sheet、欠陥チェック系）の記録: J/K round-4・L round-5 で全 sheet PASS — これは欠陥非存在の証明であり、デザイン完成度の証明ではない（goal §12.1）。
- AC-03/05/09 証跡も完備: 各案 `materials.md` + `evidence.md`（索引）+ `img/proposals/<name>/{materials,video}/` + 機械監査 JSON 群。
- 採択判断は owner による gallery/contact sheet/動画の実見を前提とする。
