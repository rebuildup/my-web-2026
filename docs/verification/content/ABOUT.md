# Markdown 書式の検証成果物（Issue #435）

`markdown-format-regression.webp` は Issue #435 が求めるスクリーンショットである。
source と実際の描画結果の左右比較と、判定表を 1 枚にまとめたもの。

Issue は `.png` のパスで指定しているが、**リポジトリに残すのは WebP**
（幅 1440、quality 80、264,692 bytes ≒ 258 KB）である。Playwright が書けるのは PNG だけなので、
`node scripts/markdown/format-report.mjs` が出力した HTML を Chromium で撮影し、
同じ `sharp`（devDependency）で WebP に再エンコードしている。内容は同一で、
`scripts/reports/platform/security-header.mjs` の扱いと同じ方針である。

## 画像の内容

1. **technical-article.md** — 対応構文と未対応構文が混在する記事 fixture。
   「数値・否定・権限の記述が 1 文字も書き換えられない」ことを、全行が
   Markdown marker を外した形で可視テキストに残る形で確認する。脚注 `[^1]`、
   pipe table、`$E = mc^2$`、`~~…~~`、`- [ ]` が文字として残っていることも
   同じ画面に写る。
2. **hostile.md** — `<script>` / `<img onerror>` / `<svg onload>` /
   `<iframe>` / `javascript:` / `data:` / `vbscript:` / `file:` の payload。
   raw HTML は markup として 1 つも現れず、inert なテキストとして画面に出る。
   危険 scheme の link は anchor にならず、理由と拒否 URL を持つ可視の
   `portfolio-md-link-blocked` marker として出る（Issue #451）。
3. **判定表** — fixture ごとに 5 項目（inert markup / href scheme /
   行の欠落なし / locale 属性なし / 文字の置換なし）の PASS/FAIL と計測値。

レンダリングは Vite SSR を通した**本番と同じ** `PortfolioMarkdown`、
スタイルは `panda cssgen` が出力する**本番と同じ** token である。secret は
一切含まれない（入力は repository 内の fixture だけ）。

## 再生成

```bash
node scripts/markdown/format-report.mjs        # → .tmp/markdown-format-report/report.html
pnpm run storybook                              # 実画面は portfolio/Markdown の 2 story

# 検証画像を本のパスへ取り直す
node scripts/markdown/format-report.mjs --capture
```

`--capture` は Chromium で全ページ撮影し、メモリ上で sharp に渡して WebP に
変換する（中間 PNG は書かない）。FAIL が混ざった判定表でも撮影は行う — この
成果物は測定の記録であり、将来の regression は diff に出るべきものだから。
render が inert でなかった場合だけ、script は非 0 で終了する。
生成される HTML は日本語なので `<html lang="ja">` であり、report 自身が locale を
推論しないことの証拠でもある。

## 検証そのものの入口

- `pnpm exec vitest run src/portfolio/markdown/safety.test.tsx`
- `node --test scripts/markdown/format-report.test.mjs`

契約の本文は [`docs/portfolio/markdown-format.md`](../../portfolio/markdown-format.md)。

## 公開前リンク・画像検証（Issue #434）

[`link-check.md`](./link-check.md) が `content:links:check` の契約と未対応範囲を、
[`link-check-report.webp`](./link-check-report.webp) が error / warning の境界を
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

# 検証画像を本のパスへ取り直す
pnpm run verify:stale-text-review-screenshot
```

契約の本文は [`docs/domain/content-review.md`](../../domain/content-review.md)、
運用手順は [`docs/runbook/ci/stale-content-review.md`](../../runbook/ci/stale-content-review.md)、
検証記録の詳細は [`stale-copy-review.md`](./stale-copy-review.md)。
