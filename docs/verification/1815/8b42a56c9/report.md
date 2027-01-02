# v0.26.11 候補 8b42a56c9 — 実測キャンペーン結果（再計測）

対象: `8b42a56c9e313d0ac4ee27782ca121acaf3283e2`（release-0-26-11 先頭、PR #1832 マージ後）。
計測はリモート Windows ホスト `device-lab-win` の worktree
`C:\Users\user\work\my-web-2026\.tmp\worktrees\1815-8b42a56c9` で実施
（Mac ディスク逼迫のため）。ローカル証跡は `.tmp/runs/1815-final/8b42a56c9/`。
前回候補 bd34edb65 の証跡は `../bd34edb65/`（比較ベースライン）。

## 凍結ゲート（Step 1）

- GitHub Actions run **53303931290**（CI、headSha=8b42a56c9）: **success**。
- `git diff --exit-code 1dfb56df7 8b42a56c9 -- scripts quality package.json` → 差分なし
  （1831 head と freeze commit で当該領域は同一）。
- Phase A（`.tmp/worktrees/1829` のチェッカー、ログは `../freeze2-*.log`）:
  - `attestation.mjs --source-sha=8b42a56c9…`: **PASS**（manifest file list 395 件一致、
    source commit / clean tree / project 0.26.11 / lockfile digest /
    aggregate sha256 `6bcb1ce307b9e50dceae3e8c3447650991eb66116251da34c675a0a97e8d1088`、
    31,674,081 bytes）。
  - `output-artifact.mjs`: **PASS** — BYTES match 395 files / 31,674,081 bytes、
    SECRETS clean（156 scanned / 239 skipped）。

## リモート環境メモ（再現時の注意）

- 新規 worktree のため `git submodule update --init --recursive` が必要
  （external/text-counter 等 15 件）。
- submodule は独立した git config を持ち、system `core.autocrlf=true` で
  clone されると LICENSE / bun.lock が CRLF 化し
  `LICENSE_EVIDENCE_CHANGED` / `DEPENDENCY_DRIFT` で build-tools が refuse する。
  対処: `external/text-counter` で `git config core.autocrlf false` 後に
  `del LICENSE bun.lock && git checkout HEAD -- LICENSE bun.lock` で LF bytes に戻した
  （旧 worktree と同じ状態。src/*.tsx の hash は新旧 worktree で一致確認済み）。
- `bun` は mise shim が active 1.5.0 未導入で壊れているため、
  `C:\Users\user\AppData\Local\mise\installs\pnpm\12.30.1\bun.exe` に
  bun 1.4.2（CI pin と同版）を配置して PATH 先頭で解決させた。
- `scripts/build/tools.mjs` は `spawnSync('sh', …)` を使うため
  `C:\Program Files\Git\bin` を PATH 先頭に追加して実行した。
- `vite preview` は `.cloudflare/output/v0/.../assets` を配信するため、
  `pnpm build` 後に `node scripts/sync-cf/build-output.mjs` を実行しないと
  `/tools/text-counter/app/*` が 404 になる（初回 survey で counter 2 件 FAIL →
  sync + preview 再起動後に再計測して `failures: []`）。
- Playwright chromium は harness `home/ms-playwright`（旧 worktree の
  `C:\Users\user\AppData\Local\ms-playwright` から robocopy で複製）。

## 画面調査（survey.mjs、12経路 × 390/1280、解析拒否・ja-JP）

- `failures: []`（24 JSON + PNG、counter の error PNG は sync 前の初回試行の
  残滓で削除済み。最終計測は全件 pass）。
- Home aggregates は期待値と完全一致:
  face=114, hot=4, eye=3, boo=1, gay=1, job=1, omw=1, six=1, three=1。
  portfolio hot=1、その他 0。Text Counter の UTF-8 14 B 行を確認。

## 操作ジャーニー（interactions.mjs、390/820/1280/320/1024/1440）

39 records、**39 OK、FAIL 0**。

- **external-home: 3 幅すべて OK**（前回 FAIL → 今回 PASS）。
  1280 の記録では `samuido の GitHub（@rebuildup）` → `https://github.com/rebuildup`
  を含む外部リンク 10 件すべてが新規タブ遷移として捕捉された
  （`target=_blank` 化を確認）。

## 実操作（actions1815.mjs、390/1280、12 tasks）

**12/12 OK、FAIL 0**。

- **skip-link: 両幅 OK**（前回 FAIL → 今回 PASS）。
  実測: 最初の Tab でフォーカス `本文へスキップ`、Enter で `#about-main` へ遷移
  （1280/390 とも `{"focused":"本文へスキップ","hash":"#about-main"}`）。
- reaction（確認→中止で Cookie 無し、追加=1、取消=0、再読込後 picker 表示）、
  adjacent-video、video-playback、links-page、reactions-outage すべて OK。

## [data-skip-link] 配置の確認（SSR HTML 実測）

- 公開シェル全ページで **ちょうど 1 個**: `/` `#main`、`/about` `#about-main`、
  `/contact` `/links` `/privacy` `/portfolio` `/tools` `#main`、
  `/portfolio/{ugoita,reel-2025,ube-kosen-map}` `#portfolio-detail`。
- `/privacy` `/portfolio` `/tools` は前回欠落 → 今回あり（__root.tsx で
  PublicNav より先に描画）。
- Home `/` は従来どおり自前の in-page skip（`#main`）で PublicNav 無し — 不変。
- `/tools/text-counter` は公開シェル対象外で 0 個（変更なし）。

## ビジュアル比較

- `8b42a56c9/pairs/` に 48 ペア（`{390,1280}-{route}-{prod,candidate}.webp`）。
  prod 側は `../prod-v02610/` の survey full 撮影を再利用（本番 v0.26.10 不変）。
- `8b42a56c9/pairs/sheets/` に比較シート 12 枚（png+webp）+ `index.json`、
  missing 0。`contact-sheets.py` は `../pairs/` から複製して使用。

## クリーンアップ確認（device-lab-win）

- serve wrapper PID 50072 を `taskkill /PID /T /F` でツリー停止。
- `Get-NetTCPConnection -State Listen :3831` → リスナーなし。
- `1815-8b42a56c9` を CommandLine に含むプロセス（node/chrome 等）→ 0 件
  （process-handle 照合、名前 kill なし）。
- worktree `git status --porcelain` → 0 行（superproject / text-counter submodule とも clean）。
- コミット・push・ブランチ作成なし。本番への書き込みなし。
