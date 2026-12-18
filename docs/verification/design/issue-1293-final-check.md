# release-0-25-0 trunk head における全公開ページの最終視覚・契約チェック（Issue #1293）

親 Issue: #1293。`origin/release-0-25-0` trunk head に対する、0.25.0 デザインシステム
統一（#1517–#1526）着地後の最終チェックとして、契約 gate・既存 capture スクリプト・
全公開ページの自動クロールを実施した。

- 検証対象: `origin/release-0-25-0` = **`5938ed84132767a8698780ad145f98c771741c1f`**
  （`docs(ledger): record closure evidence for #1521-#1526 (page unification)`）
- 検証 worktree: `~/work/my-web-2026-final-verify`（detached HEAD、push しない）
- 実施日時: 2026-12-18 20:00–21:05 JST
- 実行環境: WSL2 (kernel 6.18.58) / Playwright Chromium（headless shell + full Chromium、
  `chromium-1243`）/ `pnpm install --frozen-lockfile` + `git submodule update --init` 済み
- 本記録で新規 commit するもの: ① 本ドキュメント、② 全ページクロール status-only
  スクリプト `scripts/capture/site/final-crawl.mjs`、③ `quality/ledgers/closure-ledger.json`
  の biome 再整形（§1.1）

## 0. 結論の要約

| 区分 | 結果 |
| --- | --- |
| 契約 gate 8 種 | **全て exit 0**（§1。ただし `validate:fast` は台帳 JSON のフォーマット差異 1 件を整形後に再実行 — §1.1） |
| 既存 capture スクリプト 7 本 | **全て exit 0**（§2） |
| 全ページクロール（106 URL × 4 組み合わせ = 424 probe） | **104 URL は 4 組み合わせすべて合格**。**12 URL（いずれも portfolio 詳細ページ）が mobile 390px で横オーバーフロー**（§3。既存 gate がカバーしない既存課題）。**2 URL（`/`・`/tools/prototype`）が desktop viewport で環境依存の headless Chromium compositor crash**（§4。サイト側の異常表示ではなく検証環境側のクラッシュ） |

## 1. 契約 gate

| gate | 結果 | 備考 |
| --- | --- | --- |
| `pnpm run validate:fast` | **exit 0**（73 declared step(s)） | 初回は step 1/73 `format:check` が exit 1 — §1.1 参照。`GIT_CONFIG_GLOBAL=` 空で実行 |
| `pnpm run ui:contract:check` | **exit 0** | 0 violation(s), 416 suppressed, 0 stale, 0 duplicate group(s) across 384 files |
| `pnpm run css:check` | **exit 0** | |
| `pnpm exec tsc --noEmit` | **exit 0** | |
| `pnpm run a11y:reduced-motion:check` | **exit 0** | clean（`prefers-reduced-motion` opt-out なし・autoplaying media なし） |
| `pnpm run publication:check` | **exit 0** | PASS: 106 public URLs, +0/-0, external hosts +0/-0, boundary +0/-0 |
| `pnpm run seo:status:check` | **exit 0** | 34 cases (200×18, 401×1, 404×6, 500×4, redirect×5) over 23 routes, 4 row(s) with a recorded open decision |
| `pnpm run routes:quality:check` | **exit 0** | 24 published routes, 6 gate families, 43 covered cell(s) |

付随して `pnpm run build`（vite build + tools build + bundle check）と
`pnpm run build:cf:production` / `pnpm run build:cf:verify` も exit 0 を確認
（Build Output: assets 550 file(s), ツール artifact 249 file(s) × 15 tool(s)）。

### 1.1 `validate:fast` 初回失敗の内容（trunk head 自体のフォーマット漏れ）

初回の `validate:fast` は step 1/73 `biome format .` で exit 1。原因は
`quality/ledgers/closure-ledger.json`（trunk head の最終コミット `5938ed841` で
更新された台帳）に biome の整形差異が残っていたこと（`"evidence": [...]` 配列の
1 行 3 要素が行長超過のため複数行に展開されるべき箇所 ×2、#1542 / #1546 の行）。

- 本検証 worktree 内で `npx biome format --write quality/ledgers/closure-ledger.json`
  のみを実施して再実行し、73 step 全 pass を確認。
- コード・意味の変更はゼロ（JSON 再整形のみ）。修正済みファイルは本 worktree の
  commit に含める。**trunk head では `validate:fast` がこのままでは通らない**ため、
  監督者は本修正の取り込み（または trunk 側での整形）を要判断。

## 2. 既存 capture スクリプト（status-only、全て `--label=after`）

| スクリプト | 対象 | 結果 |
| --- | --- | --- |
| `scripts/capture-dsabout.mjs` | `/about`（PublicNav + AboutPage ハーネス、3 viewport × light/dark、`data-container-variant` 全部 `default` 契約含む） | **exit 0** — all assertions passed (after) |
| `scripts/capture-ds1522.mjs` | `/now`・`/activity` DS 契約 | **exit 0** — OK |
| `scripts/capture-portfolio/ds-frame.mjs` | portfolio DS 契約 | **exit 0** — OK |
| `scripts/capture/tools-ds.mjs` | ツールシェル / ツール索引（要 `pnpm run build` + preview server） | **exit 0** — all assertions passed |
| `scripts/capture-ds1526.mjs` | `/keyboard`・`/projects/dotfiles` DS 契約 | **exit 0** — OK |
| `scripts/capture-1524.mjs` | `/contact`・`/commission`・`/links`（要外部 preview server :4173） | **exit 0** — all route surfaces pass（contact / commission / links × desktop・375・390 × light/dark、例: `commission-mobile-390-dark 390/390 ok`） |
| `scripts/capture-ds4.mjs` | PublicNav / PageHero / フッター（DS-4 chrome） | **exit 0** — OK |

補足: `scripts/capture-1524.mjs` はスクリプト自身がサーバーを起こさず、
`http://127.0.0.1:4173` の外部 preview server（`pnpm run preview`）を前提とする
（`--base-url=` で変更可）。サーバーなし実行では `ERR_CONNECTION_REFUSED` で
exit 1 になるため、起動手順に server 起動を含めること。

## 3. 全公開ページ自動クロール（新設: `scripts/capture/site/final-crawl.mjs`）

公開 URL の正は publication surface snapshot
（`docs/verification/content/publication-surface.snapshot.json` の `surface.publicUrls`、
106 URL — publication:check が担保するものと同一のリスト）。これを local preview
server（`pnpm run preview`、`pnpm run build` + `build:cf:production` 後）に対し

- desktop 1280×900 / mobile 390×844 × light / dark の 4 組み合わせ
- URL 毎に page を使い捨て（メモリ蓄積による crash を抑制）、networkidle 待ち

で 424 probe を実行し、各 probe で次を status-only で assert した
（違反があれば exit 1）:

1. HTTP status が期待値どおり（200。ただしトークン無し
   `/admin/invitations/accept` の 500 は `scripts/_seo/status-contract.mjs` に
   記録済みの想定挙動 — noindex + not_found surface、open decision 付き — として例外明記）
2. `document.scrollWidth <= document.clientWidth`（横オーバーフローなし）
3. 空画面でない: 可視要素 ≥ 10 かつ可視テキスト ≥ 80 文字
4. 明白な fatal 表示なし（`Application error` / `Unhandled Runtime Error` /
   Vite error overlay）

### 3.1 結果

| 組み合わせ | probe 数 | 合格 | 違反 |
| --- | --- | --- | --- |
| desktop-light | 106 | 106 | 0 |
| desktop-dark | 106 | 106 | 0 |
| mobile-light | 106 | 94 | 12（横オーバーフロー） |
| mobile-dark | 106 | 94 | 12（横オーバーフロー） |

- **対象 route 数: 106 / probe 数: 424**
- **横オーバーフロー違反: 24 probe（12 URL × mobile light/dark。desktop では 0）**
- **異常ページ（空画面・fatal 表示・想定外 status）: なし**
  （`/admin/invitations/accept` の 500 は §3 のとおり契約上の想定挙動）
- 最終走行の生の観測値は `.tmp/final-crawl-observations.json`（worktree 内、commit 対象外）

### 3.2 発見事項 A: portfolio 詳細 12 ページの mobile 390px 横オーバーフロー（既存課題）

オーバーフローした 12 URL（いずれも mobile 390 のみ、light/dark で同一、
3 回の走行で常に同一集合 — 安定して再現する実害）:

```
/portfolio/baramoji            scrollWidth 563 > 390
/portfolio/cclub-brochure-2024 scrollWidth 404 > 390
/portfolio/flashbeat-op        scrollWidth 413 > 390
/portfolio/herdr-plugins       scrollWidth 586 > 390
/portfolio/hurahu              scrollWidth 443 > 390
/portfolio/liteglow            scrollWidth 524 > 390
/portfolio/nulloto             scrollWidth 736 > 390
/portfolio/rgbdelay            scrollWidth 447 > 390
/portfolio/shinkansen          scrollWidth 598 > 390
/portfolio/stretch-v01         scrollWidth 447 > 390
/portfolio/ube-kosen-map       scrollWidth 404 > 390
/portfolio/ugoita              scrollWidth 443 > 390
```

原因の切り分け（実測。修正は本 ticket の範囲外なので実施しない）:

- `Split`（`src/editorial/primitives/layout/Grid.tsx`）の mobile 側 track が
  `base: '1fr'`（= `minmax(auto, 1fr)`、min が auto = アイテムの min-content）で、
  `lg` の `minmax(0, 4fr) minmax(0, 8fr)` と異なり 0 クランプがない。
- `PortfolioDetail` のメディア付き hero（`Split` の 4/12 側、
  `vStackGap6 + alignSelf: 'center'` の copy block、#1278 由来）内の h1
  （`pageTitleFlush`: `maxWidth: 720px`）の min-content 貢献が track を
  viewport より広げる。実測では track 自体が 720px に膨らみ
  （`getComputedStyle(grid).gridTemplateColumns === '720px'`）、
  h1 の `max-width` を 358px に絞ると track は 359px に戻り overflow が消える。
- 由来 commit: `Split` の `base: '1fr'` と `alignSelf: 'center'` の組合せは
  #1130 / #1109（ADR-0023 composition primitives / portfolio 移行）時に遡れ、
  **0.25.0 統一（#1517–#1526）で新規に持ち込まれた regression ではない**。
- 既存 gate が検出しない理由: `scripts/capture/a11y/reflow.mjs`（SC 1.4.10）の
  shipped routes は `/` と `/portfolio/my-web-2026` のみで、他の 91 件の
  portfolio 詳細は未計測。本クロールが初めて全件を測った。

推奨（監督者判断用）: `Split` の `base` を `minmax(0, 1fr)` へ（または該当
grid item に `minWidth: 0`）し、reflow gate の shipped routes を全 portfolio
詳細へ拡張するか、本クロールを gate 化する。

### 3.3 発見事項 B: `/` と `/tools/prototype` の desktop viewport での headless Chromium compositor crash（環境依存）

- 最終走行では `desktop-light` / `desktop-dark` の `/` と `/tools/prototype` の
  probe が `Page crashed` になった（mobile 390 では両 URL とも全 scheme で合格）。
- 切り分けの結果、**サイト側の異常表示ではなく検証環境側の crash** と判断した:
  - dmesg 上、crash は `chrome-headless-shell` の **Compositor /
    VizCompositorTh スレッドの CHECK 失敗（int3, signal 5）**。JS エラー・
    HTTP エラー・ fatal marker とは無関係。
  - headless shell / full Chromium（`channel: 'chromium'`）の双方で再現、
    `--disable-gpu` / `--disable-gpu-compositing` / `--use-angle=swiftshader` /
    `--in-process-gpu` でも回避不可（compositor path 共通のため）。
  - 同一ビルド・同一 URL が、走行タイミングによって 200 完描画することを確認
    （初回の全ページクロールでは desktop 両 scheme とも `/` 合格、
    `/tools/prototype` も全 4 組み合わせ合格。本記録 §2 の capture も合格）。
    ホストは検証中にメモリ 18.5 GiB / 20 GiB 使用まで上昇しており、
    環境負荷依存の flaky crash。
  - なお `/` は 3840×2160 の PNG を含む大型 portfolio プレビュー画像を
    1 ページに多数デコードする（page weight の観点で要観察）、
    `/tools/prototype` は外部 ProtoType アプリを iframe 埋め込みし、
    web font を外部取得する — いずれも本 crash のトリガーになりやすい
    重いページではあるが、クラッシュ自体は Chromium 側で発生している。
- 対応の推奨: 本 2 URL の desktop 証跡は、メモリが健全なホストでの再実行
  （または headed Chrome / 実機）で確定させること。本記録では
  「104/106 URL が 4 組み合わせ完全合格、残り 2 URL も同一条件で合格実績あり」
  と事実を切り分けて記録する。

### 3.4 補足: preview server の運用上の注意

- `pnpm run preview` の worker を `build:cf:production` 実施後に長時間放置すると
  stale になり、`/assets/*.css` が **500** を返して全ページが非スタイル状態に
  なることがある（本検証で実際に発生し、全 probe が偽陽性の違反を報告した）。
  build 後は preview server を**再起動してから**クロールすること。
- 再起動後は `/tools/<slug>/app/index.html` → `/tools/<slug>/app/` への 307 redirect
  も解消され 200 を返す（途中経過で観測した iframe 404 はこの stale 状態が原因で、
  Build Output には `build:cf:verify` が 249 file(s) のツール artifact を
  検証済み）。

## 4. チェックリスト（task 手順との対応）

1. 専用 worktree 作成・`pnpm install --frozen-lockfile`・`git submodule update --init`・
   local git identity 設定 — 完施（push はしていない。worktree は削除していない）
2. 契約チェック 8 種 — 全て exit 0（§1。`validate:fast` は §1.1 の整形後に再実行）
3. 実装済み status-only capture スクリプト 7 本 — 全て exit 0（§2）。
   全公開ページ（106 URL）を desktop 1280 / mobile 390 × light / dark でクロールし、
   `scrollWidth <= clientWidth`・HTTP status・空画面/fatal 表示を assert する
   status-only スクリプト `scripts/capture/site/final-crawl.mjs` を
   `scripts/capture/` 配下に新設して実行（§3。fail 時 exit 1）
4. 本記録へのまとめと commit — 実施（push はしない）

## 5. 監督者への持ち帰り事項

1. **trunk head は `validate:fast` が通らない状態で commit されている**
   （`quality/ledgers/closure-ledger.json` のフォーマット漏れ）。本 worktree の
   整形 commit を取り込むか、trunk 側で整形すること。
2. **portfolio 詳細 12 ページの mobile 390px 横オーバーフロー**は
   0.25.0 統一の範囲外の既存課題だが、既存 reflow gate では検出不能。
   `Split` の `base` track の 0 クランプ + gate 拡充を後続 Issue にすることを推奨。
3. `/`・`/tools/prototype` の desktop 証跡は検証環境の compositor crash のため
   本走行では確定できない。健全な環境での再実行を推奨（§3.3）。
