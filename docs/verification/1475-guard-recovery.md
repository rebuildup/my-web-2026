# #1475 guard recovery classification

対象: Issue #1475。回収資料は `wip/1474-1475-snapshot` @ `7a45dc8040cf1e1d998d2c75d3c8cd68486e7b2d`（旧基点 `933197f1b8351da82af7cd20b8481ef29331741d` との差分は 2,038 files, +18,550 / -14,047）。適用先の単一編集ベースラインは `1471` @ `4589393abe9c04e0910eca73527feda1a31ff47a`（`release-0-23-0` @ `5c3091eb5f8a7d33e619c64ab32b13106e2d94ab` を merge 済み）。

## 現行 guard の実測

- `guard --version`: `guard 0.1.3`
- rule root: `common-generations/v0.17.1-b1f15aaa2025` + `~/.dotfiles/rules`
- catalog: 21 rules
- `guard check` / `guard check --all` on `1471` @ `4589393abe9c04e0910eca73527feda1a31ff47a`: **no violations**
- `guard doctor`: 8 ok / 0 warn / 0 fail

したがって #1475 の Goal（現行 guard 世代の必須規約へ適合し、通常の `git commit` が pre-commit hook を通過する状態）は、#1471 が既に持つ guard path consolidation と release bootstrap repair によって満たされている。回収 snapshot の大規模 rename を重複実装しない。

## 回収変更の採否分類

| 分類 | 対象 | 判断と根拠 |
| --- | --- | --- |
| 採用・代替済み | `scripts/_cf` → `scripts/cf`、`scripts/_infisical/auth.mjs` → `scripts/infisical/auth/strategy.mjs`、`scripts/_run/dev.mjs` → `scripts/run/dev.mjs`、`scripts/_sync/ops.mjs` → `scripts/sync/operations/ops.mjs`、および `entry_html` binding の case 修正 | #1471 の `2f5649f3a` / merge `0dd4ba500` と、release bootstrap `424aaec0919bb494afb80ab2ab05824103c43785` が同じ責務を既に解消。現行 `guard check --all` は no violations。 |
| 採用・代替済み | `.gitignore` の `.agents/` / `.mace/` 対象化 | #1471 の `dbc723fe49b118f38470783a6783c108fdc3c829` で済み。snapshot 側の `.mace/` index 混入は回収時点の未反映状態であり、現行 baseline へ持ち込まない。 |
| 不要 / 保留 | `scripts/` → `script/` への全体移行、`script/*.mjs` や `tests/e2e/**` の camelCase 化、docs / migrations / quality / release-assets の広範な rename | 現行 catalog 21 rules は `1471` で no violations。要求されない移動は公開 path・package scripts・workflow・生成・同期経路へ波及するだけで、guard 適合の根拠にならない。 |
| 不要 / 保留 | `src/portfolio` の `records/` / `projection/` 再構成、`vendor/` への移動、`tools/README.md` 削除、submodule gitlink 変更 | guard 規約適合と独立した構造・データ・配布境界の変更。snapshot は旧基点かつ submodule snapshot を含むため、そのまま採用しない。必要なら別 Issue / 別 repo の正規経路で扱う。 |
| 不要（退行） | `skills/` と `AGENTS.md` の snapshot 側編集 | `origin/1471..snapshot` 比較では、snapshot が `debug-execution` / `resource-efficiency` 等の新しい vendored skill を持たず、`skills-lock.json` も旧状態へ戻す。最新正式 aude-skills と実効 guard 規約を優先し、snapshot 側の skill 差分は採用しない。 |
| #1474 へ移送 | Home top page rebuild に関係する `src/home/**`、`src/routes/index.tsx`、`panda.config.ts`（snapshot 差分中 89 paths） | #1475 の scope 外。#1474 が #1475 の reviewable HEAD から抽出・適応する。 |
| 未回収・未実装 | なし（guard 適合の観点） | 重い release validation は release candidate 確定後に current SHA で実施する。 |

## 検証証跡

- `guard check`: no violations
- `guard check --all`: no violations
- `git diff --check`: clean
- 分類の母数: `git diff --name-status 933197f1b8351da82af7cd20b8481ef29331741d..7a45dc8040cf1e1d998d2c75d3c8cd68486e7b2d` = 2,038 files

この文書は回収 snapshot の採否を記録するものであり、guard hook・rule catalog・baseline を変更しない。
