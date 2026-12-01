# round6 — Activity 月次グラフィック + Contact channel 再優先順位付け

heads: A `f51c5b26` / B `94a6ab83` / C `82889565`（`1266-proposal-*`）

## Activity 年次グラフィックの月次化

`/activity` の年別インデックスを「総件数の棒」から「12の固定月列
（JAN→DEC）・列高=月次件数比」のストリップに変更した面の証跡。

| ファイル | 対象 |
|---|---|
| `a-activity-yearindex.webp` | A YEAR INDEX（SP.01b） |
| `b-activity-yearindex.webp` | B TRANSECT PROFILE（SHT.01b） |
| `c-activity-yearindex.webp` | C WING DIRECTORY（各 room card の MonthStrip） |

## Contact channel 再優先順位付け

`/contact` の channel カードから定常 VERIFIED/LIVE バッジと
spec 行を撤去し、address URL を拡大。検証状態は例外時のみ表示、
検証日は小活字へ。

| ファイル | 対象 |
|---|---|
| `a-contact-channels.webp` | A CHANNELS（address plate） |
| `b-contact-channels.webp` | B channel panels（signal panel） |
| `c-contact-channels.webp` | C directory plaques |

検証: `/activity` `/contact` console clean（3案）、activity vitest
28/28・contact vitest 40/40、DOM 実測で月列 26 本・実データ月別
件数を確認。desktop light、1440px、@2x、2026-12-01 撮影。
