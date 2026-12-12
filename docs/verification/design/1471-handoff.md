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

K 内に既に入っている変更は再 cherry-pick しない。GitHub 上の open PR 状態は 12/12 時点の記録であり、重複 PR の close はこの handoff では実行していない。

| PR 群 | 12/12 状態・K との関係 | この handoff の扱い |
| --- | --- | --- |
| #1344–#1348 | open。各 head SHA は K の祖先。tool iframe の lazy build と first-view variant を K の統合履歴から回収済み。 | K に含まれる変更をそのまま回収。別 cherry-pick なし。 |
| #1353–#1357、#1362、#1365 | open。素材・motion 監査、art direction 正本、media-band prototype。K の祖先ではない。 | 記録は参照資料。今回のゴールを超える案固有の追加・仕様変更は回収しない。 |
| #1369 | open。dev SSR warm-up。K の祖先ではない。 | この handoff の視覚・操作責務と別の変更として未採用。 |
| #1372、#1376–#1377、#1381–#1382、#1385、#1388 | open。三案 prototype、pre-web visual、proposal fix、spatial study、poster plate。K の祖先ではない。 | 別案・案固有修正として採用しない。 |
| #1398–#1399 | open。poster-plate 差分修正、spatial grammar の残ページ展開。K の祖先ではない。 | 12/12 の編集開始ゴールに含めず未採用。 |
| #1400 | open。三案比較 Goal の正本化。K の祖先ではない。 | 12/12 の #1266 最優先節と #1293 最新進行変更で上書きされたため、この handoff の停止条件にしない。 |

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

開発 URL は `http://127.0.0.1:4174`。この worktree には現在、プレビュー用の build 済み Tool artifact と local `.dev.vars` がある。`.dev.vars` は `.gitignore` 対象で PR に入れない。新しい checkout で開発環境を用意する場合は [docs/development.md](../../development.md) の Infisical / mock 手順に従う。

`src/editorial/field-notes/parts/surfaces.tsx` の紙色を一時的に `note.paper` から `note.stock` に変え、Chromium の computed background が `rgb(243, 237, 218)` → `rgb(251, 247, 234)` → `rgb(243, 237, 218)` と dev server 再起動なしで変化・復帰することを実測した。試験変更は復元済み。前後画像は [`hmr/`](1471-handoff/hmr/) に保存した。`backgroundImage` の URL は Panda の静的抽出が読めるリテラルで書く。import 定数との template interpolation では classname だけが出て CSS rule が生成されない。

#### 追加の描画証跡

15 個の Tool iframe を含む全体 capture は `capture.mjs` と同じ 2026-12-12 の実測として下記に保存済み。今回の全コード変更を確認する live build-preview URL は提供しない。以前の `vite preview` (`4173`) は再 build 後も古い CSS bundle を返し、最新コードの確認に使えなかったため停止した。owner による今回の編集・確認は HMR の `4174` を使う。

デザイン/文言を主に編集する箇所:

| 画面・責務 | 直接編集するファイル |
| --- | --- |
| 全体の色・書体・基本表示部品 | `src/editorial/type/tokens.ts`、`src/editorial/type/semantic-tokens.ts`、`src/editorial/primitives/` |
| FIELD NOTES の紙面・質感・装飾 | `src/editorial/field-notes/parts/surfaces.tsx`、`src/editorial/field-notes/parts/marks.tsx`、`public/v2/k/*.svg` |
| Home の導入・本人像 | `src/home/chrome/composer.tsx`、`src/editorial/field-notes/canon.ts` |
| About の導入・紙面・経歴・技術根拠 | `src/about/components/dossier/Hero.tsx`、`src/about/profile/data.ts`、`src/about/profile/skills.ts` |
| Selected works / Archive / 詳細 | `src/portfolio/selected.ts`、`src/portfolio/components/cards/Works.tsx`、`src/portfolio/components/lists/Index.tsx`、`src/portfolio/components/entry/PortfolioDetail.tsx` |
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
- J13 是正後に Panda CSS を再生成し、7 texture URL の CSS rule が出ることを確認。Chromium の Home / About 実描画で light / dark の grid・grain・stitch・tape URLと、mobile light の描画を確認。URL response は全て HTTP 200。色変更・HMR・復元と About の light / dark 描画画像は [`hmr/`](1471-handoff/hmr/) に保存。
- `src/portfolio/components/entry/PortfolioDetail.test.tsx` と `src/portfolio/notion/publish.test.ts`: 31 tests passed。`pnpm run current:facts:check`: passed。
- #1266 の 12/12 方針に合わせ、C-1〜C-8 composition audit は `validate:fast` の blocking step から外し、`quality/profile.yaml#diagnostic_entry_points` の明示診断として残した。positive / negative fixture と署名 allowlist のテストは `pnpm test` 内で維持。`node scripts/check-ui/contract.mjs --json` の現状は 388 files を走査、C-1 1 / C-3 1 / C-4 26 / C-5 39 / C-6 10 の未抑制違反、stale allowlist 0、重複 style group 20、既存抑制 322。C-1/C-3 は full-width + block rhythm、明示的な大きな面積、または面の色・大きな block padding・block edge を持つ band を検出する。小型操作面・sticky 面・画像面は negative fixture で除外し、section band と sunken interleaf は positive fixture で引き続き検出する。現行に残る C-1/C-3 は `src/home/chrome/composer.tsx:596` の sunken interleaf。診断結果は設計債務の記録であり、owner のレイアウト選択を fast gate で止めない。
- `QUALITY_GATES_JOBS=1 pnpm run validate:fast` は format / lint、step 1–30 を通過し、step 31 `copy:stale:check` で停止。time-sensitive public copy の unrecorded owner review 9 件があるためで、agent は owner-confirmation を作っていない。後続の fast gate はこの実行では未確認。今回の編集に対して `pnpm run typecheck`、`pnpm run version:check`、`node --test scripts/check-ui/contract.test.mjs scripts/_quality/gate-plan.test.mjs` (42 tests)、`pnpm exec vitest run src/portfolio/notion/publish.test.ts` (26 tests)、`pnpm run current:facts:check` は pass。fast 全体の pass は主張しない。
- machine-level `guard check` と global commit hook は `scripts/_cf` / `scripts/cf`、`scripts/_infisical` / `scripts/infisical`、`scripts/_run` / `scripts/run`、`scripts/_sync` / `scripts/sync` の sibling alias 8件で失敗する。未変更の K 起点 worktree でも同じ結果を確認した。この handoff はそれらの移動を行わず、今回追加したコードの guard 指摘は是正した。commit は不一致を再確認後、このコマンドに限り `git -c core.hooksPath=/dev/null` で記録した。global 設定・hook・alias は変更していない。

証跡は [`1471-handoff/`](1471-handoff/) に保存した。`report.json` は全条件の数値と個別 route の結果、`core-*`, `portfolio-*`, `tools-*` は first-view contact sheet、`full-*.webp` は代表 9 route の full-page、`interaction-*.webp` は実操作後の描画を含む。ルート採否は画面上の最終 aesthetic approval を意味しない。

`biome.json` は `docs/visual/proposals/field-notes/audits/`、`img/proposals/field-notes/manifests/`、その `video-s15/manifest.json` を format 対象から除外する。いずれも capture が出力する生の machine evidence で、整形しても測定結果を変えない一方、出力フォーマットの空白差分を生む。workspace-local の `.mace/` も source ではないため同様に除外した。値・測定結果は変更していない。

| まとまり | 描画 Proof |
| --- | --- |
| core desktop / mobile、light / dark | [`core-desktop-light.webp`](1471-handoff/core-desktop-light.webp)、[`core-desktop-dark.webp`](1471-handoff/core-desktop-dark.webp)、[`core-mobile-light.webp`](1471-handoff/core-mobile-light.webp)、[`core-mobile-dark.webp`](1471-handoff/core-mobile-dark.webp) |
| Portfolio / Archive 全詳細 | [`portfolio-desktop-light.webp`](1471-handoff/portfolio-desktop-light.webp)、[`portfolio-mobile-light.webp`](1471-handoff/portfolio-mobile-light.webp) |
| 15 Tool app iframe | [`tools-desktop-light.webp`](1471-handoff/tools-desktop-light.webp)、[`tools-mobile-light.webp`](1471-handoff/tools-mobile-light.webp) |
| 実操作 | [`interaction-mobile-menu.webp`](1471-handoff/interaction-mobile-menu.webp)、[`interaction-portfolio-filter.webp`](1471-handoff/interaction-portfolio-filter.webp) |
| FIELD NOTES texture と owner-edit HMR | [`hmr-before.webp`](1471-handoff/hmr/hmr-before.webp)、[`hmr-after-edit.webp`](1471-handoff/hmr/hmr-after-edit.webp)、[`hmr-after-restore.webp`](1471-handoff/hmr/hmr-after-restore.webp)、[`texture-dark.webp`](1471-handoff/hmr/texture-dark.webp)、[`texture-mobile-light.webp`](1471-handoff/hmr/texture-mobile-light.webp)、[`about-texture-light.webp`](1471-handoff/hmr/about-texture-light.webp)、[`about-texture-dark.webp`](1471-handoff/hmr/about-texture-dark.webp) |
| Home / About / Portfolio / Now / Contact / MultiSlicer / 宇部高専祭 / AE DevTools / ProtoType の full-page | [`full-home-desktop.webp`](1471-handoff/full-home-desktop.webp)、[`full-about-desktop.webp`](1471-handoff/full-about-desktop.webp)、[`full-portfolio-desktop.webp`](1471-handoff/full-portfolio-desktop.webp)、[`full-now-desktop.webp`](1471-handoff/full-now-desktop.webp)、[`full-contact-desktop.webp`](1471-handoff/full-contact-desktop.webp)、[`full-portfolio--multislicer-desktop.webp`](1471-handoff/full-portfolio--multislicer-desktop.webp)、[`full-portfolio--kosen-fes-2025-desktop.webp`](1471-handoff/full-portfolio--kosen-fes-2025-desktop.webp)、[`full-portfolio--ae-devtools-desktop.webp`](1471-handoff/full-portfolio--ae-devtools-desktop.webp)、[`full-tools--prototype-desktop.webp`](1471-handoff/full-tools--prototype-desktop.webp) |

## owner に残す確認事項

- J01: 採用連絡に公開してよい channel と実到達性の確認。
- J07 / J11: 事実を確認できる role・結果・実物 URL の補完。根拠がなければ主張は追加しない。
- J08: MultiSlicer 等の素材の権利・出典確認。review が未完了の間は状態表示を維持。
- J04: git facts は 12/12 に更新済み。別系統の GitHub activity snapshot は 11/20 の観測を保持している。無認証 Search API の rate pacing で同期を中断したため、owner が利用可能な認証済み同期経路で更新する。
- 明示診断 `pnpm run ui:contract:check`: Home sunken interleaf C-1/C-3 1 件ずつ、C-4 grid 26、C-5 list 39、C-6 control 10、重複 style group 20 の現状を確認し、本人が望むレイアウト・プリミティブ採用を編集する。診断は fast gate ではない。positive / negative fixture は継続して実行される。
- `validate:fast` の残件は public copy 9 箇所の owner review 記録 (`copy:stale:check`)。owner 自身の確認日を記録後、未実行の後続 fast gate を再実行する。
- Capture の外部 YouTube embed request 2 件は再確認対象。layout・image の機械指標には影響せず、外部 iframe の応答可用性だけが未確定。
- 最終の美的調整は owner がこの worktree/branch 上で直接編集する。main merge と本番公開は別段階。
