# v0.26.7 frozen-candidate captures — a2c48eddf

#1781 監督レビュー最終縮退指示（comment-8207572437）適用後の
凍結候補に対する PC1280 / SP390 実キャプチャ。release→main
公開承認の判断材料。先行候補 `06c97f452` の記録は
`0267-frozen-06c97f452/`（evidence-0267-06c97f452 branch）に残る。

## 対象

- Candidate SHA: `a2c48eddf40aeb3c32ae0b8536bbf615a7300f55`
  （`release-0-26-7` head at freeze。PR #1784「#1781 監督レビュー
  指摘の最終縮退を適用する」の merge commit。`ido-bata-server-bot`
  の非公開化と Home works showcase（`#works` ギャラリー /
  `WorkGallery` 系 / `HeroFlow` 背景）の撤去を含む）
- Freeze run:
  [52669210009](https://github.com/rebuildup/my-web-2026/actions/runs/52669210009)
  （`workflow_dispatch` on `release-0-26-7`、`github.sha` =
  candidate、conclusion **success**、validate 8m11s）
- Phase A: attestation + bytes check ともに **PASS**
  （記録は release-0-26-7 branch の
  `docs/verification/supply-chain/attestation-byte-comparison-2026-12-30-a2c48eddf.md`）
- Candidate build: freeze run の `cf-build-output` artifact と
  byte 同一の tree を local preview（`vite preview` + workerd、
  persisted local D1/R2 に production snapshot sync 済み +
  `scripts/sync-cf/build-output.mjs` で Tool bundle を Build
  Output assets へ同期済み）で配信
- Baseline: `https://rebuildup.dev`（v0.26.6、公開中の現行本番。
  `0267-frozen-06c97f452/baseline-*` と同一条件の取得物を再利用）

## 条件

- viewport: 1280x800 / 390x844、deviceScaleFactor=1、locale=ja-JP
- analytics consent = denied（`localStorage` 初期化）、cookie/banner
  差分なし
- full-page PNG → 可逆 WebP（元 PNG と復号画素一致）
- route 一覧: `/` `/about` `/portfolio`
  `/portfolio/{ube-kosen-map,reel-2025,ugoita}` `/links` `/contact`
  `/privacy` `/tools` `/tools/text-counter`（publication.json の
  公開面と一致）+ 拒否確認 `/portfolio/ido-bata-server-bot`

## ファイル

- `1280/` `390/` — candidate の WebP（`<viewport>-<name>.webp`、
  例 `1280/1280-home.webp`。`rej-ido-bata-server-bot` を含む
  12 面 × 2 幅）
- `baseline-1280/` `baseline-390/` — 同条件の現行本番 WebP
  （`<name>-<viewport>.webp`、06c97f452 記録と同一の取得物）

## 監督再判定に伴う再撮影（comment-8209651238 対応）

初回撮影で不備が指摘された 5 面を、同一 candidate build
（byte 同一の local preview、`:3102`）で再撮影し差し替えた。
対象外の 19 面は初回のまま。

| file | 再撮影内容 |
| --- | --- |
| `1280/1280-tool-text-counter.webp` | iframe 実動作: `abc` 入力 → Total Characters 3 / No Spaces 3 / Words 1 / Byte Size (UTF-8) 3 B / Alphanumeric 3 を 1280 幅で実測（期待値一致） |
| `390/390-tool-text-counter.webp` | 同上を 390 幅で実測（同じ統計値を確認） |
| `1280/1280-proj-ube-kosen-map.webp` | 全 img を scroll-through で load 完了まで待機後に full-page 撮影（bad img 0 件） |
| `1280/1280-proj-reel-2025.webp` | YouTube player を viewport に scroll → play button 実クリック → `readyState=4, currentTime 進行, paused=false` を確認後に撮影 |
| `1280/1280-proj-ugoita.webp` | 同上（再生状態を実測してから撮影） |

再生実測（interaction proof、画像ではない）:

- `reel-2025` / `ugoita` とも 1280・390 両幅で YouTube iframe
  （`youtube-nocookie.com/embed/...`）内 `video` 要素が
  `readyState>=2` かつ `currentTime` 進行・`paused=false` となる
  ことを確認（例: reel-2025@1280 `rs=4 t=2.1`、
  ugoita@390 `rs=4 t=2.1`）。SP の静止画は初回のまま。
- text-counter は両幅で iframe（`/tools/text-counter/app/`）が
  読み込まれ、`abc` 入力に対し上表の統計が描画されることを
  DOM innerText で実測。

## 実測サマリ（機械計測、画像判定ではない）

- candidate 全 route HTTP status / overflowX / pageerror:

| route | 1280 | 390 |
| --- | --- | --- |
| `/` | 200 / scrollH 2314 / ox 0 / err 0 | 200 / 2537 / 0 / 0 |
| `/about` | 200 / 1070 / 0 / 0 | 200 / 1346 / 0 / 0 |
| `/portfolio` | 200 / 800 / 0 / 0 | 200 / 844 / 0 / 0 |
| `/portfolio/ube-kosen-map` | 200 / 2929 / 0 / 0 | 200 / 2215 / 0 / 0 |
| `/portfolio/reel-2025` | 200 / 1713 / 0 / CSP report-only ×2 | 200 / 1256 / 0 / 同左 |
| `/portfolio/ugoita` | 200 / 1713 / 0 / CSP report-only ×2 | 200 / 1236 / 0 / 同左 |
| `/links` | 200 / 972 / 0 / 0 | 200 / 1498 / 0 / 0 |
| `/contact` | 200 / 800 / 0 / 0 | 200 / 844 / 0 / 0 |
| `/privacy` | 200 / 2223 / 0 / 0 | 200 / 2882 / 0 / 0 |
| `/tools` | 200 / 800 / 0 / 0 | 200 / 844 / 0 / 0 |
| `/tools/text-counter` | 200 / 800 / 0 / resource 404 ×1※ | 200 / 844 / 0 / 同左 |
| `/portfolio/ido-bata-server-bot` | **404** / 800 / 0 / resource 404 ×1 | **404** / 844 / 0 / 同左 |

- ※ `/tools/text-counter` の console 404 は capture 時点の local
  preview に Tool bundle が未同期だった計測 artifact
  （`vite preview` は Build Output assets を起動時に確定するため、
  `sync-cf/build-output.mjs` 実行後の preview 再起動で解消）。
  attested Build Output artifact 自体には
  `workers/default/assets/tools/text-counter/app/` が含まれることを
  byte 照合済みの artifact で確認済み。preview 再起動後に実操作を
  再検証: `/tools/text-counter` iframe（`/tools/text-counter/app/`）
  が 390 / 1280 両幅で読み込まれ、本文入力に対し
  Words/Lines/Byte Size/文字種別の統計が描画されることを実測
  （`.tmp/release-capture/tc-check.mjs`）。
- CSP report-only の youtube-nocookie frame-src warning は baseline
  と同一の既存事象（reel-2025 / ugoita の YouTube player）。
  両 project ページで YouTube iframe の `player-dom-found` を
  1280 / 390 両幅で再確認済み。
- Home の scrollH は 06c97f452 の 3031/2954 から 2314/2537 へ減少
  — works showcase 撤去の反映。portfolio index の絞り込み facet は
  公開 3 project のみを列挙（「すべて 3 開発 1 映像 2 デザイン 1」）。
- 非公開直接URLの拒否: `/portfolio/ido-bata-server-bot` は 404 を
  実キャプチャ（`rej-ido-bata-server-bot-*.webp`）。その他の未公開
  page / project / tool / 補助経路（`/commission` `/activity`
  `/projects/dotfiles` `/keyboard` `/now` `/current` `/card`
  `/github-profile` `/design-system` `/stack`、未公開 tool
  `/tools/pomodoro` `/tools/design-md` 等）は 06c97f452 記録と同じ
  publication 契約で fail-closed 404。`/admin` は `/admin/login`
  へ 307、`/share/procon2026/` は契約宣言済み静的ページで 200。
- `/media/<key>` sweep は 06c97f452 記録どおり: 公開対象 media は
  全て 200、未公開 project 由来 key は publication record により
  fail-closed 404。R2 object 自体は bucket に残存（key-set audit
  は object 存在のみ検査）。

## 判定

画像の目視判定（PASS/HOLD）は supervisor が実施する。
本ディレクトリは証跡であり、判定を代替しない。
