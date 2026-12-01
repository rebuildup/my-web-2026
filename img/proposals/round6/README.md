# round6 — Activity 年次グラフィックの月次化

heads: A `88544edb` / B `6e1f2631` / C `ca1536ba`（`1266-proposal-*`）

`/activity` の年別インデックスを「総件数の棒」から「12の固定月列
（JAN→DEC）・列高=月次件数比」のストリップに変更した面の証跡。
desktop light、1440px、@2x、2026-12-01 撮影。

| ファイル | 対象 |
|---|---|
| `a-activity-yearindex.webp` | A YEAR INDEX（SP.01b） |
| `b-activity-yearindex.webp` | B TRANSECT PROFILE（SHT.01b） |
| `c-activity-yearindex.webp` | C WING DIRECTORY（各 room card の MonthStrip） |

検証: `/activity` console clean（3案）、activity vitest 28/28、
DOM 実測で月列 26 本・実データ月別件数を確認。
