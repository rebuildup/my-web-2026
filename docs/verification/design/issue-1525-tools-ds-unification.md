# Issue #1525: /tools 一覧・個別面のトーンとコントロールを新デザインシステムへ統一 — 検証記録

作成: 2026-12-18 / branch `1525` / PR #1542（base: `release-0-25-0`。本記録は rebase 3回後 — 初回記録 base `23261ca10`、trunk に #1521（PR #1540）/ #1522（PR #1541）/ #1523（PR #1544）/ #1524（portfolio 面改修）が着地後は base `8ae5c7372`。同時に trunk へ本 ticket の ledger format 修正と同一の patch（`bad882c5c`）が着地したため、rebase で重複 commit は落とした）。#1523/#1524 の着地により before/after を base `8ae5c7372` から同一スクリプトで採り直した。

## 0. 受入基準との対応表（Issue 本文の要件 ↔ 実装 ↔ 証拠）

| Issue 本文の要件 | 実装 | 証拠 |
| --- | --- | --- |
| ツール一覧および操作領域は DS-1 で定義された適切な幅バリアント（`wide` 等）を使用し、実用上の作業幅を損なわないこと | 一覧は `PageSection`（内部で `Container variant="wide"` = `sizes.page` 1024px + 共有 gutter ramp 16/24/32px）に乗っており、**変更前からページ固有の width 決定は存在しない**ことを確認した（維持）。個別面の 404 / `host_disabled` / `blocked` プレースホルダーにあった ad-hoc `maxWidth: 720px` を削除し、ラップする `Container`（default variant = `sizes.measure` 800px）に幅を一元化 | §2.1 / §2.2、Before/After スクリーンショット（プレースホルダー面で本文幅 720px → 768px への意図した収束） |
| ボタン・リンク・ツールカードを DS-2 の規約へ統一する | ① 一覧のツールカード全体リンクを `ControlLink`（DS-2 C-6 — Home の filmstrip リンクと同型の「メディア + テキストを含む構造化リンク」）へ移行。共有の control interaction contract（`controlMotionClass` 150ms `durations.control` 遷移 + 1px activation press）、ink focus ring、`buttonPop` hover one-shot が primitive 側の単一定義に一本化され、手書きの `_focusVisible` outline（offset 4px）/ `color: inherit` / `textDecoration: none` を削除。② カード CTA「開く」の ink + underline アフォーダンスを共有 const `linkAccent`（C-7）へ置換（byte-identical な手書きコピーだった）。③ 個別面プレースホルダーの「ツール一覧に戻る」リンクを `TextLink`（DS-2 C-6）へ移行 | §2.1 / §2.2 |
| ツールカードを DS-3 の規約へ統一する | layout-system.md §4.4 の判定規約をカードごとに適用した結果、**ツールカードは「囲わない」側に判定**される: 反復ナビゲーションリストの peer 項目であり、機械的テスト（「whitespace + hairline 1 本で同じ意味が成立するならカードにしない」）において箱は意味を増やさない。Issue #764（1px border が旧サーフェスを「カードグリッド」に見せた実測）と #887 の owner 決定により、公開一覧はボーダレスを維持する。よって box（`Panel`）へは変換せず、無箱表現のままで §4.4 無矛盾と判断した。カテゴリタグ / 「準備中」バッジは `Badge` primitive のまま（コントロール語彙 = §4.4 の例外側）。`CountRow` の `border.subtle` hairline 区切りも「Never enclose」表の正規表現 | §2.1 / §3 |
| 既存のツール機能・サブモジュール連携・公開 URL・a11y を維持する | embed 可能シェル（#911 の full-viewport iframe・chrome なし・`host_message` 契約）は一切変更していない。公開 URL・sitemap・canonical・robots の宣言は不変（`publication:check` PASS: 106 public URLs +0/-0、external hosts +0/-0）。ブラウザ契約テスト `browser/tools/index.spec.ts` のセレクタ（`a[href="/tools/<slug>"]`、`data-tool-badge`、`data-tool-state`）は互換のまま全 pass | §4 |

## 1. 変更ファイル

対象ファイル境界（Issue 本文の正本）内のみ:

- `src/routes/tools.index.tsx` — `Link` → `ControlLink`、`cta` → `linkAccent` 合成、§4.4 判定をコメントとして明記
- `src/routes/tools.$slug.tsx` — `Link` / `<a>` + 手書き `linkAccent` → `TextLink`、ad-hoc `maxWidth: 720px` 削除（2箇所）

対象境界外（契約の正本側で、実装変更の帰結として必要最小限）:

- `knip.json` — status-only capture スクリプト `scripts/capture/tools-ds.mjs` を `entry` に登録（手動起動のため knip が到達できない。`capture-ds4.mjs` と同一の既存パターン）
- `quality/ui/contract.json` — C-8 `enumerationAllowlist` の `tools.$slug.tsx` エントリを 3 → 2 へ縮小。debt mirror は exact を契約するため、バックリンクが `TextLink`（`href` 付き）になったことで第3の `.map(`（`allViolations`）が scanner の proximity window（800 chars）内に入り live violation が 2 になったことに追従。意味上の正当化理由（closed diagnostic vocabulary）は不変。
- `quality/ledgers/closure-ledger.json` — trunk 既存の `format:check` 違反の是正。本 ticket で commit したが、trunk へ同一 patch（`bad882c5c` style(ledger): apply biome format）が着地したため rebase で落とし、分岐側は trunk と無 diff で通過させた。

## 2. Proof 1 — Before / After スクリーンショットと `scrollWidth <= clientWidth` 実測

### 2.1 計測方法（status-only 自動 assert スクリプト）

`scripts/capture/tools-ds.mjs` を新設した。`vite build` + Tool artifact（`scripts/build/tools.mjs --tool=prototype` + `scripts/sync-cf/build-output.mjs`）後のローカル preview サーバ（`scripts/tasks/bootstrap.mjs` — Playwright gate と同一、loopback のみ、ローカル D1 状態ディレクトリ以外の binding には触れない）に対し、実描画を Playwright Chromium で計測する。

- **surface**: `/tools`（一覧）· `/tools/prototype`（代表ツール面 = embeddable shell、iframe の実 artifact を含む）· `/tools/<未登録slug>`（404 プレースホルダー — `host_disabled` / `blocked` プレースホルダーと同一の chrome + バックリンク構成。現行 manifest には `host_disabled` エントリが存在しないため、この面で代用した）
- **matrix**: desktop 1280×900 / mobile 375×812 / mobile 390×844 × light / dark（`colorScheme` emulation）= 3 surface × 3 viewport × 2 scheme = 18 組
- **assert**（1つでも失敗で exit 1、失敗した計測は証拠として commit されない）:
  - document 要素および各領域（nav / 全 `<section>` / ツールグリッド `ul` / embed shell `[data-route="tools/$slug"]`）の `scrollWidth <= clientWidth`（+1px の sub-pixel 許容）
  - 各面がルート固有の marker を DOM に持つこと（一覧: `[data-tool-slug]`、shell: `iframe[title]`、404: `[data-testid="tools-not-found"]`）
  - 一覧の lazy preview 画像が全て読み込み完了していること（読み込み途中の画面を証拠にしないため scroll walk を実施）

### 2.2 計測結果

- before（base `8ae5c7372` = rebase 後 trunk head、本 ticket の変更なし）: 18 組 72 region 観測、overflow **0**
- after（本 branch、同一 base）: 18 組 72 region 観測、overflow **0**

（初回記録 base `9179fe9c4` では 54 region だったが、trunk に #1523（/portfolio 改修）が着地したことで base 側の計測対象領域が増えた — before/after 同数で比較可能。）

生の観測値（領域ごとの scrollWidth / clientWidth の実測）は各ラベル配下の
`tools-ds-observations-<label>.json` に commit した。スクリーンショット（19 ファイル/ラベル）:

- `docs/verification/design/issue-1525/before/` — base `8ae5c7372` の実描画
- `docs/verification/design/issue-1525/after/` — 本 branch の実描画

| 面 | Before（代表例） | After（代表例） |
| --- | --- | --- |
| `/tools` 一覧 | `tools-index-desktop-light.webp` / `tools-index-mobile-375-light.webp` / `tools-index-mobile-390-dark.webp` 等 | 同名（after 配下） |
| `/tools/prototype` | `tool-shell-desktop-light.webp` 等 | 同名（after 配下） |
| `/tools/<unknown>` | `tool-not-found-desktop-light.webp` 等 | 同名（after 配下） |

### 2.3 見た目の変化（意図した DS 収束のみ）

- 一覧カード: hover で `buttonPop` one-shot（Home の filmstrip と同じ無条件モーション、ADR-0029）と 1px press が効くようになった。resting 状態の見た目は不変（無箱・無影・無着色）。
- カード CTA「開く」: resting は不変（underline 1px / offset 0.18em）。focus ring がカード全体にかかる（ControlLink の ink ring、offset 2px — 旧 4px からの収束）。
- プレースホルダーのバックリンク: `TextLink` の hover で ink step（`text.accent` → `text.default`）+ underline offset 0.15em（旧 0.18em からの収束）。hover の太さステップ（linkAccent 由来）は TextLink では発生しない。
- プレースホルダー本文幅: 720px → 768px（Container default の内容幅）。

## 3. Proof 2 — ゲート結果

| ゲート | 結果 |
| --- | --- |
| `tsc --noEmit` | OK（exit 0） |
| `biome check`（対象ファイル + capture script） | OK |
| `ui:contract:check` | 0 violation(s), 420 suppressed, 0 stale across 384 files |
| `css:check` | OK（panda cssgen 生成 CSS への抽出確認） |
| `a11y:reduced-motion:check` | clean（preference read / opt-out の新設なし — ADR-0029 整合。`buttonPop` は #1534 後の契約どおり無条件再生） |
| 対象テスト: `test/contract/tools/public-projection.test.ts` + `src/tools/registry.test.ts` | 51 passed |
| 対象テスト: `browser/tools/index.spec.ts` | 5 passed / 1 skipped（skipped は「manifest に `host_disabled` が存在しない」ことによる既存の skip。本 ticket で生じていない） |
| `validate:fast` | **全 73 step 通過（exit 0）** — `GIT_CONFIG_GLOBAL=$(mktemp)`（下記環境差の注記を参照）。初回記録では step 45（vitest 全体）の cors test が高負荷タイムアウト、step 48 で knip が新規スクリプトを報告したが、どちらも本 ticket の変更への追従（knip entry 登録）または非再現であり、rebase 後の再実行で解消 |
| `docs:contamination:check` | clean — 3215 file(s) scanned |
| `publication:check` | PASS — 106 public URLs +0/-0、external hosts +0/-0（公開 URL の不変を機械確認） |

### 環境差の注記（ローカル sandbox のみ）

- このサンドボックスの global git config には `url.*.insteadOf`（`git@github.com:` → https の認証 shim）があり、`tools:provenance:check` は rewrite の存在自体を fail 条件とするため、shim が有効な状態では step 29 で失敗する。submodule pin 自体は pass であり、`GIT_CONFIG_GLOBAL=$(mktemp)`（= rewrite のない CI runner と同条件）で全 step が通過する。#1518 / #1519 の記録と同一の既知環境差。
- `publication:check` の snapshot は submodule の checkout 状態に依存する（surface の `files` 一覧に `external/<tool>/public/**` が入るため）。submodule を全て init した状態では trunk の snapshot と無 diff（+0/-0）で pass し、commit 済み evidence の変更は不要だった（試行時に生成した部分 checkout 状態の snapshot は破棄した）。
- 初回の `validate:fast` で step 45（`pnpm run test` = vitest 全体）の `test/contract/edge/cors.test.ts > leaves the SSR surfaces free of API CORS headers` が 5000ms タイムアウトした。本 ticket は CORS / SSR surface に触れておらず、単体実行では 4 tests / 4 passed（11.5s）、再実行でも非再現した — sandbox の高負荷下での flaky timeout（CI は `retries` ありの環境）。記録として保持する。

## 4. 機能維持の確認

- **embeddable shell**: `ToolEmbedShell`（100dvh iframe・`sandbox` / `referrerPolicy` / `allow` / `allowFullScreen` 宣言どおり・`useToolHostMessage` 契約）は diff に含まれない。full-viewport の all-page サーフェスであり DS 統一の対象外（owner decision #911）。
- **公開 URL**: `/tools`、`/tools/<slug>` の head（canonical / robots / og）は不変。`publication:check` PASS。
- **a11y**: カードの accessible name は従来どおり可視テキスト全体（WCAG 2.5.3 Label in Name — #718/#785 の契約を維持）。`ControlLink` / `TextLink` の focus ring は DS-2 の 2px `border.focus`。`main: 'none'` の landmark 契約（`scripts/check-a11y/landmarks/rules.mjs`）は未変更。
- **サブモジュール連携**: `scripts/build/tools.mjs` の artifact パイプライン・`sync-cf/build-output.mjs` の契約は不変（計測時に `--tool=prototype` で実行し pass）。

## 5. 再現手順

```bash
git fetch origin && git worktree add ~/work/my-web-2026-1525 -b 1525 origin/release-0-25-0
cd ~/work/my-web-2026-1525 && pnpm install && git submodule update --init
pnpm exec vite build && node scripts/build/tools.mjs --tool=prototype && node scripts/sync-cf/build-output.mjs
node scripts/capture/tools-ds.mjs --label=after     # assert + artefact
GIT_CONFIG_GLOBAL=$(mktemp) pnpm run validate:fast
```

before の計測は base（rebase 後 trunk head `9179fe9c4`）を detached worktree に checkout し、同一スクリプトを `--label=before` で実行して得た（スクリプトは before 時点には存在しないため、本 branch のものをコピーして使用 — 計測器を同一にするため）。初回計測 base `23261ca10` の分は、rebase に合わせて before/after を取り直して置き換えた。
