# Markdown 書式の検証成果物（Issue #435）

`markdown-format-regression.webp` は Issue #435 が求めた committed スクリーンショットで、
source と実際の描画結果の左右比較、および判定表を 1 枚にまとめたものだった。

**画像は Issue #1622 で、それを描画した生成 script は Issue #1619 で撤去した。**
`scripts/markdown/format-report.mjs` は `package.json` のコマンドを持たず、この記録の外に
参照もなく、残す唯一の成果物が存在しない画像だったためである（fixture と判定項目は
そのまま残っている）。判定は次の 2 つが行う。

- `pnpm exec vitest run src/portfolio/markdown/safety.test.tsx` — fixture レベルの契約
- `pnpm run storybook` → `portfolio/Markdown` の 2 story（SupportedSyntax / HostileInput） — 実画面

判定表が測っていた 5 項目（inert markup / href scheme / 行の欠落なし / locale 属性なし /
文字の置換なし）は上の suite が assert する。fixture 3 ファイル
（`technical-article.md` / `hostile.md` / `index.ts`）は CI fixture と Storybook が
同じものを読む。契約の本文は [`docs/portfolio/markdown-format.md`](../../portfolio/markdown-format.md)。

## 公開前リンク・画像検証（Issue #434）

[`link-check.md`](./link-check.md) が `content:links:check` の契約と未対応範囲を、
`link-check-report.webp` が error / warning の境界を
fixture と実 repository の走査結果で示す。内部リンクの 404 は release fail、
外部 timeout は warning であり、外部リンクは CI では dereference しない。

## 公開 copy の review date (Issue #437)

| Artefact | Issue | What it proves |
| --- | --- | --- |
| `stale-text-review.webp` | #437 | the owner review-date gate for the time-sensitive public copy: the summary counts, the review queue, the per-expression classification, the records that no longer match a sentence, and what the gate does **not** do (see [`stale-copy-review.md`](stale-copy-review.md)) |

`stale-text-review.webp` は「**今**」を指す公開 copy の owner review date
gate の **committed スクリーンショット**である。desktop 1440 と mobile 390 の
2 viewport を 1 枚に合成し、gate の HTML レポートを Chromium で撮影した。
 Issue は `.png` のパスを指定しているが、**リポジトリに残すのは WebP** である
（`node scripts/reports/content/stale-content.mjs` が出力した HTML を
 Chromium で撮影し、同じ `sharp`（devDependency）で WebP に再エンコードする。
 中間 PNG は書かない）。

**画像はテストの代用ではない。** 4 状態（`current` / `stale` / `unrecorded` /
`not-scanned`）と不変条件（`src/**` に書かない・判定語を使わない・fail-closed）
は `scripts/check-stale/content-review.test.mjs`（29 ケース）が保証する。

### 再生成

```bash
# gate 自体
pnpm run copy:stale:check

```

契約の本文は [`docs/domain/content-review.md`](../../domain/content-review.md)、
運用手順は [`docs/runbook/ci/stale-content-review.md`](../../runbook/ci/stale-content-review.md)、
検証記録の詳細は [`stale-copy-review.md`](./stale-copy-review.md)。
