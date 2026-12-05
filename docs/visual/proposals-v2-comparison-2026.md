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

## ステータス（2026-12-04 最終・証跡補完済み — 採択判断可能状態）

owner 第2次差し戻し（goal §12: テキスト主体・下層ページへの表現展開不足・
first-view PASS と全ページ品質の混同禁止）を受け、全14公開 route の
full-page capture に対するデザイン完成度レビューを反復した。
初代 first-view sheet batch の PASS は欠陥非存在の証明に留まり、
完成度は別系統のレビューで評価した（goal §12.1 の区別を維持）。

### 最終 head（origin push 済み・2026-12-04）

| 案 | branch | head | コード最終 fix | デザイン完成度レビュー |
| --- | --- | --- | --- | --- |
| J SCREENING ROOM | `1266-proposal-j` | `e768bbcd` | `c14addb9` | design-round-31 で light g01–g05 **全5シート PASS** |
| K FIELD NOTES | `1266-proposal-k` | `0a22eedf` | `0139cc77` | design-round-28 で light g01–g05 **全5シート PASS** |
| L WORKSHOP FLOOR | `1266-proposal-l` | `b85a75d7` | `4a6d16ea` | design-round-verify で light g01–g05 **全5シート PASS** |

レビューは codex exec（視覚入力可能・追加課金なし）による
design-director 批評。各ラウンドの verdict markdown は各案
`docs/visual/proposals/<name>/vision-review/design-round-N/` に
archive 済み。**最終 PASS した5枚の full-page シート画像は各案の
最終ラウンドディレクトリ `sheets/` に commit 済み**で、GitHub 上で
直接閲覧できる（J: `vision-review/design-round-31/sheets/`、
K: `vision-review/design-round-28/sheets/`、
L: `vision-review/design-round-verify/sheets/`）。

### AC-01〜AC-09 の対応状況

| AC | 状態 | 証跡 |
| --- | --- | --- |
| AC-01 3案の独立性 | 達 | route composition の新規実装（CSS skin ではない）。構造差異表は本書上段。3 refs + 起動手順は各案 `evidence.md` |
| AC-02 全公開面の再設計 | 達 | 15 route parity + dynamic-equiv 267 route 機能一致。THIN 頁はラウンド毎に構造再設計（progress.md 各案） |
| AC-03 素材・キャラクターの意図 | 達 | 各案 `materials.md`（Asset/Source/Processing 表）+ `img/proposals/<name>/materials/` 原寸 PNG |
| AC-04 Portfolio 鑑賞と探索 | 達 | 一覧/詳細の媒体別表現、detail の decision↔frame 対位・evidence 章（各案で個別設計） |
| AC-05 scroll/入力/遷移の連続性 | 達 | `img/proposals/<name>/video/` に home/portfolio スクロール + reduced-motion 動画3本ずつ commit。interaction audit JSON 各案 |
| AC-06 状態別品質・既知欠陥 | 達 | axe/geometry audit を最終 head で再実施（baseline iframe のみ残存）。first-view sheet batch は light/dark/mobile を網羅した時点の記録を保持 |
| AC-07 契約維持・残リスク | 達 | 機能同等性表・監査 JSON・各案 evidence.md の残件節（deferred: analytics-consent ピル=共有コンポーネント、PetCompanion safe-area=#1162、tools-color-palette iframe 内部 axe=tool 自身の UI） |
| AC-08 同条件比較資料・独立評価 | 達 | 本書 + 各案 concept.md + 最終 PASS シート（GitHub 閲覧可）+ 動画 + verdict archive。全15シートが複数ラウンドの FIX→修正→PASS を経た記録つき |
| AC-09 追跡可能性 | 達 | goal 正本 `docs/visual/three-design-proposals-goal-2026.md`（§1–§13.37）に全ラウンドの判定・修正 commit・head を記録。各案 progress.md/evidence.md が索引 |

### 未実施・残リスク（正直な記録）

- **mobile/dark の最終状態 full-page 静止画**: 解消済み（2026-12-04 追記）。
  `vite preview` の production build に対し `.tmp/capture-v2-one.mjs`
  で 15 route × desktop/mobile × light/dark × firstview+full-page
  （60 state records/案、全 HTTP 200）を最終 head で再撮影し、
  `docs/visual/proposals/<name>/captures/final-v2/` に JPEG contact
  sheet 32枚/案（full-page 20 + first-view 12、4 state × group）を
  commit。manifest は
  `img/v2/<name>/{capture,reduced-motion}-manifest.json`。
  reduced-motion first-view も同条件で再撮影済み（60 records/案）。
- **動的ルートの代表データ比較**: `/portfolio/$slug` は
  `my-web-2026`、`/tools/$slug` は代表 slug で評価。全 slug の
  個別目視は未実施（機能同等性は dynamic-equiv 267 route で確認済み）。
- **reduced-motion 動画**: 各案 home の1本のみ commit
  （`*-home-scroll-rm.mp4`）。RM の静止画 first-view は全 route 分を
  最終 head で再撮影済み（上記）。RM 動画の全 route 版は未撮影。
- 採択・main 統合・公開は owner 判断。AGENTS.md の明示的 merge 承認
  境界は変更していない。
