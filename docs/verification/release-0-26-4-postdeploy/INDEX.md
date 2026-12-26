# v0.26.4 post-deploy production captures (Issue #1731 / #1551)

このブランチは **マージしません**。v0.26.4 tag target が本番配備された後の
実 PNG を固定し、凍結候補の実画像
（[`evidence-0-26-4-candidate`](https://github.com/rebuildup/my-web-2026/tree/d49ca4f9d/docs/verification/release-0-26-4)
@ `d49ca4f9d`、`cand-*` / 旧本番 baseline `prod-*`）と監督が照合するための
ものです。

## 対象

- **配備版**: `v0.26.4` tag target = merge commit
  `975cc3f3b6cecaebb7fa5aab0f0af295bf4f818c`（PR #1654 verified merge）。
- **本番確認**: `GET https://rebuildup.dev/api/v1/health` →
  `"version":"0.26.4"`（2026-12-26 撮影時点）。
- **Phase B**: main push run
  [51935685121](https://github.com/rebuildup/my-web-2026/actions/runs/51935685121)
  で `artifact:attestation:check --release-tag=v0.26.4` /
  `artifact:bytes:check` とも PASS。Build Output は Phase A（freeze
  candidate `fb97ff05a`）と **byte 同一**（659 files /
  43,995,611 bytes / aggregate `sha256:f3717f5c…`）。
- **GitHub Release**: [v0.26.4](https://github.com/rebuildup/my-web-2026/releases/tag/v0.26.4)
  （assets: `sbom.cdx.json` 902 components、Phase B `artifact-attestation.json`）。

## 撮影条件（candidate set と同一を意図）

- Playwright `chromium`（@playwright/test 1.63.0）、`deviceScaleFactor: 1`、
  full-page PNG。
- viewport: PC 1280×900 / SP 390×900 の 2 幅（#1731 指定）。
- 画像は全件 `loading=eager` 化 + scroll 走査 + `decode()` 検証。
- CSS / Web Animations は撮影直前に `currentTime = 5000` で pause する
  決定的 freeze を 8 pass（250ms 間隔）実施。`/tools/<slug>/app/` の
  iframe 内 animated layer も同じ手順で固定。
- 対象 surface は candidate set と同一の 15 route（下表）。

### consent 状態について（重要・差分解釈の前提）

#1731 の規定は「両側で『同意する』を押下（同意済み状態で統一）」。
本セットは `localStorage` に `granted` を事前設定した**同意済み状態**で
撮影しています（押下と同じ最終状態）。

候補セット（`evidence-0-26-4-candidate`）の実画像が実際に描画していた
状態とは一致しない可能性があります。実測の手がかり:

- `/privacy` pc1280: 本番の granted 描画 = 2223px、unset（banner 表示）
  = 2250px、candidate 画像 = 2247px。
- `/tools/prototype` pc1280: candidate = 948px、本番 granted = 948px で
  **高さが完全一致**、かつ下端 120px 帯の画素差は 0.589%（ほぼ同一）。
- テキスト主体の面（about / privacy / contact 等）では ±20〜65px の
  高さ差があり、font load タイミング由来の行折返し差と整合します。

つまり candidate 画像は面によって consent banner の有無が異なって
見える可能性があり、全面での banner 有無の差は**撮影状態の差**であって
配備物の差ではありません。最終判断は監督の実目視に委ねます。

### live data 由来の差分について

`/activity`・`/now`・`/stack`・`/portfolio` 等は実データ（GitHub
activity / stats snapshot / presence）を描画するため、候補撮影時点
（2026-12-26 00:03 JST）からの時間経過で内容が変わります。これは
配備の正しさとは独立したドリフトです。

## ファイル

`v0264-<route>-<viewport>.png`（配備後本番）32 枚。candidate 側は
`cand-<route>-<viewport>.png`（同 route tag・同 viewport）。

| route tag | path |
| --- | --- |
| home | `/` |
| about | `/about` |
| activity | `/activity` |
| commission | `/commission` |
| contact | `/contact` |
| keyboard | `/keyboard` |
| links | `/links` |
| now | `/now` |
| portfolio | `/portfolio` |
| portfolio-slug | `/portfolio/my-web-2026` |
| privacy | `/privacy` |
| projects-dotfiles | `/projects/dotfiles` |
| stack | `/stack` |
| tools | `/tools` |
| tools-slug | `/tools/prototype` |

Home の作品〜スキル帯（scroll 後 viewport）は
`v0264-home-pc1280-vp1400.png` / `v0264-home-pc1280-vp2400.png`。

## 機械計測（参考・最終判断は監督の実目視）

`v0264-*`（配備後本番・consent granted）と `cand-*`（候補・実際の描画
状態）の比較。`diff>10` / `diff>40` は `max(|ΔR|,|ΔG|,|ΔB|)` 超過画素の
割合。高さが一致する pair のみ画素差を計測。

| pair | diff>10 | diff>40 |
| --- | ---: | ---: |
| about pc/sp | 4.214% / 19.047% | 2.953% / 13.163% |
| activity pc/sp | 2.309% / SIZE 差 | 1.845% / — |
| commission pc/sp | 4.930% / 12.788% | 3.562% / 9.260% |
| contact pc/sp | SIZE 差 / SIZE 差 | — |
| home pc/sp | 11.424% / 5.668% | 8.633% / 3.616% |
| keyboard pc/sp | 5.622% / SIZE 差 | 4.034% / — |
| links pc/sp | 4.276% / 7.517% | 1.237% / 3.200% |
| now pc/sp | 6.642% / 13.537% | 4.115% / 9.422% |
| portfolio pc/sp | SIZE 差 / 13.265% | — / 7.742% |
| portfolio-slug pc/sp | 2.858% / SIZE 差 | 1.892% / — |
| privacy pc/sp | SIZE 差 / SIZE 差 | — |
| projects-dotfiles pc/sp | SIZE 差 / SIZE 差 | — |
| stack pc/sp | 12.353% / SIZE 差 | 7.226% / — |
| tools pc/sp | SIZE 差 / SIZE 差 | — |
| tools-slug pc/sp | 0.646% / 2.216% | 0.490% / 1.701% |

高さが一致した 17 pair（about / activity-pc / commission / home /
keyboard-pc / links / now / portfolio-sp / portfolio-slug-pc / stack-pc
/ tools-slug）でも画素差が残ります。内訳は live data の
ドリフト（activity / now / stack / portfolio 系）と、pet companion・
animation freeze・font load タイミング等の描画 nondeterminism です。

SIZE 差の内訳（candidate → 本番 granted、px）:

| pair | cand h | 本番 h | Δ |
| --- | ---: | ---: | ---: |
| activity sp390 | 23853 | 23823 | -30 |
| contact pc1280 | 1555 | 1534 | -21 |
| contact sp390 | 1883 | 1840 | -43 |
| keyboard sp390 | 3694 | 3628 | -66 |
| portfolio pc1280 | 2070 | 2047 | -23 |
| portfolio-slug sp390 | 2373 | 2355 | -18 |
| privacy pc1280 | 2247 | 2223 | -24 |
| privacy sp390 | 2868 | 2822 | -46 |
| projects-dotfiles pc1280 | 3026 | 3027 | +1 |
| projects-dotfiles sp390 | 4282 | 4262 | -20 |
| stack sp390 | 6552 | 6518 | -34 |
| tools pc1280 | 4342 | 4307 | -35 |
| tools sp390 | 7735 | 7713 | -22 |

高さ差のある 13 pair は全て本番が 18〜66px 短い（`projects-dotfiles`
pc1280 のみ +1px）。consent banner の `padding-bottom` 差
（unset 75px vs granted 48px = 27px）と font load タイミングを含む
描画差で説明できる範囲であり、要素の欠落を示す系統的な差では
ありません。`tools-slug`（高さ一致・画素差 0.5〜2.2%）が deployed
bytes ≒ candidate bytes の傍証です。

## prod-smoke（参考）

- run [51937527773](https://github.com/rebuildup/my-web-2026/actions/runs/51937527773):
  **39 passed / 2 failed / 1 skipped（51.5s）**。
- 失敗 2 件は v0.26.3 配備後と同一の既知事項で、本リリースの配備欠陥
  ではない:
  1. `/portfolio` representative route contract（Issue #500 旧契約、
     #1650 で追跡）。
  2. `snapshot-health` の `github-stats` degraded
     （`fetchStatus=failed / completeness=partial`、上流 GitHub API
     障害。LKG snapshot 配信継続中）。
- render-contract 世代同期: `profile:readme:sync` 実行済み
  （rebuildup/rebuildup@main `5bcde9d13ea5`、20 images を
  `v=v1-476db859b933d104` に pin）。camo / README 系の失敗なし。
