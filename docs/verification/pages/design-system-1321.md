# 公開 `/design-system` を「実装が使っている語彙」だけに縮める — 実測記録（第 1 段 + 第 2 段）

Issue #1321（親 #1551、v0.26.3 本番再監査）。owner 指摘は

> 現在のデザインシステムは意味を成していない。巨大なコンポーネント見本集と実ページが乖離している。
> 公開 URL は維持したまま、実際の Home / 各ページで使用し成立している設計語彙だけをコンパクトに示す。
> 利用者に不要な内部規約・デバッグ・variant 羅列は公開面に置かない。機械的な 49 セクション、
> 過去の使用していない primitive、冗長な説明を削除。ページの存在意義は実例で伝える。

この記録は **第 1 段**（公開面の構成削除 + 共通化）と **第 2 段**（計測用フィクスチャを非公開面
`/design-system/fixtures` へ移す）の実測である。

## 1. 変更前（本番 v0.26.3 と同じ tree、production ビルド実測）

| 幅 | ページ高 | 名前付き `<section>` | `<section>` 総数 | セクション index |
| --- | --- | --- | --- | --- |
| 1280 | 22,583 | 32 | 50 | 11 アンカー |
| 1440 | 22,652 | 32 | 50 | 11 アンカー |
| 390 | 30,828 | 32 | 50 | 11 アンカー |

内訳（1280、主要ブロック）: color 3,632 / typography 2,110 / spacing 490 / surface 688 /
tone matrix 2,830 / interactive states 1,165 / status 793 / image 3,145 / CJK 3,162 /
table & code 2,171 / composition（ADR-0023 の原語デモ）。

## 2. 削除したもの

| ブロック | 何だったか | なぜ消したか |
| --- | --- | --- |
| Status / category matrix | 状態 + 4 分類の記号を並べた一覧 | 語彙ではなく台帳。分類色は 01 色がすでに実例で示す |
| Interactive states matrix | 4 系統 × 4 状態の静的グリッド | 「variant 羅列」。実部品を 1 つずつ置く 05 部品と状態に置換 |
| Color ramp（5 段 × 4 系統） | raw palette の階調 | 内部実装の数値。公開面の語彙ではない（semantic layer のみ残す） |
| Token 台帳 | 全 semantic token の hex 表 | 同上。contrast の検証値であって、訪問者が使う語彙ではない |
| Section index（11 アンカー） | 24k px のページを走査するための索引 | ページが短くなれば不要。索引自体が「大きすぎる」ことの症状だった |
| Composition primitives | 12 トラック / Breakout / Overlap の宣言的デモ | ADR-0023 の原語デモ。実ページの consumer が無く、`composition.stories.tsx`（Storybook / 内部）が同じ原語を持つ |

削除したファイル: `sections/color/Accents.tsx`、`sections/widgets/InteractiveStates.tsx`、
`sections/layout/Composition.tsx`。`quality/ui/contract.json` の該当 allowlist 7 件も撤去
（`--emit-allowlist` で署名を再生成し、stale 0 にした）。

## 3. 残した構成（公開面）

1. 入口: `Design System · 実装から` + h1 + 1 行（実装が正本であること）+ **実例ページへのリンク**
   （ホーム / 自己紹介 / 制作物 / ツール / 連絡）
2. 01 色 — 地の墨役割・分類 4 系統・状態・操作
3. 02 文字 — 出荷している scale と 3 family
4. 03 幅と余白 — 800 / 1024 の 2 段と spacing step
5. 04 面 — canvas / surface / accent.surface の 3 段
6. 面の地 — 8 tone（tone × variant 対比ゲートの実測対象）
7. 05 部品と状態 — 実 Button / TextLink / Panel / Badge を 1 つずつ + 出荷中の reaction dialog

計測用フィクスチャ（tone matrix / image CLS / table & code / CJK 禁則）は第 2 段で
`/design-system/fixtures` へ移した（§5）。公開面には残っていない。

`h1` は `<main>` の**外**に出ていた（page 唯一の見出しが、それが名指す領域の外にある）。
Issue #1321 で `<main id="design-system-main">` の内側へ移し、`SkipLink` も付けた。

## 4. 変更後（第 1 段 + 第 2 段、同じ tree・同じ計測）

| 幅 | ページ高 | 名前付き `<section>` | `<section>` 総数 |
| --- | --- | --- | --- |
| 1280 | 22,583 → **6,209**（−72.5%） | 32 → **10** | 50 → **14** |
| 1440 | 22,652 → **6,209** | 32 → 10 | 50 → 14 |
| 390 | 30,828 → **9,999**（−67.6%） | 32 → 10 | 50 → 14 |

横 overflow は 0（1280 / 1440 / 390）。

## 5. 第 2 段 — 計測用フィクスチャを非公開の計測面へ

`/design-system/fixtures`（`src/routes/design-system_.fixtures.tsx`）を追加し、tone matrix /
image CLS / table & code / CJK の 4 ブロックを公開ページから移した。実測:

| 面 | 1280 | 1440 | 390 | robots | 名前付き section | section 総数 |
| --- | --- | --- | --- | --- | --- | --- |
| `/design-system`（語彙） | 6,209 | 6,209 | 9,999 | なし（indexable） | 10 | 14 |
| `/design-system/fixtures`（計測） | 12,290 | 12,290 | 14,893 | `noindex, nofollow` | 21 | 29 |

横 overflow は両面とも 0（1280 / 1440 / 390）。fixtures 側の section 数が多いのは、CJK fixture が
mode × locale ごとに自前の `SectionHeading`（12 本）を持つため。`<main>` は
`design-system-main` / `design-system-fixtures` の 1 本ずつ、`h1` もそれぞれの `<main>` 内にある。

新ルートは「公開面ではない」ことを次の 6 点で宣言している（どれか 1 つでも欠けると既存 gate が赤になる）:

1. `head()` の `robots: noindex, nofollow`（canonical / og:* は出さない）
2. `scripts/lib/runtime/boundary.mjs#ROUTE_INTENT` — `zone: 'private', crawl: 'allow', index: 'no'`
   （noindex は meta が持つ。Disallow と併用すると `noindex-blocked` 違反になる）
3. `SITEMAP_ENTRIES` に無い（`index:boundary:check` が「sitemap 6 件」のまま）
4. `scripts/publication/surface.mjs` — `classification: 'internal', sitemap: false`
   （公開面 snapshot は 106 URL のまま変わらない）
5. `src/editorial/share/contract.json` — `public: false, status: not-implemented`（unfurl 対象外）
6. `tests/browser/a11y/axe-manifest.ts#SKIPPED_ROUTES` — `internal-measurement-surface`
   （axe は訪問者が読む面を測る。この面の契約は tone / CLS の 2 spec が持つ）

あわせて `quality/release/route-coverage.json`（e2e=2 spec / seo=除外理由 / a11y=除外理由 ほか）と
`scripts/_seo/status-contract.mjs`（`internal-design-system-fixtures` 行 + workerd の実測ケース）を追加。

ハーネスの指し先も更新: `scripts/lib/runtime/image-cls.mjs#IMAGE_CLS_ROUTE`、
`scripts/cjk-line/break-measure.mjs#ROUTE`、`tests/browser/a11y/system-tones.spec.ts#ROUTE`、
`tests/browser/image-cls.spec.ts`（入口の `h1` id）。

CJK ハーネスは「計測面に fixture が実際に載っていること」を単体テストで守っている
（`auditFixtureSources`）。指し先を移しただけでは足りないので、同じ変更で次も直した:

- `auditFixtureSources` の読み先を `src/routes/design-system_.fixtures.tsx` に、要求する描画を
  `<CjkLineBreak />` に変更（fixture が計測面から外れたら `pnpm test` が落ちる。実ブラウザを
  起動する前に検出する、という性質はそのまま）。
- `scripts/check-index/boundary.test.mjs` の fixture route tree に `/design-system/fixtures`
  （`noindex` meta 付き）を追加。`ROUTE_INTENT` が実ルート木より多いと `stale-intent` で赤になるため、
  fixture 側の route 表も実 tree に追随させた。

## 6. 共通化（#1619 と並行）

`/tools`（#1560）`/contact`（#1558）`/design-system`（この単位）が同じ
`css(bodySansMd, { margin: '0', textWrap: 'pretty' })` を書いており、UI contract **C-7** が
duplicate group として検出した。`bodySansMdPretty`（`src/editorial/primitives/type/shared-styles.ts`）
を追加して 3 箇所を置換 → C-7 duplicate 0。

## 7. 検証

- `node scripts/check-ui/contract.mjs` — 0 violation / 386 suppressed / **0 stale / 0 duplicate**
- `pnpm run knip:check` — 0 new（削除した 3 ファイルの export を残さない）
- `npx tsc --noEmit` — clean
- Playwright（`/design-system` に依存する 5 spec）: **56 pass / 1 skipped**
  — `a11y/system-tones.spec.ts`（tone × variant の実画面対比）、`image-cls.spec.ts`（枠予約）、
  `a11y/keyboard-navigation.spec.ts`（dialog の focus trap）、`a11y/public-routes.spec.ts`（axe）、
  `nav.spec.ts`（shell / aria-current）
- `pnpm run validate:fast` — 75/75（`scripts/check-index/boundary.test.mjs` を含む script test 全件）
- `node --test scripts/check-index/boundary.test.mjs` — 35 pass（fixture route tree に新ルートを追加）
- `node --test scripts/cjk-line/break-measure.test.mjs` — 28 pass（計測面の指し先）

## 8. 残っている作業

- 公開 `/design-system` の語彙は 5 節 + 実例リンク。語彙の追加は「実ページで使われてから」を原則にする
  （先に見本を増やさない）。
- 計測面の扱いは、#1105 / #1107 の契約整理で「実装が持つ契約」に統合していく。Storybook が
  preview `iframe.html` を出せない既知の欠陥が直れば、4 ブロックを Storybook へ移して
  `/design-system/fixtures` 自体を削除できる（そのときは本 doc の §5 の 6 点も同時に撤去する）。
