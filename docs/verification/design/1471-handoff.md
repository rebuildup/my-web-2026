# Issue #1471 — 就活向け編集開始ベースライン

更新日: 2026-12-12。これは実装・描画・局所検証の引き継ぎ記録であり、最終デザイン承認や本番公開の記録ではない。

## 正本と収束判断

- 基準 `main`: `c4f10adf1cf43165a20febd97ac736b1ec231253`（v0.22.0）。
- handoff branch: `1471`。最新 head SHA は Draft PR [#1472](https://github.com/rebuildup/my-web-2026/pull/1472) に記録する。
- Issue: [#1266](https://github.com/rebuildup/my-web-2026/issues/1266) の 12/12 最優先節、[#1293](https://github.com/rebuildup/my-web-2026/issues/1293)、[#1471](https://github.com/rebuildup/my-web-2026/issues/1471)。
- 参照スキル: [aude-skills v0.17.1](https://github.com/rebuildup/aude-skills/releases/tag/v0.17.1) (`a62e7fe6925d562abbb9c050d168265e5b6a9a3f`)、[design-skills v0.7.1](https://github.com/rebuildup/design-skills/releases/tag/v0.7.1) (`5ca210a1b8a72ec3857a50caf7f25971b1b111b6`)。対象 skill の vendoring と `skills-lock.json` はこの版に同期した。
- 統合の作業起点は Proposal K `FIELD NOTES`、SHA `0dd4ba500630be23d209da51e5eb0839ff111650`。この案は owner がすぐ編集できる既存実装として暫定採用した。A–L の追加案制作、好みの最終判断、main への merge、本番 deploy は行わない。

## デザイン案の採否台帳

全 ref は `main` を含む隔離 worktree 上で確認した。A–J と L の案固有実装は今回のベースラインに入れず、比較記録として保持する。K は既存案の実装を就活用の編集開始点として回収した。

| 案 | ref SHA | 名前 | 採否 |
| --- | --- | --- | --- |
| A | `6b5c3b285235d4c51c28f3b58be09d3dfd14ad2b` | POSTER PLATE | 不採用。案固有の画面構成は回収せず、比較記録を保持。 |
| B | `de7ff7a0d65a638d5d44d4609812af7eb2dc25dc` | FIELD LEDGER | 不採用。案固有の画面構成は回収せず、比較記録を保持。 |
| C | `300e610e81cbe0e6eb0df35b0253efe00968bca2` | THE VENUE | 不採用。案固有の画面構成は回収せず、比較記録を保持。 |
| D | `599cb1f011b8b13a2b185eb1d011949fea60baa4` | SCREENING ROOM | 不採用。案固有の画面構成は回収せず、比較記録を保持。 |
| E | `2ad70020778778432b1f4fe4110383bbae1a1a09` | CONTROL SURFACE | 不採用。案固有の画面構成は回収せず、比較記録を保持。 |
| F | `0a1ef34b620674ec7f8c2c3ba65d5d6aabe69c8f` | FESTIVAL GROUNDS | 不採用。案固有の画面構成は回収せず、比較記録を保持。 |
| G | `ff6e6cbc6c97ac9a24be176527117074fcb53119` | SPECIMEN ARCHIVE | 不採用。案固有の画面構成は回収せず、比較記録を保持。 |
| H | `4fa13f5f127ddccae714657ad8bd16f770c8fcb4` | SIGNAL DECK | 不採用。案固有の画面構成は回収せず、比較記録を保持。 |
| I | `1f194a8f7cdc76bdd552e0a8773a47df38e0ed9b` | COMPANION GARDEN | 不採用。案固有の画面構成は回収せず、比較記録を保持。 |
| J | `022d1e73c269ad70ba75a60a72962f541b5bc329` | SCREENING ROOM final | 不採用。最終案固有の画面構成は回収せず、比較記録を保持。 |
| K | `0dd4ba500630be23d209da51e5eb0839ff111650` | FIELD NOTES final | 暫定ベースライン。既存の実装・検証を回収し、客観的欠陥をこの PR 内で是正。 |
| L | `578248bdfa14a71aff28c3ced61c6e37e574f00c` | WORKSHOP FLOOR | 不採用。案固有の画面構成は回収せず、比較記録を保持。 |

K 内に既に入っている変更は再 cherry-pick しない。2026-12-12 に案固有 PR / Issue を整理した。12/12 方針より前の探索経路は close し、#1472 を唯一の編集開始候補として残す。独立した dev SSR warm-up の PR #1369 は今回の handoff と異なる責務のため open のまま。閉じた PR の変更は履歴として保持し、main への merge / 公開はしていない。

| PR 群 | 12/12 の整理結果 | この handoff の扱い |
| --- | --- | --- |
| #1344–#1348 | closed。統合済み成果は K / #1472 の単一 baseline に含め、別 PR は不要。 | source branch と履歴は保持。#1472 だけで確認する。 |
| #1356–#1357、#1362、#1365 | closed。素材・motion 監査、art direction 正本、media-band prototype の探索系列。 | 2026-12-12 の「探索終了・直接編集」方針で停止。記録は履歴として保持。 |
| #1369 | open。dev SSR warm-up。 | 独立した開発基盤課題のため維持。#1472 の完了条件には含めない。 |
| #1372、#1376–#1377、#1381–#1382、#1385、#1388 | closed。三案 prototype、pre-web visual、proposal fix、spatial study、poster plate。 | 案固有の別 baseline と並行作業を停止。履歴は保持。 |
| #1398–#1399 | closed。poster-plate 差分修正と spatial grammar の残ページ展開。 | 12/12 の直接編集 baseline に置き換え。 |
| #1400 | closed。三案比較 Goal の正本化。 | #1266 最優先節と #1293 の最新方針で superseded。 |

関連の案固有 Issue #1338–#1342、#1353–#1355、#1363–#1364、#1373–#1374、#1379–#1380、#1384、#1386、#1391–#1392 も not planned で close した。#1342 の dev iframe 修正は #1472 の branch に含まれるが main 未統合のため、独立した完了・公開とは記録しない。#1266、#1293、#1471 は編集・最終判断の正本として open を維持。

先行する並行設計系列も整理した。旧 direction-B / 0.8.1 系の #764、#884、#887 と、単一 baseline に置き換わったページ案 #1277–#1278、#1294–#1298、#1316、#1318–#1320 は not planned で close。完了証跡のある skill 導入 #1275 / #1291 と全ページ監査 #1292 は completed で close。これを含め、not planned 32件・completed 3件を close した。

独立した未解決事項として、#1279（Home の客観的不具合）、#1280（composition lint 再発防止）、#1301–#1304（同意バナー / 和文組版 / cover pipeline / metadata）、#1309（activity 同期コスト）、#1317（dev server lifecycle）、#1321（`/design-system` の公開範囲）を open のまま残した。これらの別 issue / owner 判断は #1472 の編集開始を止めず、別々の契約・原因を持つ。PR #1369（dev SSR warm-up）も独立して open。別の #767 owner 指示 backlog や #1302 などはこの handoff branch に移植していない。

## 2026-12-12 Home の指定変更

- Home の選択作品に、GitHub README で使っている WebP カバー画像を再利用した。画像 URL と選択順は Home の作品投影側で管理する。
- Home のページ地はデザインシステムの `bg.canvas` に統一した。`FieldLog` は `ground="canvas"` のときグリッド・粒子・綴じ目を描画せず、他ページの既定 `notebook` は維持する。広告 / runtime、状態、スポンサー領域のページ全幅の地色も除き、カード面は意味トークンを保つ。
- 以下の capture と texture 画像はこの指定変更前の実測であり、Home の最新背景を示す画像ではない。owner の現在の確認先は引き続き `http://127.0.0.1:4174`。この変更後の画面 capture は作成していない。
- 最新のコードと SHA は Draft PR #1472 を参照する。main への merge と本番公開はしていない。

## Issue #1471 の客観的欠陥台帳

| ID | 結果 | 実装・根拠 |
| --- | --- | --- |
| J01 | owner 残課題。公開採用連絡先は未確認。 | `/contact` の GitHub repo は技術連絡用として維持。メール・LinkedIn の採用用途は作らず、連絡経路の owner 確認が必要。 |
| J02 | 是正。年月表示は一覧・詳細で同じ formatter を使う。 | `src/portfolio/components/cards/Works.tsx`、`src/portfolio/components/entry/PortfolioDetail.tsx` と期間/章番号テスト。 |
| J03 | 是正。Tastile 技術根拠を公開 repo に接続。 | `src/about/profile/skills.ts`。公開根拠のない Tauri 行を除去。 |
| J04 | 是正。git facts を 12/12 観測へ更新。 | `src/home/now/data/git-facts.json`、`pnpm run current:facts:check`。別系統の GitHub activity snapshot は観測日を保ち、今回の生成処理は無認証 API の検索レート制限のため中断した。 |
| J05 | 是正。現在の repo 名と説明に統一し、旧 route slug は維持。 | `src/portfolio/data/seed.ts`、`src/portfolio/notion/publish.ts`、`src/home/now/data/roster.ts`、`src/home/feed/overrides.ts`。 |
| J06 | 是正。初期 Archive から Selected works の重複を除外。 | `src/portfolio/components/lists/Index.tsx`。詳細 route と facet 絞り込みは維持し、no-media は既存の欠損表現を維持。 |
| J07 | 一部是正・owner 残課題。MultiSlicer の概要と動機を分離し、空節を飛ばした章番号を連番化。 | `src/portfolio/notion/publish.ts`、`src/portfolio/components/entry/PortfolioDetail.tsx` とテスト。公開根拠が不足する role / result は owner が事実を補う。 |
| J08 | owner 残課題。rights review が未完了である表示を維持。 | `src/portfolio/components/entry/PortfolioEvidenceNotice.tsx` と rights inventory。publication と rights review を混同せず、権利確認が済んだように見せない。 |
| J09 | 是正済み構成を回収。Home は本人・制作活動の説明から始まり、Portfolio の reaction は見出し後。 | K の Home composition (`src/home/chrome/composer.tsx`, `src/editorial/field-notes/`) と `src/routes/portfolio/index.tsx`。実描画証跡を下記に記録。 |
| J10 | 是正。現行 2026 platform と 2025 旧 site の関係、卒業予定・志望を事実に沿って表示。 | `README.md`、`src/editorial/field-notes/canon.ts`、`docs/personal/domain.md`。 |
| J11 | 一部是正・owner 残課題。祭サイトの短い導入・役割、generic `Link` の代替名を追加。日記本文は保持。 | `src/portfolio/notion/publish.ts`。リンク先の現在の公開状態と不足する成果根拠は owner が確認。 |
| J12 | 是正。観測した commit/PR 件数を成果として扱わず、主要 repo の意味と実績面への導線を記載。 | `src/routes/now.tsx`、`src/home/feed/overrides.ts`。activity snapshot の観測日は表示データの基準日として扱う。 |
| J13 | 是正。Panda CSS が import 定数を含む `backgroundImage` 値を静的抽出できず、Home と About の FIELD NOTES 方眼・紙粒子・綴じ目・テープの CSS rule が生成されていなかった。 | `src/editorial/field-notes/parts/surfaces.tsx`、`parts/marks.tsx`、`src/about/components/dossier/Hero.tsx` は URL を CSS 抽出可能な文字列リテラルで宣言。未使用になった `FIELD_NOTE_ASSETS` registry を削除。`panda cssgen` の 7 URL と、Home / About の light・dark 実描画、HTTP 200 を確認。 |

## ローカル起動と編集箇所

作業 branch `1471` は `/Users/rebui/work/my-web-2026/.tmp/worktrees/1471`。この worktree は submodule を登録済み SHA で初期化済み。owner が直接編集して現在のソースを確認する URL は `http://127.0.0.1:4174`。

#### 編集の反映をすぐ見る

標準の development 起動を使う。ソース変更は HMR で反映される。Tool iframe の静的成果物は dev server では配信されない。今回の作業では Home / About と就活向けの各ページを編集するため、`4174` を現在の確認 URL とする。

```sh
cd /Users/rebui/work/my-web-2026/.tmp/worktrees/1471
pnpm install --frozen-lockfile
git submodule update --init --recursive
pnpm dev -- --port 4174
```

開発 URL は `http://127.0.0.1:4174`。この worktree には現在、プレビュー用の build 済み Tool artifact と local `.dev.vars` がある。`.dev.vars` は `.gitignore` 対象で PR に入れない。新しい checkout で開発環境を用意する場合は [docs/development.md](https://github.com/rebuildup/my-web-2026/blob/1471/docs/development.md) の Infisical / mock 手順に従う。`pnpm dev` は `scripts/run/dev.mjs` を使う。

`src/editorial/field-notes/parts/surfaces.tsx` の紙色を一時的に `note.paper` から `note.stock` に変え、Chromium の computed background が `rgb(243, 237, 218)` → `rgb(251, 247, 234)` → `rgb(243, 237, 218)` と dev server 再起動なしで変化・復帰することを実測した。試験変更は復元済み。前後画像は [`hmr/`](1471-handoff/hmr/) に保存した。`backgroundImage` の URL は Panda の静的抽出が読めるリテラルで書く。import 定数との template interpolation では classname だけが出て CSS rule が生成されない。

#### 追加の描画証跡

15 個の Tool iframe を含む全体 capture は `capture.mjs` と同じ 2026-12-12 の実測として下記に保存済み。今回の全コード変更を確認する live build-preview URL は提供しない。以前の `vite preview` (`4173`) は再 build 後も古い CSS bundle を返し、最新コードの確認に使えなかったため停止した。owner による今回の編集・確認は HMR の `4174` を使う。

デザイン/文言を主に編集する箇所:

| 画面・責務 | 直接編集するファイル |
| --- | --- |
| 全体の色・書体・基本表示部品 | `src/editorial/type/tokens.ts`、`src/editorial/type/semantic-tokens.ts`、`src/editorial/primitives/` |
| FIELD NOTES の紙面・質感・装飾 | `src/editorial/field-notes/parts/surfaces.tsx`、`src/editorial/field-notes/parts/marks.tsx`、`public/v2/k/*.svg` |
| Home の導入・本人像・ページ地 | `src/home/chrome/composer.tsx`、`src/home/fieldlog/Hero.tsx`、`src/editorial/field-notes/canon.ts`、`src/editorial/field-notes/parts/surfaces.tsx` |
| Home に掲載する GitHub README の作品画像 | `src/home/fieldlog/readme-works.ts` |
| About の導入・紙面・経歴・技術根拠 | `src/about/components/dossier/Hero.tsx`、`src/about/profile/data.ts`、`src/about/profile/skills.ts` |
| Selected works / Archive / 詳細 | `src/portfolio/data/selected.ts`、`src/portfolio/components/cards/Works.tsx`、`src/portfolio/components/lists/Index.tsx`、`src/portfolio/components/entry/PortfolioDetail.tsx` |
| Portfolio に出す Notion 公開データ | `src/portfolio/notion/snapshot.json` と投影規則 `src/portfolio/notion/publish.ts` |
| Now の現在地と観測説明 | `src/home/now/data/roster.ts`、`src/home/feed/overrides.ts`、`src/routes/now.tsx` |
| Contact の連絡先・案内 | `src/routes/contact.tsx` と `src/contact/` |
| owner が直接スタイルを調整する際の blocking validation | `quality/profile.yaml` の fast gate と `diagnostic_entry_points`。composition audit は明示実行で確認できるが、ローカル編集を妨げない |

## 実描画・操作 Proof

[`1471-handoff/capture.mjs`](1471-handoff/capture.mjs) は publication surface inventory の public URL を読み、ローカル preview を Chromium で取得する。2026-12-12 の実測:

- 104 public URL、253 route / viewport / theme 状態を取得。core 15 route は desktop / mobile light+dark と intermediate light、Portfolio 74 detail route は desktop / mobile light、Tools 15 route は desktop / mobile light。reduced motion を適用。
- route response は 248 状態が HTTP 200。`/admin/invitations/accept` は token を持たない URL のため 5 状態が HTTP 500 status だが、画面は既存の permanent-input 404 を描画する。response status と見出しは既存 Issue #501 の記録範囲内。
- 横 overflow 0、壊れた visible image 0、page error 0。モバイルで `/portfolio/flashbeat-op` と `/portfolio/kaben` の YouTube iframe document request が各 1 回失敗した。iframe の外部可用性は host layout と独立して記録した。
- Tool iframe は 30/30 route-state で child document が読み込み済み。14/15 Tool app は H1 を持つ。`history-quiz` app は H1 を持たず、確認事項として記録した。
- 実操作: `/portfolio` の mobile menu を開き、`aria-expanded=true`・panel visible・Contact link visible を確認。Develop facet を押し、URL が `?facets=develop`、`aria-pressed=true`、表示行 35 件に変わることを確認。
- `pnpm run build` 成功。`node scripts/sync-cf/build-output.mjs` は 15 Tool / 249 artifact files を同期。
- J13 是正後に Panda CSS を再生成し、7 texture URL の CSS rule が出ることを確認。変更前の Chromium capture では Home / About の light / dark grid・grain・stitch・tape URLと、mobile light の描画を確認。URL response は全て HTTP 200。Home は後続の指定変更で canvas ground へ切り替えた。色変更・HMR・復元と About の light / dark 描画画像は [`hmr/`](1471-handoff/hmr/) に保存。
- `src/portfolio/components/entry/PortfolioDetail.test.tsx` と `src/portfolio/notion/publish.test.ts`: 31 tests passed。`pnpm run current:facts:check`: passed。
- #1266 の 12/12 方針に合わせ、C-1〜C-8 composition audit は `validate:fast` の blocking step から外し、`quality/profile.yaml#diagnostic_entry_points` の明示診断として残した。positive / negative fixture と署名 allowlist のテストは `pnpm test` 内で維持。今回の `pnpm run ui:contract:check` は 389 files を走査し、C-1/C-3 0、C-4 27、C-5 40、C-6 10、C-8 1、重複 style group 20、stale allowlist 0、既存抑制 322 を報告して exit 1。残る診断項目は owner のレイアウト選択を fast gate で止めない。
- この指定変更の targeted verification は Biome、TypeScript、architecture check、Panda CSS 抽出が pass。`ui:contract:check` は上記の既知 advisory を出して exit 1。画面 capture と全体 release verification は owner のデザイン編集後にまとめる。
- `QUALITY_GATES_JOBS=1 pnpm run validate:fast` は format / lint、step 1–30 を通過し、step 31 `copy:stale:check` で停止。記録上 current だが owner provenance のない文言 50 件と、新規 review queue 9 件が未確認。全59件と J01 / J04 / J07 / J08 / J11 を [`owner-review.md`](1471-handoff/owner-review.md) に集約した。確認を偽装する owner-confirmation は書いていない。後続 fast gate はこの実行では未確認。今回の編集に対する targeted verification は後述。fast 全体の pass は主張しない。
- `guard check`、明示実行の `git hook run pre-commit`、通常の `git commit` が起動した pre-commit hook は全て pass。Cloudflare 成果物検査は `scripts/cf/`、Infisical 共通認証は `scripts/infisical/auth/strategy.mjs`、開発起動は `scripts/run/dev.mjs`、同期運用 helper は `scripts/sync/operations/ops.mjs`。全参照を更新し、global hook 設定の迂回や guard の無効化はしていない。移動した4スクリプト群の Node tests は 69/69 pass。

証跡は [`1471-handoff/`](1471-handoff/) に保存した。`report.json` は全条件の数値と個別 route の結果、`core-*`, `portfolio-*`, `tools-*` は first-view contact sheet、`full-*.webp` は代表 9 route の full-page、`interaction-*.webp` は実操作後の描画を含む。ルート採否は画面上の最終 aesthetic approval を意味しない。

`biome.json` は `docs/visual/proposals/field-notes/audits/`、`img/proposals/field-notes/manifests/`、その `video-s15/manifest.json` を format 対象から除外する。いずれも capture が出力する生の machine evidence で、整形しても測定結果を変えない一方、出力フォーマットの空白差分を生む。`.mace/` も source ではないため同様に除外した。workspace-local の `.agents/` と `.mace/` は `.gitignore` で Git の対象外にした。値・測定結果は変更していない。

| まとまり | 描画 Proof |
| --- | --- |
| core desktop / mobile、light / dark | [`core-desktop-light.webp`](1471-handoff/core-desktop-light.webp)、[`core-desktop-dark.webp`](1471-handoff/core-desktop-dark.webp)、[`core-mobile-light.webp`](1471-handoff/core-mobile-light.webp)、[`core-mobile-dark.webp`](1471-handoff/core-mobile-dark.webp) |
| Portfolio / Archive 全詳細 | [`portfolio-desktop-light.webp`](1471-handoff/portfolio-desktop-light.webp)、[`portfolio-mobile-light.webp`](1471-handoff/portfolio-mobile-light.webp) |
| 15 Tool app iframe | [`tools-desktop-light.webp`](1471-handoff/tools-desktop-light.webp)、[`tools-mobile-light.webp`](1471-handoff/tools-mobile-light.webp) |
| 実操作 | [`interaction-mobile-menu.webp`](1471-handoff/interaction-mobile-menu.webp)、[`interaction-portfolio-filter.webp`](1471-handoff/interaction-portfolio-filter.webp) |
| FIELD NOTES texture と owner-edit HMR | [`hmr-before.webp`](1471-handoff/hmr/hmr-before.webp)、[`hmr-after-edit.webp`](1471-handoff/hmr/hmr-after-edit.webp)、[`hmr-after-restore.webp`](1471-handoff/hmr/hmr-after-restore.webp)、[`texture-dark.webp`](1471-handoff/hmr/texture-dark.webp)、[`texture-mobile-light.webp`](1471-handoff/hmr/texture-mobile-light.webp)、[`about-texture-light.webp`](1471-handoff/hmr/about-texture-light.webp)、[`about-texture-dark.webp`](1471-handoff/hmr/about-texture-dark.webp) |
| Home / About / Portfolio / Now / Contact / MultiSlicer / 宇部高専祭 / AE DevTools / ProtoType の full-page | [`full-home-desktop.webp`](1471-handoff/full-home-desktop.webp)、[`full-about-desktop.webp`](1471-handoff/full-about-desktop.webp)、[`full-portfolio-desktop.webp`](1471-handoff/full-portfolio-desktop.webp)、[`full-now-desktop.webp`](1471-handoff/full-now-desktop.webp)、[`full-contact-desktop.webp`](1471-handoff/full-contact-desktop.webp)、[`full-portfolio--multislicer-desktop.webp`](1471-handoff/full-portfolio--multislicer-desktop.webp)、[`full-portfolio--kosen-fes-2025-desktop.webp`](1471-handoff/full-portfolio--kosen-fes-2025-desktop.webp)、[`full-portfolio--ae-devtools-desktop.webp`](1471-handoff/full-portfolio--ae-devtools-desktop.webp)、[`full-tools--prototype-desktop.webp`](1471-handoff/full-tools--prototype-desktop.webp) |

## owner に残す確認事項

- J01: 採用連絡に公開してよい channel と実到達性の確認。具体的な設問は owner packet に集約。
- J07 / J11: 事実を確認できる role・結果・実物 URL の補完。根拠がなければ主張は追加しない。宇部高専祭の archive / URL 状態も packet に記録。
- J08: 旧サイトの全作品・添付メディアを開示付きで公開する owner 許可は 2026-11-02 に記録済み。各 asset の権利 evidence は unreviewed のままなので、その表示を維持。除外・撤回したい画像があれば packet に slug と対象を指定。
- J04: git facts は 12/12 に更新済み。別系統の GitHub activity snapshot は 11/20 の観測を保持している。無認証 Search API の rate limit で更新を中断したため、owner が利用可能な認証済み同期経路で更新するか、11/20 観測の維持を確認。
- 明示診断 `pnpm run ui:contract:check`: Home sunken interleaf C-1/C-3 1 件ずつ、C-4 grid 26、C-5 list 39、C-6 control 10、重複 style group 20 の現状を確認し、本人が望むレイアウト・プリミティブ採用を編集する。診断は fast gate ではない。positive / negative fixture は継続して実行される。
- [`owner-review.md`](1471-handoff/owner-review.md) に public copy 59 件（current だが owner provenance 未取得 50、blocking queue 9）と J01 / J04 / J07 / J08 / J11 を集約した。owner の確認日と traceable reference がそろうまで public copy registry を更新しない。確認後に `copy:stale:check` と未実行の後続 fast gate を再実行する。
- Capture の外部 YouTube embed request 2 件は再確認対象。layout・image の機械指標には影響せず、外部 iframe の応答可用性だけが未確定。
- 最終の美的調整は owner がこの worktree/branch 上で直接編集する。main merge と本番公開は別段階。
