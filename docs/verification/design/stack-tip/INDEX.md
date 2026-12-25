# stack tip 実画面（非 landing・証跡専用ブランチ）

このブランチは **マージしません**。`#1551` の「画像は PR artifact・非 landing 固定 SHA 等に
一時提出し、repo 本体へ証跡を再蓄積しない」に従い、確定 tree の実画面だけを固定 SHA で
参照できるようにするための入れ物です。

撮影対象（最新）: スタック tip `482b`（HEAD `bc05884b4`、`release-0-26-4` = `e6da05507`
再同期済み）に 4 つの rebuild PR head を merge した複合 preview tree
（merge `9a49c7d42` = #1603 → 1561 `f956724ae`・#1607 → 1567 `dd3a8d195`・
#1601 → 1571 `1c943e87f`・#1586 → 1566 `8172703f2`。撮影後の merge
`875324e57` / `17514d28e` は `materialSymbolPaths.ts` の format 修正のみで
画素不変）を `pnpm run build` → `vite preview`（build 後に preview を起動し直した
状態、`db:migrate:apply:local` 済みの `.tmp/d1state` persist）で配信し、Playwright
`chromium` / `deviceScaleFactor: 1` / full-page PNG で撮影。差し替わったのは rebuild
対象の 4 ページ 12 枚（`/keyboard`・`/activity`・`/projects/dotfiles`・
`/portfolio/my-web-2026`）のみ。390px での固定「解析の設定」pill は
`position: fixed` をやめ文書末尾のインライン dock に変更（Issue #1301）し、
DOM 実測で本文・操作との交差 0 を確認（`.tmp/probe-pill-overlap.mjs`、
`checkVisibility` で content-visibility:hidden の折畳み内訳算を除外）。

撮影対象（前回）: 同じ複合方式で merge `573338843`（#1603 → 1561・#1607 → 1567・
#1601 → 1571・#1586 → 1566 の 2026-12-25 監査前 head）を撮影した 12 枚。
`layout:check` **ALL GATES PASS**（15 ページ × 4 viewport）、`validate:fast` **75/75 OK**。

撮影対象（前回）: スタック tip `482b` の HEAD `16bf0a681`（`release-0-26-4` = `f2e6e9bf9` へ
再同期した後の tree）を `pnpm run build` → `vite preview`（build 後に preview を起動し直した
状態）で配信し、Playwright `chromium` / `deviceScaleFactor: 1` / full-page PNG で撮影。
解析同意バーは「拒否する」で閉じた状態。同じ tree で `validate:fast` **75/75 OK**、
`validate:integration` **88/88 OK**、`layout:check` **ALL GATES PASS**、
`bundle:budget:check` **PASS**（45 枚の高さは下表のとおりで、撮影時の
`document.body.scrollHeight` とは数 px ずれることがあるため **PNG の画素数を正** としている）。

`c58d54617` → `16bf0a681` の差は座標ゲートの再構成（`scripts/layout/key-lines.mjs` と
CI spec `tests/browser/layout/key-lines.spec.ts`）、2 つの実測スクリプトへの loopback ガード、
そして base の再同期（#1711 / #1712 / #1713 / #1715 / #1716）です。いずれも描画に触れないため
**45 枚の高さは全て不変**で、差し替わった 12 枚は日付依存（`/home` 3・`/activity` 3）と
SP のサブピクセル差（`/portfolio`・`/portfolio/my-web-2026`・`/stack`）および
`/tools/prototype`（3、artifact 再 build）です。

撮影対象（前回）: スタック tip `482b` の HEAD `c58d54617`。
撮影対象（前回）: スタック tip `482b` の HEAD `31e59b301`。
撮影対象（前回）: スタック tip `482b` の HEAD `94b9e5aa8`。

注意: preview には D1 / R2 の binding が無いため、反応 widget は開発用の
「Reactions disabled in this environment.」表示になります（本番では実データで描画されます）。

**#1601 反応 widget の有効状態比較（2026-12-25 追加）**: `MY_WEB_2026_DATA_SOURCE=
production-readonly` の dev server（remoteBindings 経由で本番 D1 を読むだけ、
書込み拒否）で `/` と `/projects/dotfiles` を撮影・実測。widget card は両ページで
**同一ジオメトリ**（PC1280: 800×138・padding 24px・radius 16px、SP390: 358 幅・
同 padding/radius）で、追加ボタンは 176×32・chip 数のみが target ごとの実データ差
（Home 8 / dotfiles 1）。picker 起動も両ページで同じ 420px で開く。
証跡: `reactions-card-{home,dotfiles}-{pc1280,sp390}.png`（widget 領域）、
`reactions-op-{home,dotfiles}-sp390.png`（picker 展開状態）。


**重要（2026-12-25 の撮り直し）**: 以前の版は `vite preview` のプロセスが古い SSR バンドルを保持したまま新しい CSS を配っていたため、Home の `--slide` カスタムプロパティが未定義の状態で撮れていました（実測: 生産は `--slide: min(68%, 1000px)`、その時の preview は空文字）。この版は **build 後に preview を再起動してから**撮り直したもので、同じ測定点で本番と同じ値になることを確認済みです。

**画素の安定性（2026-12-25 再撮影の実測）**: 45 枚のうち 36 枚は前回の撮影とバイト単位で
同一でした。差し替わった 9 枚は `/home`（3 枚）・`/activity`（3 枚）・`/about` SP・
`/portfolio` SP・`/tools/prototype` PC1440 で、いずれも高さは変わらず、日付依存の
表示（相対日付・最終更新）とサブピクセルの差だけです。確定 tree = 同じ画素、と
読み替えてよいのはこの範囲です。

| ファイル | ページ | viewport | 高さ |
| --- | --- | --- | --- |
| `about-pc1280.png` | /about | 1280×900 | 5621px |
| `about-pc1440.png` | /about | 1440×900 | 5621px |
| `about-sp390.png` | /about | 390×900 | 7742px |
| `activity-pc1280.png` | /activity | 1280×900 | 3743px |
| `activity-pc1440.png` | /activity | 1440×900 | 3743px |
| `activity-sp390.png` | /activity | 390×900 | 5200px |
| `commission-pc1280.png` | /commission | 1280×900 | 2601px |
| `commission-pc1440.png` | /commission | 1440×900 | 2601px |
| `commission-sp390.png` | /commission | 390×900 | 3829px |
| `contact-pc1280.png` | /contact | 1280×900 | 912px |
| `contact-pc1440.png` | /contact | 1440×900 | 912px |
| `contact-sp390.png` | /contact | 390×900 | 1493px |
| `home-pc1280.png` | /home | 1280×900 | 2696px |
| `home-pc1440.png` | /home | 1440×900 | 2757px |
| `home-sp390.png` | /home | 390×900 | 2573px |
| `keyboard-pc1280.png` | /keyboard | 1280×900 | 2453px |
| `keyboard-pc1440.png` | /keyboard | 1440×900 | 2453px |
| `keyboard-sp390.png` | /keyboard | 390×900 | 3718px |
| `links-pc1280.png` | /links | 1280×900 | 1900px |
| `links-pc1440.png` | /links | 1440×900 | 1900px |
| `links-sp390.png` | /links | 390×900 | 2075px |
| `now-pc1280.png` | /now | 1280×900 | 2202px |
| `now-pc1440.png` | /now | 1440×900 | 2202px |
| `now-sp390.png` | /now | 390×900 | 2656px |
| `portfolio-pc1280.png` | /portfolio | 1280×900 | 1394px |
| `portfolio-pc1440.png` | /portfolio | 1440×900 | 1394px |
| `portfolio-slug-pc1280.png` | /portfolio-slug | 1280×900 | 1901px |
| `portfolio-slug-pc1440.png` | /portfolio-slug | 1440×900 | 1901px |
| `portfolio-slug-sp390.png` | /portfolio-slug | 390×900 | 1975px |
| `portfolio-sp390.png` | /portfolio | 390×900 | 2226px |
| `privacy-pc1280.png` | /privacy | 1280×900 | 2271px |
| `privacy-pc1440.png` | /privacy | 1440×900 | 2271px |
| `privacy-sp390.png` | /privacy | 390×900 | 2918px |
| `projects-dotfiles-pc1280.png` | /projects-dotfiles | 1280×900 | 2216px |
| `projects-dotfiles-pc1440.png` | /projects-dotfiles | 1440×900 | 2216px |
| `projects-dotfiles-sp390.png` | /projects-dotfiles | 390×900 | 2800px |
| `stack-pc1280.png` | /stack | 1280×900 | 4230px |
| `stack-pc1440.png` | /stack | 1440×900 | 4230px |
| `stack-sp390.png` | /stack | 390×900 | 6542px |
| `tools-pc1280.png` | /tools | 1280×900 | 2170px |
| `tools-pc1440.png` | /tools | 1440×900 | 2170px |
| `tools-slug-pc1280.png` | /tools-slug | 1280×900 | 948px |
| `tools-slug-pc1440.png` | /tools-slug | 1440×900 | 948px |
| `tools-slug-sp390.png` | /tools-slug | 390×900 | 892px |
| `tools-sp390.png` | /tools | 390×900 | 2644px |
