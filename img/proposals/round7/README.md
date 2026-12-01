# round7 — Commission 実績の実作品化

heads: A `fe596632` / B `a5e4ab34` / C `f6dd21ac`（`1266-proposal-*`）

## 変更

AC §4 は Commission の実績を「実際の制作物と結び付ける」ことを
要求するが、3案とも実績は散文 + `/portfolio` リンクのみだった。
各 route が公開 portfolio index（`/`・`/portfolio` と同じ
`listPortfolioProjects` server function、障害時は index リンクへ
縮退）を読み、cover 付き最大6作品を各案の文法で展示するように
した。`CommissionPage` は狭い `CommissionWork` prop のみ受け、
portfolio obligation を import しない。

| ファイル | 対象 |
|---|---|
| `a-commission-works.webp` | A SP.02 / REFERENCES（poster plate + stagger） |
| `a-commission-full.webp` | A /commission 全頁 |
| `b-commission-works.webp` | B SHT.03 / REFERENCES（ledger rows） |
| `b-commission-full.webp` | B /commission 全頁 |
| `c-commission-works.webp` | C C.04 Gallery（vitrine pieces） |
| `c-commission-full.webp` | C /commission 全頁 |

実データ6作品（ae-a8n / ae-devtools / herdr-plugins / herdr-t3 /
my-web-2026 / ty-plus）の cover が `/media/portfolio/...` から配信
され、各 plate は `/portfolio/<slug>` へリンクする。

検証: SSR HTML に6リンク・6 cover img、console error 0（3案）、
contact vitest 40/40 ×3、tsc/biome clean。desktop light、1440px、
@2x、2026-12-01 撮影。
