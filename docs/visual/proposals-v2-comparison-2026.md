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


---

## §15 再制作版 3案比較（2026-12-10 確定・AC-01〜09 検証済み）

owner 指示（`c4f79c8d` §15）に従い、31 ボードの個別修正と残り variant 制作を停止したうえで、全案共通の情報設計・掲載内容・作品選定・素材対応（`MultiSlicer` → `宇部高専祭ウェブサイト2025` → `青春コンプレックス`）を確定し、J・K・L の 3 案を実 Web 実装として再制作・検証した。

### 1. 共通正本（全 3 案で同一ロック）

- **正本コード**: 各ブランチの `src/editorial/{screening,field-notes,workshop}/canon.ts` と `src/routes/portfolio/lead-works.ts`
- **代表 3 作品と作品固有素材（サイト画面のスクリーンショットを代用しない）**:
  1. `multislicer` — **MultiSlicer**（2025 / 担当: プラグイン開発 / 素材: `/proposals/canon/multislicer-artwork.webp` 1000×580 + 誠実ラベル付き実装模式図 `/proposals/canon/slicing-model.svg`「実装の模式図 — プラグインの実行結果ではありません」+ 関連作品 `Aulymo_v03`）
  2. `kosen-fes-2025` — **宇部高専祭ウェブサイト2025**（2025 / 担当: Web開発・グラフィック制作 / 素材: `/proposals/canon/festival-ticket.webp` 1034×566、ライセンス記録 `festival-LICENSE` 準拠）
  3. `seishun` — **青春コンプレックス / darupoi様**（2026 / 担当: MV制作 / 素材: `/github-profile/works/seishun.webp` 1200×1200、歌唱/Mix/イラストの他者クレジットを侵害しない表現）
- **誠実性・権利開示**: 既存 `PortfolioEvidenceNotice`（ADR-0019 `unreviewed` 開示）を全案で維持し、架空実績・捏造クレーム・内部管理用語の公開面漏出を排除。

### 2. 構造・体験・時間表現の差異（AC-01 独立性）

| 比較軸 | J: SCREENING ROOM | K: FIELD NOTES | L: WORKSHOP FLOOR |
| --- | --- | --- | --- |
| **空間メタファー** | 暗室の試写室・上映プログラム（`#171322` + ラベンダー光） | 観察記録帳・標本台帳（方眼クリーム紙 + コバルト `#1d4ed8` + 右ノド影） | 工作室の作業台・ピンボード（クラフト地 `#ebe5d8` + 深緑 `#1f5a47` + カッティングマット） |
| **Home ファーストビュー** | 暗色シネマステージで `MultiSlicer` 1 点を主役提示＋3 領域リンク（残り 2 作は直下の `SCENE 01`） | 左右見開きスプレッドで `FIG.01 MultiSlicer` + `FIG.02 宇部高専祭` + サイト目次を一望 | 3 層パララックス作業台上に代表 3 作品すべて＋3 領域ピルを 0 スクロール配置 |
| **Portfolio 探索 UI** | 上段フル幅スクリーン＋下段 3 連スプロケット付きフィルムリール（`REEL 01`〜`03`） | 左縦インデックス台帳（`01`〜`03`）＋右標本シート（担当・分類・実物根拠表） | 上部横並び作業票ピル切替＋傾斜ピン留めプレート＋下部全件カタログ |
| **Detail (`/multislicer`)** | 暗色プレミアヒーロー（左タイトル・3 CTA / 右図版）→ 下段 PV → 実装模式図 | 左右分割標本ドシエ（左図版＋PV / 右メタ・3 CTA・`OBSERVATION NOTE`・`Aulymo_v03`、Mobile はドシエ優先） | 全幅見出し → 左ピン留め図版＋PV / 右ミシン目ジョブチケット（Mobile はチケット優先）→ 設計図シート |
| **Now** | 暗色ライブ上映モニター＋縦タイムライン | 横長観察ログ＋`STAGE GAUGE`（主軸/並行/副次/休止） | 緑カッティングマット上の 1.75fr:1fr プロジェクトボード＋タイポグラフィ `JobTicket` |
| **About** | 暗色ロビー（紹介＋プログラム目次＋代表 3 作品横帯） | 枠付きアーカイバル・ドシエ（紹介＋`REF.01`〜`03` 実績対応表） | ピン留め自己紹介シート＋右 3 作品短冊＋テープ留め目次 |
| **時間・操作表現** | 上映進行バー＋スクロール連動ステージ＋フィルム切替 | 観察エントリの標本切替＋控えめな紙面リビール | 3 深度 `WorkshopStage` カメラパララックス（`--ws-cam`、`reduced-motion` で完全静止） |

### 3. 最終ヘッド・決定論監査・実サイト動画・独立視覚レビュー結果（AC-05〜AC-08）

| 検証項目 | J: SCREENING ROOM | K: FIELD NOTES | L: WORKSHOP FLOOR |
| --- | --- | --- | --- |
| **ブランチ / 最終ヘッド（`v0.22.0` `c4f10adf` 追従済）** | `1266-proposal-j` / `022d1e73` | `1266-proposal-k` / `0dd4ba50` | `1266-proposal-l` / `578248bd` |
| **Guard / Typecheck / Arch / Log / Biome / Vitest / Build** | **guard 0 違反**・全 PASS（557 tests） | **guard 0 違反**・全 PASS（558 tests） | **guard 0 違反**・全 PASS（581 tests） |
| **WCAG AA (`axe-core`, 18 routes × Light/Dark = 36 件/案)** | **0 違反** (`audits/axe-s15.json`) | **0 違反** (`audits/s15/axe.json`) | **0 違反** (`audits/s15/axe.json`) |
| **Geometry (`overflowX`, 破損 eager 画像, 生 epoch-ms, 18 routes × Desktop/Mobile)** | **0 欠陥** (`audits/geometry-s15.json`) | **0 欠陥** (`audits/s15/geometry.json`) | **0 欠陥** (`audits/s15/geometry.json`) |
| **Interaction（初回同意・Portfolio 3/3 同期切替・Detail 遷移・RM）** | 全 PASS (`audits/interaction-s15.json`) | 全 PASS (`audits/s15/interaction.json`) | 全 PASS (`audits/s15/interaction.json`) |
| **Preview 性能（Home CLS / LCP）** | CLS `0.0005` / LCP `468ms` (`audits/perf-s15.json`) | CLS `0.0004` / LCP `472ms` (`audits/s15/perf.json`) | CLS `0.0007` / LCP `440ms` (`audits/s15/perf.json`) |
| **v0.22.0 マージ後ライブスモーク（主要 9 面 × Light/Dark/Mobile + axe）** | **0 fails** | **0 fails** | **0 fails** |
| **実サイト動画（4 シナリオ MP4 / 案）** | `img/proposals/screening-room/s15/`（4 本） | `img/proposals/field-notes/video-s15/`（4 本） | `img/workshop-floor/s15/`（4 本） |
| **原寸静止画（7 主要面 × Desktop/Mobile × Light/Dark = 28 枚/案）** | `docs/visual/proposals/screening-room/captures/s15-final/` | `docs/visual/proposals/field-notes/captures/s15-final/` | `docs/visual/proposals/workshop-floor/captures/s15-final/` |
| **独立ビジュアルレビュー（Pass A → 修正 → Pass B → 修正 → Pass B-3）** | **PASS**（Dark 反転修正済） | **PASS**（Mobile Detail 順修正済） | **PASS**（`/now` 折り返し・Mobile Detail 修正済） |

### 4. オーナー閲覧用比較資料一覧

- **横並び比較コンタクトシート（全 10 枚、`docs/visual/comparison/`）**:
  - `docs/visual/comparison/desktop/core-{light,dark}.jpg`（Home / Portfolio / MultiSlicer / Now）
  - `docs/visual/comparison/desktop/works-{light,dark}.jpg`（宇部高専祭 / 青春コンプレックス / About / Contact）
  - `docs/visual/comparison/desktop/craft-{light,dark}.jpg`（Tools / Stack / Activity / Commission）
  - `docs/visual/comparison/desktop/utility-{light,dark}.jpg`（Keyboard / Dotfiles / Links / Design System）
  - `docs/visual/comparison/mobile/core-{light,dark}.jpg`（390×844 主要導線）
- **独立レビュー記録**:
  - `docs/visual/comparison/reviews/pass-a.md`（修正前 Pass A 批評と対応）
  - `docs/visual/comparison/reviews/pass-b.md`（最終版 Pass B → B-2 → B-3 `ALL 3 PASS` 記録）

### 5. 志向別の採択指針（オーナー判断の参考）

- **映像・グラフィック作品の没入感と強い第一印象を最優先するなら → J（SCREENING ROOM）**
- **技術者・設計者としての論理性・実物根拠の明快さ・Light/Dark 全画面の安定感を最優先するなら → K（FIELD NOTES）**
- **開発・映像・デザインの 3 領域を一目で示すアトリエ感と独自記憶性を最優先するなら → L（WORKSHOP FLOOR）**

### 6. 残余事項・未確認範囲（正直な記録）

- `/tools/color-palette` は独立ツール iframe 画面であり、ベースライン同様にページ側 `<h1>` なし（`h1Count: 0`）。
- 独立ビジュアルレビュー Pass B は静的スクリーンショット中心の評価であり、実機タッチ感や動画再生品質は `video-s15/*.mp4` と決定論監査で補完している。
- 独立レビュー実行環境: 外部 `codex exec` がアカウント利用上限のため、Goal §7 の規定に従い実装文脈を持たない独立マルチモーダル評価（Pass A / Pass B / B-2 / B-3）を実施。
- 採択・`main` 統合・公開は owner 判断（本作業では `main` へのマージ・リリース操作は一切行わない）。
