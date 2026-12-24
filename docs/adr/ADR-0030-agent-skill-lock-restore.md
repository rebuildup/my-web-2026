# ADR-0030: 外部 Agent Skill の gitignore 導入 + lock 復元 (tracked skills/ 撤去)

- Status: Accepted (2026-12-24)
- Supersedes: ADR-0021 の materialization 部分vendoring (tracked `skills/` +
  手動 fork モデル)。ADR-0021 の「`constitution/` / `organization/` を
  copy しない」「GitHub Projects SoT」「全 merge の明示承認」の各決定は
  ADR-0030 でも継続有効。
- Issue: my-web-2026#1624 (parent #1619)

## 1. 背景

ADR-0021 は外部 Skill を tracked `skills/` へ手動 vendor し、
`skills-lock.json` (tag/commit ref + vendored directory の computedHash)
を来歴・drift 証拠として運用する契約だった。その結果:

- tracked `skills/` が 162 ファイル (64 skill) に増え、外部 Skill が
  repository の配布物と言語比率に混在した。
- 10 skill が local fork となり、fork table (AGENTS.md §10) が 11KB 規模の
  差分管理義務を生やした。fork の多くは「未 vendor の上流内部ファイルへの
  相対リンクを pinned URL に張り替える」という vendoring model 固有の
  対応だった。
- lock の `ref` には tag 名と commit が混在し、`computedHash` は
  vendored directory (local 編集込み) を指すため、上流と同一内容の
  検証に使えなかった。

upstream `rebuildup/aude-skills` は skills CLI v1.9+ で lock v2
(commit SHA + `computedHash`) と `--gitignore` 導入 /
`bunx skills install --frozen-lockfile` 復元を正式契約とした
(`skill-selection` §4、`onboarding` §2 の Mandatory artifact placement)。

## 2. 決定

1. **tracked `skills/` を撤去する** (`git ls-files skills/` = 0)。外部
   Skill は `.agents/skills/<name>/SKILL.md` (gitignored、`.claude/skills/`
   は CLI 管理 symlink) に導入し、`.gitignore` と `skills-lock.json`
   (version 2: commit SHA + computedHash) を追跡する。hash は skills CLI
   のみが書く。手書き hash は禁止 (gate が commit SHA 40-hex を要求)。
2. **復元は `bunx skills install --frozen-lockfile`**。installed copy は
   直接編集しない。内容の修正は上流への PR。fork table の link 張替え
   (agent-delivery-estimation / correctness-assurance / design-discipline /
   visual-review) は vendoring model 固有の対応として廃止し、上流正本を
   そのまま使う。
3. **意図的な pin は明示的な理由と commit で残す** (最新追従が基本)。
   `agent-recovery` / `onboarding` / `sandbox-runtime` / `policy-evaluation`
   / `engineering-decisions` / `parallel-orchestration` / `worktree-workflow`
   は aude-skills 旧版に pin — v0.20.1 でも自律 landing 条項・上流語彙の
   衝突が存続することを実 diff で確認済み。`interaction-states` は
   design-skills `06bb4b14` (削除直前) に pin。pin の解除は owner 判断。
4. **fork された2 skill は廃止し、固有差分を正本へ分離する**:
   - `github-delivery` — merge authorization boundary (bounded
     authorization / ready-to-merge 停止 / stack contiguous-set 承認) は
     root AGENTS.md §6 へ、release PR merge human gate の canonical
     wording は `docs/release.md` §"Release PR merge human gate" へ。
     上流版は ticket-class 自律 landing と Linear 前提を含むため非採用
     (認可条件の無断緩和禁止)。
   - `quality-gate` — local 独自節 (§17–§20) は AGENTS.md §5 と重複。
     gate の実行 SoT は `quality/profile.yaml`。
   - `herdr-runtime` は上流 v0.20.1 を verbatim 採用し、旧 local
     adaptation (canonical state = GitHub、authority = §6/§8、native
     subagent 既定、no silent provider fallback、Herdr pane ≠ Done) は
     root AGENTS.md §10 の project contract へ移す。
5. **gate**: `scripts/check-skill/lock.mjs`
   (`pnpm run skills:lock:check`、`validate:fast` component) が upstream
   `checks/gates/skill-lock.mts` と同等の検証を行う — lock-tracked と
   tracked `skills/<name>/` の併存拒否、installed copy の hash 照合、
   未導入時の `.gitignore` 整合、commit SHA 形式検査。

## 3. 結果

- 採用 62 skill (aude-skills 20 / design-skills 35 / writing-skills 3 /
  cloudflare/skills 2 / mattpocock/skills 2) — 詳細な disposition は
  AGENTS.md §10 と PR #1624 の対応表。
- AGENTS.md §10 は vendoring 契約 + 11KB fork table から、lock 復元契約 +
  7 行の held-pin table + special cases へ縮約。
- fresh clone は `bunx skills install --frozen-lockfile` 1 回で採用済み
  Skill を同一内容 (lock commit の byte 照合済み) で復元できる。
