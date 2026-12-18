# DS-4: 共通クローム（PublicNav / PageHero / 共通フッター）の新デザイン体系統一 — 検証記録（Issue #1520）

親 Issue: #1484（上流デザインシステム還元 / DAG 1段目）。本 ticket は DS-4
「共通クロームを新デザイン体系へ統一」の Falsifiable Minimal Proof を完了させる。

- branch `1520` / PR #1539（base: `release-0-25-0`）
- before 基準: `origin/release-0-25-0` = `d023e6399`（DS-1 #1517 / DS-2 #1518 / DS-3 #1519 / #1534 ADR-0029 着地後）
- after 基準: 本 branch head `3c35ecf8a`
- 測定スクリプト: `scripts/capture-ds4.mjs`（生の観測値は本ディレクトリの
  `ds4-chrome-observations-before.json` / `ds4-chrome-observations-after.json`）

## 1. 対象と結論の要約

| 対象 | 判定 | 本 ticket での変更 |
| --- | --- | --- |
| `src/editorial/menu/PublicNav.tsx` | **要改修** → 実施 | 幅を `Container variant="wide"` へ、リンクを `TextLink` へ、ハンバーガーを `Button` へ（§2） |
| `src/editorial/primitives/blocks/PageHero.tsx` | 既に適合 | コード変更なし。幅は `PageSection` 経由の `Container variant="wide"`（DS-1 #1517 で着地済み）→ §3.1 で証跡 |
| `src/home/chrome/footer.tsx`（`Footer`） | 既に適合 | コード変更なし。`Container`（default = `sizes.measure`）+ `TextLink` → §3.2 |
| `src/about/components/AboutPage.tsx` `ExternalHandlesFooter` | 既に適合 | コード変更なし。`Container variant="wide"` + `TextLink variant="chip"` → §3.2 |

DS-1/DS-2 の着地により `PageSection` / `Container` / `TextLink` 経由で既に
新体系に乗っていた共用フロントは本 ticket で触れず、**PublicNav が最後の
ad-hoc 実装だった**。これを潰したのが本 ticket の本体である。

## 2. PublicNav の変更（本 ticket の実装）

### 2.1 幅（DS-1, layout-system.md §5.0）

- バーの ad-hoc `maxWidth: '64rem'`（= 1024px の手書き再現）と
  `paddingInline: { base: '4', md: '6', lg: '8' }`（gutter ramp の手書きコピー）を
  削除し、`Container variant="wide"` 1 行に置換。幅の正本は `sizes.page`
  （800px / 1024px / fullBleed の 3 択から `wide` を選択）に一元化した。
  「ページ側のマジックナンバー幅指定を残さない」要件の消化。
- モバイルパネルの手書き `paddingInline: { base: '4', md: '6' }` も同じ
  `Container` に置換。旧実装は **lg 段階が欠落しており**、lg（≥1024px
  viewport でメニューを開いた場合）にバーとパネルの左端が 8px ずれていた。
  置換後は全段階でバーとパネルの縁が揃う（バグ修正を兼ねる）。
- `#777` の container query（`NAV_STRIP_QUERY` = `@container (min-width: 44em)`）
  による「デスクトップは一段組み、収まらなければ compact menu」の契約は
  変更していない。`PublicNav.test.ts` 10 件（isActiveRoute / NAV_STRIP_QUERY
  の容器クエリ契約）は無変更で通過。

### 2.2 リンク・アクション（DS-2 C-6）

| 旧実装（ad-hoc） | 新実装 | 根拠 |
| --- | --- | --- |
| ナビリンク（desktop/mobile）: 生 `<a>` に underline / padding / border / focus ring を手書き | `TextLink`（desktop = `inline` / mobile = `standalone`） | C-6「TextLink owns the inline-link affordance (ink + underline)」。underline・offset・hover ink step・focus ring は primitive の契約に一本化 |
| 現ページ強調: `isActive` 分岐で color / weight / thickness / border を直接切替 | `[aria-current="page"]` 属性セレクタの overlay（`text.default` + weight 700 + underline 2px） | 強調は weight + 罫線の 2 チャネルで色に依存しない（Issue #887 / WCAG 2.2 1.4.1 を維持）。属性セレクタにより cascade 順に依存しない上書きを保証 |
| ブランドワードマーク: 生 `<a>` 手書き | `TextLink` + brand typography の overlay（heading font / 下線は `border.strong` の見出し例外を維持） | 同上 |
| ハンバーガートリガー: 生 `<button>` 手書き（border / radius / bg / focus ring） | `Button variant="secondary" frame="subtle" size="sm"` + icon slot に ⇄ 記号 | C-6「Button owns the boxed control」。controlMotion（150ms）・buttonPop・focus ring は primitive 契約に一本化 |
| Escape 時フォーカス返還: `buttonRef`（生 ref） | トリガーの安定な `id` 経由（`document.getElementById(buttonId)?.focus()`） | `Button` が hover 用の内部 ref を持有するため二重 ref は衝突する。挙動は同一（§4 の実測で確認） |

意図的な差分（旧 → 新）:

- underline offset 0.18em → TextLink の 0.15em（DS-2 のトークン値に統一）。
- ad-hoc の `transition: color 120ms ease` を削除。DS-2 契約では TextLink は
  control transition を持たない（hover は ink step、#1518 検証記録 §2 参照）。
- モバイルパネル各行の枠線ボックス（`border` + `borderRadius: md`）を外し、
  `TextLink variant="standalone"` の語彙（hover = `bg.subtle`）に統一。
  枠線ボックスは §4.4 / C-5 の「単純な羅列を箱で囲まない」側に寄せる判断。
- トリガーが Button secondary の control chrome（`bg.surface` + subtle frame +
  150ms transition + buttonPop）を得る。ADR-0029（#1534）に従い motion は
  無条件で再生され、preference read / opt-out は新設していない。

### 2.3 スクリーンショット比較（Proof 1）

`docs/verification/design/issue-1520/` 配下に before / after を commit した
（撮影条件: desktop 1440×900 / mobile 375×812 / mobile 390×844 × light / dark、
`deviceScaleFactor: 2`、自己ホスト webfont 読込済み）。

| ファイル群 | 内容 |
| --- | --- |
| `full-*-*.webp` | ページ全体（PublicNav + PageHero + 共通フッター） |
| `nav-*-*.webp` | PublicNav 単体（desktop は strip、mobile は閉状態） |
| `nav-mobile-*-menu-open.webp` | モバイルパネル展開時（before は枠線ボックス、after は standalone 行 + Button トリガー） |
| `nav-*-focus.webp` / `nav-*-hover.webp` | キーボードフォーカス・hover の実動作時点 |
| `hero-*-*.webp` | PageHero 単体 |
| `footer-*-*.webp` | 共通フッター単体 |

代表差分: モバイルパネルの before（枠線ボックスの連続）→ after（`TextLink`
standalone の行 + Button secondary のトリガー）。デスクトップ・ヒーロー・
フッターは DS-1/DS-2 で既に適合しているため差分なし（同一描画の確認が
Proof の目的）。

## 3. 既に適合済みのクロームの証跡

### 3.1 PageHero

- 幅: `PageHero` は `PageSection rhythm="hero"` をレンダーし、`PageSection`
  は内部で `Container variant="wide"`（`src/editorial/primitives/blocks/PageSection.tsx`
  — DS-1 #1517 の commit `8cb646c1e` で導入）。
- スクリーンショット: `hero-desktop-light/dark.webp` /
  `hero-mobile-375-*.webp` / `hero-mobile-390-*.webp`。コンテンツ幅は
  1024px キャンバス + gutter ramp に乗っている（全 viewport で
  `scrollWidth == clientWidth`、§4）。
- リンク表現: PageHero 自体はリンクを生成しない（aside は各ページの
  content。AboutPage の利用箇所は `EditorialIndex` / `TextLink`）。本 ticket
  での変更対象なし。

### 3.2 共通フッター

- `src/home/chrome/footer.tsx`（`Footer`）: `Container`（default =
  `sizes.measure` 800px。読み物フッターとして default を選択）+ リンクは
  `TextLink`。`footer-desktop-light/dark.webp` / `footer-mobile-*.webp`。
- `ExternalHandlesFooter`（`src/about/components/AboutPage.tsx`）:
  `Container variant="wide"` + ハンドル・サイトリファレンスとも
  `TextLink variant="chip"`（DS-2 の chip 語彙の想定用途「footer elsewhere
  rows, site-reference nav」そのもの）。スクリーンショットは AboutPage
  全体の既存検証（#823）と本 ticket の full ページ比較で代替
  （本ハーネスは PageHero 経由の 共通フッター `Footer` を掲載）。
- いずれも `spaceSection`（共有 token）の `paddingBlock` で余白トーンも
  共有済み。本 ticket での変更対象なし。

## 4. Proof 2 — 実測記録（scrollWidth / フォーカス / hover）

`node scripts/capture-ds4.mjs` が 6 組み合わせ（3 viewport × 2 scheme）×
before/after の全組み合わせで以下を自動検証し、**全件 PASS（exit 0）**。

### 4.1 横オーバーフロー（scrollWidth ≤ clientWidth）

測定対象: `html`（ドキュメント全体）/ nav bar / 開いたモバイルパネル /
PageHero セクション / footer。計 **28 測定**（desktop の 2 組み合わせは
モバイルパネルが存在しないため 4 領域、mobile の 4 組み合わせは 5 領域 —
2×4 + 4×5 = 28）× before/after とも `scrollWidth == clientWidth`
（例: desktop 1440/1440、mobile-375 375/375、mobile-390 390/390）。
折り返し崩れ（2 行化・はみ出し）もスクリーンショット目視で無し。

### 4.2 キーボードフォーカス

Tab 2 回でフォーカス可能なリンク/コントロール（desktop = 先頭ナビリンク、
mobile = 本文リンク）について:

| 項目 | before | after |
| --- | --- | --- |
| `:focus-visible` 一致 | true（全 6 組み合わせ） | true（全 6 組み合わせ） |
| outline | `solid 2px`（`border.focus`） | `solid 2px`（`border.focus`）— TextLink の focusRing 契約 |

モバイル（375/390）でメニューを開き `Escape` を押下 → フォーカスが
トリガーに返る（Issue #394 の契約）: before / after とも `true` を実測
（`escapeReturnsFocusToTrigger`）。

### 4.3 hover（デスクトップ strip のナビリンク）

| 項目 | before | after |
| --- | --- | --- |
| 休時 | `rgb(84, 85, 94)`（text.muted）+ 下線 1px | 同左（muted の kept） |
| hover 時 | `rgb(16, 16, 18)`（text.default）+ 2px | 同左（ink step + 2px） |
| hover animation | none | none（DS-2: TextLink は animation を持たない。旧 ad-hoc `transition: color 120ms` の削除を含む） |

### 4.4 reduced motion / motion parity（ADR-0029）

本 ticket で新增した動的挙動は `Button` の controlMotion / buttonPop のみで、
いずれも #1534 以降の無条件再生契約に従う（preference read / opt-out の
新設なし）。`a11y:reduced-motion:check` がそれを機械検査で確認（§5）。

## 5. ゲート結果

| ゲート | 結果 |
| --- | --- |
| `pnpm run validate:fast` | OK — 73 declared step(s)（`tools:provenance:check` は submodule checkout 後。global git config の `url.*.insteadOf` がある環境では `GIT_CONFIG_GLOBAL=$(mktemp)` で実行する既知の環境差） |
| `pnpm run ui:contract:check` | 0 violation / 432 suppressed / 0 stale / 0 duplicate group（383 files） |
| `pnpm run css:check` | OK |
| `pnpm run a11y:reduced-motion:check` | clean |
| `tsc --noEmit` | OK |
| `pnpm exec biome check`（本 ticket の変更ファイル） | OK（`scripts/capture-a11y-reduced/motion.test.mjs` / `scripts/check-cf/secrets.mjs` の既存エラーは trunk 起因で本 ticket とは無関係） |
| `pnpm exec vitest run`（全体） | 256 files / 3988 passed + 1 expected fail + 1 skipped |
| `vitest run src/editorial/menu/PublicNav.test.ts` | 10 passed |
| `node --test scripts/capture-a11y-focus/visible.test.mjs` | 23 passed（focus ring の読み出し元を TextLink へ更新 — §6） |
| `pnpm run docs:contamination:check` | clean — 3196 file(s) scanned |

## 6. 既存ツールの追従修正（PublicNav のリファクタに伴う）

- `scripts/capture-a11y-focus/`（Issue #395 の focus gate）は
  `PublicNav.tsx` から複合 `outline: 2px solid …` を読み取っていたが、
  DS-2 化で ring の宣言は `TextLink`（split 形式
  `outlineWidth` / `outlineStyle` / `outlineColor`）に移った。
  - `readShippedFocusRing` が split 形式も読めるように拡張（composite 形式も
    従来どおり支援）。
  - 読み出し元を「PublicNav が `TextLink` を compose していること」の検証 +
    `TextLink.tsx` からの ring 読み出しに変更。nav → TextLink の鎖が
    切れたら capture が fail する。
- `knip.json` に `scripts/capture-ds4.mjs` を entry 追加
  （`capture-ds2.mjs` と同じ位置づけ）。

## 7. 再現手順

```bash
pnpm install
pnpm exec panda cssgen
node scripts/capture-ds4.mjs --label=after
# before の再現: origin/release-0-25-0 の worktree で同じスクリプトを --label=before で実行
GIT_CONFIG_GLOBAL=$(mktemp) pnpm run validate:fast
```
