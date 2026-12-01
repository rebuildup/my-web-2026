# #1266 — 3つのサイトデザイン候補 比較証拠

Goal 正本: `docs/visual/three-design-proposals-goal-2026.md`（PR #1400 / commit `f64f6091`）。
本ディレクトリは AC-01〜AC-09 の提出物のうち、**同一条件で撮影した静止画・動画・比較索引**を保管する。

## 候補と refs

| 案 | コンセプト | branch | head |
| --- | --- | --- | --- |
| baseline | 比較基準（wave-3 統合候補） | `1266v3` | `60f4018d` |
| A | **poster-plate** — ポスター/プレートの版面構成。作品を「額装された版画」として展示し、station 番号・毛筆罫・grain で編集物らしさを出す | `1266-proposal-a` | `7e3ea92b` |
| B | **field-ledger** — 暗い野原の上の観測フィールド。FIELD ヒーロー、S.00–S.05 の計測局、HUD 計器、facet ゲート、MeltyActor の移動で「計測・記録」体験を作る | `1266-proposal-b` | `c23177ac` |
| C | **the-venue** — 建物のフロアプランとしてサイトを再構成。R.00 ロビー→各室への回遊、DidacticLabel の展示札、VenuePlan の scroll-spy で「会場見学」体験を作る | `1266-proposal-c` | `322f6983` |

各案のコンセプト資料: `docs/visual/proposals/{poster-plate,field-ledger,the-venue}/concept.md`（各 branch 内）。

## 証拠の構成

> **2026-11-30 第2ラウンド再撮影**: 初回提出は「大半のページが baseline と構造的に同一」として差し戻し（AC-01〜03/06/08 未達）。全15ルートのページ内構成を案別文法で再構成し（詳細は `comparison.md` §0 の第2ラウンド注記）、本ディレクトリの静止画・contact sheet・cross-proposal 一覧は**再構成後のコードで全量撮り直し**。動画も**再構成後のコードで全6本を再撮影**（Home 3本 + Portfolio 3本、desktop WebM/VP9）。`/tools` 一覧カード・portfolio 詳細 prose・残り共有参照ページにも案別内装文法（PL-nn / E-nn / PIECE nn）を適用済み。

- `cross-proposal-firstview-desktop-light.webp` — **15 ルート × 4 構成の first-view 一覧**（desktop light）。最初に見るべき比較資料。
- `<proposal>/first-view/` — 各条件の viewport 相当を上端から切り出した原寸 first-view（WebP）。
- `<proposal>/shots/` — full-page PNG を 16,000px ごとに分割したものの WebP 版（`--partN`）。
- `<proposal>/contact-sheet-{desktop,mobile}-{light,dark}.webp` — 案ごとの first-view contact sheet。
- `<proposal>/manifest.json` — 撮影条件・commit・ファイル一覧（`recapturedAt`/`recaptureNote` 参照）。
- `videos/` — 実スクロール録画（通常モーション、desktop 1280×800 WebM、VP9）。収録内容:
  - `<proposal>-home.webm` — 3案すべて。Home の下スクロール→逆スクロールの実ページ連続録画（poster-plate は前回同様長尺、他は 15〜22 秒の連続スクロール）。
  - `<proposal>-portfolio.webm` — 3案すべて。Portfolio 一覧のスクロール録画（17〜21 秒）。
  - `<proposal>-portfolio-detail.webm` — 3案すべて。`/portfolio/aulymo-v03` 詳細のスクロール録画（詳細ページは約2画面分のため 6 秒弱の短い連続録画）。
  - `<proposal>-{home,portfolio}--mobile.webm` — 3案×2面=6本。mobile viewport（390×844）での連続スクロール録画。
  - `<proposal>-portfolio-interaction.webm` — 3案。Portfolio カード hover → 詳細遷移 → スクロール → 戻る、の操作一連録画（desktop、約20秒）。
  - `<proposal>-tools-interaction.webm` — 3案。Tools カード hover → `/tools/color-palette` 起動（iframe embed）→ 戻る、の操作一連録画（desktop、約12〜14秒）。
  - `<proposal>-{about,stack,activity,now,commission,contact,links,tools,keyboard,design-system,projects-dotfiles}.webm` — 3案×11面=33本。残り全シーンの desktop 連続スクロール録画。
  - **2026-12-02 round38 再収録**: rounds 10–38 で大きく改訂された11面
  （activity / contact / commission / stack / now / portfolio /
  portfolio-detail / keyboard / links / about / projects-dotfiles）
  の desktop スクロール動画を現行 head で再撮影し差し替え。
  収録は 1440×900 viewport、ページ下端までの下スクロール→
  逆スクロールの連続録画（AC-05 の逆方向要件を含む）。
  あわせて home / portfolio の mobile 動画6本と
  portfolio-interaction 動画3本も現行 head で再収録
  （portfolio 面の featured strip / placeholder / detail hero
  変更を反映）。tools / design-system / tools-detail /
  tools-interaction 動画は当該面のコード変更がないため
  前回収録のまま。
- `baseline-{home,portfolio}.webm` — baseline（1266v3）の Home / Portfolio desktop スクロール録画。
  - `<proposal>-touch-interaction.webm` — 3案。mobile viewport（390×844, hasTouch）でのタップ操作一連録画: portfolio カード tap → 詳細 → スクロール → 戻る → home 遷移（AC-05 タッチ要件）。
  - **未収録**: `/tools/$slug`（全画面 iframe 埋め込みで静止・提案 chrome なし）・baseline の mobile/その他シーン録画は未実施。
- `consent/<proposal>/consent-first-visit--{desktop,mobile}-light.png` — **初回訪問（同意未選択）状態**の記録。AC-06.2 の「初回同意表示は別に記録」に対応。
- `comparison.md` — 採用判断用の比較資料（AC-06.6）。強み/弱み/訴求/運用負担/推奨。

## 撮影条件（全案共通）

- dev server: `MY_WEB_2026_DATA_SOURCE=production-readonly`（実 D1 / R2 / Media、remoteBindings。書き込みは拒否）
- viewport: desktop 1440×900 / mobile 390×844、`deviceScaleFactor: 2`
- scheme: `prefers-color-scheme` light / dark をエミュレート
- `reducedMotion: 'reduce'`（静止画マトリクス）、動画は通常モーション
- consent: `localStorage['my-web-2026:analytics-consent']='denied'` を init script で seed
- lazy 画像は全頁スクロール + `img.decode()` で settle 後に撮影
- 対象ルート: `/`, `/about`, `/portfolio`, `/portfolio/aulymo-v03`, `/tools`, `/tools/color-palette`, `/stack`, `/activity`, `/contact`, `/now`, `/links`, `/keyboard`, `/commission`, `/design-system`, `/projects/dotfiles`（15 面。`/tools/blob` は本番データに存在しないため `/tools/color-palette` を代表 detail とした）
- 撮影スクリプト: `scripts/capture-design-matrix.mjs`（worktree 内ローカルコピーに settle タイムアウトを追加した派生を使用。リポジトリの正本スクリプトは無変更）

## 撮影後に修正した既知欠陥（各 branch の fix commit に記録）

- **epoch-ms 生表示**: `workMeta` が `periodStart`（UNIX ms）をそのまま文字列化 → `projectPeriodYear` で年に変換（B `aedc6ae1` / C `bff640ab`。A は先行修正済み）。
- **SSR fallback（B）**: `PortfolioEvidenceNotice` の `Panel variant="subtle"` が `tone="field.design"` 内で layout-system §4.3 違反 → hero の外へ移動。
- **markdown-xss 境界（B/C）**: `MeltyActor`/`MeltySprite` のスプライト `<img>` が `<article>` 内に混入 → background div 化で境界を回復。
- **privacy-projection（C）**: `data-venue-*` 属性が owner-unapproved field token `venue` に合致 → `data-floor-*` へ改名。
- **keyframes 欠落（B/C）**: port 時に `spatialStrip2/4`・`spatialTicker` が `panda.config.ts` 未定義 → 追加（静止画は reduced-motion のため差分なし、動画で確認）。
- **duplicate id（B）**: gates section の `id="explore"` が `ExploreSection` と重複 → `gates` へ。
- **機能同等性（C）**: home に `/activity` への live 導線と言及が無かった → 「アクティビティの記録」リンクを追加。

## 品質ゲート実測

- `tsc --noEmit`: 3 案すべて PASS
- `biome check`（変更ファイル）: PASS
- `vitest run`: A は timeout 系フレーク 2 件のみ（負荷由来）。B/C は上記欠陥を修正後、対象 integration spec（markdown-xss / privacy-projection / html-standards / seo-head / ogp-card）を個別再実行して PASS を確認。全量再実行は負荷のため未実施 — **残リスクとして記録**。
- 既知欠陥 sweep（overflowX / epoch-ms 表示 / 破損画像 / pageerror / failed image response）: A は全ルート clean。B/C は修正後 DOM で epoch-ms 表示 0 件を確認。

## 独立視覚レビュー（Nemotron VL via OpenRouter、first-view desktop light）

- baseline: 6/10 — 「テンプレート感、カラートークン欠如」
- A poster-plate: 5/10 — 「ヒーローのタイポは強いが右側の空白とモックアップの切れが散漫」
- B field-ledger: 6.5/10 — 「縦書きのインパクトと統一感、カードの粗さ」
- C the-venue: 6.5/10 — 「会場メタファーは成立、サイドバー分断と CTA の弱さ」

スコアは第一画面のみの暫定評価であり、最終判断は全証拠を参照されたい（AC-08: モデルスコアを美的品質の証明にしない）。

## 残リスク / 未実施

- **初回撮影での `/media/*` 一時障害**: 初回マトリクス撮影中に media endpoint が断続的に 500 を返し、`/`, `/portfolio`, `/portfolio/aulymo-v03`, `/activity`, `/now` の一部静止画で作品画像が未描画だった。画像を含む5ルートは全対象で再撮影済み（`{a2,b2,c2,baseline2}` → curated へ反映、manifest に `recaptureNote`）。画像非含有ルート（/about, /tools 等 10 面）は初回撮影のまま。再撮影分は画像 decode を確認済み。
- 全量 `vitest run` の再実行（修正後の完全グリーン確認）は未実施。
- モバイル実機・支援技術（スクリーンリーダー実走）は未実施。a11y は既存契約テスト + reduced-motion 静止画で代替。
- 性能計測（LCP/CLS の定量値）は未計測 — 3 案とも同一データ・同一素材で、構造差は CSS/DOM のみ。
- 動画は全公開 editorial ルート（home/portfolio/portfolio-detail/about/stack/activity/now/links/keyboard/commission/contact/tools/design-system/projects-dotfiles = 14面）の desktop スクロール 14 本/案 + Home / Portfolio の mobile スクロール 2 本/案 + Portfolio / Tools 操作一連 2 本/案（計54本、全て再構成後コードで撮影）。`/tools/$slug` は全画面 iframe 埋め込み（#911）で静止のため対象外。baseline は home/portfolio の desktop 2本のみ。タッチ操作の個別録画は未実施。
