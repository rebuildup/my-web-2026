# Release

> my-web-2026 release workflow. Ticket integration and the release
> approval gate are codified in
> [`AGENTS.md` §6](../AGENTS.md#6-sprint-workflow).

## Cadence

Current release identity is **not duplicated in this document**. `package.json#version`
is the sole current-version source; release branches are named `release-x-y-z` and
`pnpm run version:check` rejects a branch/version mismatch. Historical release numbers
below remain literal records.

- A weekly sprint targets one minor release. Each version has one
  `release-x-y-z` branch. Independent patches need not wait for the
  weekly release (see [Patch releases](#patch-releases)).
- 0.1.0 Foundation was released on 2026-09-11.
- 0.2.0 Public Preview was released on 2026-09-19.
- 0.3.0 Editorial Reactions was released on 2026-09-20.
- my-web-2025 remains the complete public edition until required capabilities
  are migrated; cutover timing follows capability readiness rather than a fixed date.

## Sprint cycle

1. Decide target version, sprint window, release date.
2. Branch `release-x-y-z` from `main`. In the cut commit, set
   `package.json#version` to `<version>` AND stage
   `src/portfolio/publication/<version>/` in the same step: when the
   portfolio publication inputs changed, author the new directory; when
   unchanged, copy the previous version directory and swap the version
   references (e.g. `manifest.release`). A version-only cut is born red —
   `node scripts/check/release/assets.mjs` (part of `pnpm run
   validate:fast`, before `version:check`) reports the absent path
   directly instead of masking it behind downstream failures.
   The same cut is also where the publication surface is recorded:
   `node scripts/check-publication/diff.mjs --write` (Issue #505,
   `pnpm run publication:write`) re-records
   `docs/verification/content/publication-surface.snapshot.json` and the
   diff report beside it. `pnpm run publication:check` (also part of
   `validate:fast`) fails when a public URL disappeared, when an
   internal surface became public, when a new external host appeared,
   or when a route file exists that no surface declaration claims. See
   [`docs/verification/content/publication-surface.md`](verification/content/publication-surface.md).

   The CycloneDX SBOM is generated rather than committed: run
   `pnpm run sbom:build` after the version bump to write
   `release-assets/supply-chain/<version>/sbom.cdx.json`
   (gitignored). `pnpm run sbom:check` then reports
   `matches a fresh generation` instead of `not staged`. See
   [`docs/runbook/ci/sbom.md`](runbook/ci/sbom.md).
3. Define the sprint goal.
4. Select Ready tickets (respecting dependency and capacity).
5. Each ticket:
   - Create `<issue-number>` branch from `release-x-y-z` (or from the
     immediate predecessor branch when stacked).
   - First meaningful commit immediately.
   - `git push -u origin <branch>`.
   - Verify `git rev-parse origin/<branch>` equals the local commit.
   - Open Draft PR with linked Issue / assignee / reviewer / labels /
     target release / stack context.
   - Implement.
   - `pnpm run validate:integration`.
   - Move to Ready.
6. Land via the canonical merge path:
   - Independent ticket: PR merge into `release-x-y-z`.
   - Stacked ticket: stack landing from the bottom of the stack.
   - Either way the merge goes through the verified-merge wrapper
     (`node scripts/merge/pr-land.mjs <pr-number> --expect-head=<head>
     --expect-base=<base> [--reason ...] --execute`, Issue #1461) —
     see step 11 — so a ticket-PR merge can never silently land the
     release PR.
7. Reconcile Issue / Project state after landing.
8. Run `pnpm run validate:release` on `release-x-y-z`. The CI freeze
   dispatch runs this exact command on an isolated runner at the release
   head (Issue #1781). Check the SHA and the successful **Validate frozen
   release (Step 8)** step, not just the workflow verdict. Use that run's
   bytes for Phase A; no second local build is needed. Its `fast`
   half includes the Cloudflare configuration drift gate (Issue #480,
   `pnpm run cf:config:drift:check`), which fails the release on one
   differing binding / route / header-coverage / build-command item
   against `quality/config-drift.json`; see
   [`docs/runbook/ci/cloudflare-config-drift.md`](runbook/ci/cloudflare-config-drift.md).
9. Run the operator-side release gate that CI cannot run:
   `CLOUDFLARE_R2_API_TOKEN=… pnpm run r2:media:audit` (Issue #577,
   read-only R2 key-set audit — it fails when a key outside
   `PUBLIC_MEDIA_PREFIXES` exists in the `MEDIA` bucket, and fails
   closed when the bucket cannot be read). GitHub Actions holds no
   Cloudflare credential, so this step is deliberately outside the
   three `validate:*` entry points; procedure in
   [`docs/runbook/data/r2-media-key-set-audit.md`](runbook/data/r2-media-key-set-audit.md).
   The same reasoning applies to the environment half of the secret
   status gate (Issue #477): `pnpm run infisical:check:cf -- --execute
   --environment=prod | tee .tmp/cf-secrets-prod.txt` followed by
   `pnpm run secrets:status:check -- --observation=.tmp/cf-secrets-prod.txt`
   records and classifies the Infisical name parity from its status-only
   output. The repository half of that gate is offline and runs inside
   `validate:fast`; procedure in
   [`docs/runbook/secrets/rotation-status.md`](runbook/secrets/rotation-status.md).
10. Open / update the Draft release PR (`release-x-y-z -> main`) once
    the branch has any meaningful integrated difference.
11. Merge the release PR (only after `main` protection / ruleset
    allows it AND the repository owner has given explicit human
    approval in the current interaction — see the Release PR
    merge human gate above).

   **Merge through the verified-merge wrapper (Issue #1461).** Every
   PR merge on the release critical path — the release PR and ticket
   PRs alike — goes through
   `scripts/merge/pr-land.mjs`, not a bare `gh pr merge <number>`:
   the v0.21.2 incident landed the release PR when a ticket PR merge
   was intended, because `gh pr merge` takes only a number and
   verifies nothing. The wrapper refuses unless the caller declares
   the head/base it intends (`--expect-head=` / `--expect-base=`),
   fails closed on draft / non-OPEN / non-mergeable states, blocks
   release-PR merges (`base == main`) without `--allow-release-merge`
   (which is only legitimate with the owner's explicit approval), and
   records the verified identity plus the authorization reason
   (`--reason`) into the merge commit body — so Git answers "which PR
   was merged and why" afterwards. Default is verify-only; the merge
   runs with `--execute`:

   ```bash
   node scripts/merge/pr-land.mjs <pr-number> \
     --expect-head=<head-branch> --expect-base=<base-branch> \
     --reason "<owner approval in this interaction>" \
     --allow-release-merge --execute
   ```
12. Tag the merged commit with `v<version>` (also gated by the
    human approval rule above).
13. Re-plan any unfinished tickets for the next sprint.

### Frozen-candidate visual verification (Issue #1731)

#1740: Start with the visitor's decision, not interface inventory. Before reading implementation verdicts, follow whole journeys on desktop and mobile. Compare removing each element with keeping it: retain distinct recovery, direct entry, accessible alternatives, credits and safety. Test both omissions and unnecessary additions that still pass local checks. Show changed decisions with actual before/after images and actions on the existing release PR; partial tests never imply overall acceptance.

Owner decision (2026-12-25), applied to **every** release — patch,
internal-cleanup and dependency releases included. It distinguishes
the per-page judgement recorded under #1551 from the judgement of
the integrated final candidate: a green freeze or a per-PR visual
check never substitutes for it.

**Before the owner records publish approval:**

1. Record the frozen candidate SHA, the served build and the capture
   conditions, plus the current-production baseline the candidate is
   compared against. Do not confuse an older freeze SHA with the
   current release head; when the head moves after the freeze, state
   which SHA the evidence covers.
2. Capture real PNGs of Home and every affected public surface at
   PC 1280 / SP 390. A release with no visual change still captures
   Home and the primary navigation destinations at minimum. Shared
   UI is represented on surfaces with differing layouts; changed
   interactions are captured after the interaction as well.
3. Compare candidate and current production under identical
   conditions — the same real-content loads, consent state and
   displayed data, with the features that need a real display
   enabled. No personal data or secrets in frame.
4. The supervisor opens the actual PNGs and, per target, records the
   reviewer, the image links, the findings, the unverified scope and
   a PASS/HOLD verdict on the release PR. CI status, element
   dimensions and 200 responses do not substitute for opening the
   images. Missing required images, display defects or a candidate
   mismatch are HOLD. After a fix, re-capture and re-judge the
   affected scope; when the candidate SHA changes, re-judge the diff
   and reuse prior evidence only for scopes with proof the display is
   unaffected.
5. Images live on a non-integrated branch pinned to the fixed SHA or
   on a viewable artifact — never inside the implementation diff.

A PASS on the images does not replace the explicit release → main /
tag / publish approval, which stays a separate human gate. After
deploy, confirm the production version and re-capture the same
primary surfaces at PC/SP for visual comparison against the
candidate; track any difference and never record the release as
verified while a comparison is unexamined.

**Release PR creation:** when opening or updating the Draft release
PR (step 10), the PR body carries this checklist so each release
records its own evidence — candidate SHA, build, capture conditions,
production baseline, image links, per-target findings and the
PASS/HOLD verdict. Ticket PRs are not subject to this full-surface
capture; the gate applies to the release candidate only.

## Repository visibility

- Canonical remote: `https://github.com/rebuildup/my-web-2026.git`.
- Visibility: **public**.
- License: MIT (see [`LICENSE`](../LICENSE)).

## Public repository main protection checklist

When visibility is `public`, `main` MUST be protected by a ruleset
that enforces the following. As of v0.1.0 (2026-09-11) all items
below are in place; ruleset id `#22942689` (`main-protection`).

- [x] Branch protection / ruleset on `main` exists.
- [x] Direct push disabled.
- [x] Force push disabled (`non_fast_forward` rule).
- [x] Deletion disabled (`deletion` rule).
- [x] PR required for any change (`pull_request` rule).
- [x] Required status check `validate` on every PR; on push to
      `release-*` the additional `cf-typegen check` step must pass.
      Issue #937: heavy verification is not repeated per ticket
      merge — ticket PRs run `validate:fast`, `release-*` pushes run
      `validate:fast` + `cf-typegen:check`. The release PR (base `main`)
      runs `validate:integration` + Playwright E2E + compat + viewport +
      storybook-axe. The release freeze dispatch runs `validate:release`
      on the release SHA without repeating the browser suites or building
      a separate artifact for upload. The post-merge push to `main` runs
      `validate:fast` + `cf-typegen:check` + the dedicated build pair
      that leaves the Phase B attested bytes. Playwright E2E and the
      heavy browser suites also run on PRs labelled `ui-change`.
- [x] `release-* -> main` only is enforced via the head-ref
      policy check in `.github/workflows/ci.yml` (PRs into `main`
      whose `head_ref` does not match `^release-` fail the check).
- [x] Required review count: **zero** (`required_approving_review_count: 0`).
      Solo-development repos cannot use the repository owner as a
      required approver because GitHub does not count the PR
      author's own review. The release-PR human gate (see below)
      is the explicit approval mechanism instead.

### Release PR merge human gate

The repository owner is the sole authority that can approve a
release PR merge, the release tag push, and the GitHub Release
publication. This rule exists because an autonomous agent must not
have unilateral control over the moment a release becomes canonical.
This section is the canonical wording (Issue #1624 moved it here from
the former vendored `github-delivery` Skill; the rule is codified in
AGENTS.md §6 and was introduced after the v0.1.0 retrospective).

**Agents MAY:**

- Create and update the release PR.
- Run `pnpm run validate:release` and any other local / CI
  validation gate.
- Surface "CI green, release-ready" status to the repository owner
  and request explicit approval to proceed.

**Agents MUST NOT, without explicit human approval in the current
interaction:**

- Merge the release PR (`release-x-y-z -> main`).
- Push the release tag (`git push origin v<version>`).
- Create the GitHub Release (`gh release create v<version>`).

"CI is green", "release-ready", an existing release plan, or any
prior approval in an earlier interaction does NOT constitute merge
approval. The approval must be given in the same interaction in
which the merge / tag / Release would otherwise happen. The agent
MUST stop before each of those three operations and wait for the
repository owner's explicit go-ahead.

**Self-application:** This rule applies even to autonomous edits
that tighten the rule itself (for example, the `Release workflow
hardening after 0.1.0` governance ticket). The rule cannot be
strengthened in a single autonomous pass without an interim human
check.

### Bootstrap exception (0.1.0 RC only, historical)

The foundation cleanup commits on `release-0-1-0` were formed
**directly on the release branch** without an Issue / Draft PR /
ticket branch. This was a documented one-time exception during the
bootstrap of a new public repository: there were no Issues, no PRs,
and no rulesets yet, so the canonical Issue-driven flow could not
be followed. From 0.2.0 onward **every commit lands through the
canonical flow**; the v0.1.0 reconciliation was driven by Issue #1
(`0.1.0 release reconciliation`).

## 0.2.0 Public Preview

0.2.0 is the first release intended to be useful as a public preview rather
than only as platform foundation.

### Release outcome

- Canonical `GET /` home surface with Hero / Capabilities / Platform health /
  Footer composition.
- The public identity is grounded as 木村友亮 / samuido while `my-web-2026`
  remains the platform / repository name.
- The complete 2025 edition remains linked during migration.
- Portfolio / Content / Activity are explicit planned capabilities rather than
  implied complete features.
- Internal D1 status reads use a safe failure contract that does not expose raw
  binding errors.
- Personal / domain documentation distinguishes current product truth,
  migration evidence, temporal personal state, and owner authority.
- Release validation includes integration checks, Cloudflare type generation,
  and Playwright E2E on release-branch pushes.

### Included delivery

- Skills / delivery foundation: #7, #9, #11, #13
- Runtime / internal data path: #16, #25
- Home public surface: #22, #27
- Personal / domain grounding: #26

### Release gate

Before merging `release-0-2-0 -> main`:

1. ticket PRs targeted for 0.2.0 are landed or explicitly deferred;
2. release-branch push CI is green, including Playwright E2E;
3. package / visible version / release documentation all report 0.2.0;
4. production deployment is smoke-tested against the public Worker URL;
5. repository owner gives the explicit release-merge approval required below.

For 0.3.0 and later, the release gate also requires the canonical
production domain to be wired (Issue #43 / ADR-0014):

6. Operator has walked through the home / admin / reactions /
   counter surfaces **on the local dev server** (`pnpm run dev`)
   with their own eyes, against the `__root.tsx` + `bootstrap:home-api-key`
   wiring introduced by this ticket. The dev verify path is
   documented in `ADR-0014 §5.1`; it is the precondition for
   step 7 (the release PR merge human gate). The operator must NOT
   ship to production without having seen the home surface working
   locally first.
7. `https://rebuildup.dev` is deployed by **Cloudflare Workers Builds**, which is
   the only production-deploy execution authority.

   **This step is historical context preserved from the 0.2.0 / 0.3.0
   setup.** The current production delivery contract is documented in
   [`docs/runbook/ci/cloudflare-workers-builds.md`](runbook/ci/cloudflare-workers-builds.md)
   (ADR-0015 Phase 5 — Issue #71), including:

   - Workers Builds configuration fields and required API token permissions
     (Worker deploy + route edit + **Account / D1 / Edit**).
   - The runtime secret SoT boundary (Infisical `prod`, NOT Cloudflare
     `Settings > Variables & Secrets`). The current required-secret set is
     the **versioned 2-name form**:
     `BETTER_AUTH_SECRETS` + `MY_WEB_2026_CONSUMER_API_KEY`.
   - The canonical production release sequence
     (#122 → #89 flip → Smoke #1 → release PR merge → Cloudflare Workers
     Builds deploy → Smoke #2/#3 → `--delete-legacy-only` → final drift),
     including the failure / rollback paths
     (`rollback-versioned-only` when legacy binding still present;
     `restore-legacy-only` once legacy deletion has happened).

   GitHub Actions does not deploy production;
   `.github/workflows/prod-smoke.yml` remains a manual diagnostic.
   `.github/workflows/deploy-production.yml` is intentionally absent —
   there is no agent-side production deploy path. The local
   `pnpm run deploy:production` command and
   `pnpm run deploy:production:prepared` are recovery / debugging
   fallbacks only. The `*.workers.dev` URL remains debug-only and is
   not documented as canonical.

   After Cloudflare reports the production build/deployment successful, run the
   production smoke and verify `/`, `/about`, `/portfolio`, `/tools`,
   `/admin/login`, `/api/v1/health`, reactions, and the access counter on
   the canonical origin. The five representative routes (`/`, `/about`,
   `/portfolio`, `/tools`, `/api/v1/health`) carry their own documented
   default-state contract since Issue #500 — see
   [`docs/runbook/ci/cloudflare-workers-builds.md`](runbook/ci/cloudflare-workers-builds.md)
   § "Representative route coverage". That coverage belongs to this
   POST-deploy smoke (Smoke #2); the PRE-merge Smoke #1 skips it because
   its expectations are release-branch facts and nothing of the release
   is deployed yet.

8. The dependency advisory gate (Issue #470) has run against the release
   branch head — the `Dependency advisory audit` step of the `validate`
   job, whose HTML report is retained as the
   `dependency-advisory-report-<sha>` artifact.

   - Unreadable advisory data is a release blocker: the gate fails
     closed (exit `3`) rather than reporting a clean dependency tree.
   - Every outstanding `critical` / `high` advisory is either
     remediated, or covered by an **unexpired** record in
     `quality/security/advisory-gate.json` for that exact
     `(advisoryId, package)` — and the release notes name which, with
     the expiry date.
   - This is a dependency check only. It does not change the runtime
     secret SoT (Infisical, ADR-0015), the Cloudflare Workers Builds
     delivery path, or the release-merge human gate in step 5.

   See [`docs/runbook/ci/dependency-advisories.md`](runbook/ci/dependency-advisories.md).

9. The artifact attestation manifest (Issue #476) has been produced for
   the release branch head. `pnpm run artifact:attestation:check` runs at
   the end of `validate:integration`, including when invoked by
   `validate:release` during the freeze on `release-*`. It hashes the exact
   `.cloudflare/output/v0` Build Output produced by the GitHub Actions
   `validate` job in production mode, and records its source commit,
   `package.json` version, declared dependency ranges, `pnpm-lock.yaml`
   digest and resolved package count. CI retains it as the
   `artifact-attestation-<sha>` workflow artifact (90 days), and the bytes
   it describes are retained alongside it as
   `cf-build-output-<sha>` (90 days, Issue #816 — before that the upload
   step named a directory no build produces, so the bytes were
   unobtainable). The manifest does **not** attest the artifact
   Cloudflare Workers Builds deploys.
   That comparison is out of scope by owner decision (2026-10-19): the
   attested scope of this Issue is the GitHub Actions production-mode
   Build Output, the manifest declares it through
   `coverage.artifact_origin` / `coverage.deployed_bytes_attested`, and a
   separate Issue owns any change to the deploy path
   ([attestation §8](security/supply-chain/artifact-attestation.md#8-既知の制約と-owner-決定)).

   - The manifest is an integrity record, not a signature: no signing
     key exists, so `signature.status` is `unsigned` and every signature
     field is `null`. A document claiming an unverifiable signature
     fails closed.
   - The manifest states its own attested scope: `coverage.artifact_origin`
     names the hashed GitHub Actions production-mode Build Output and
     `coverage.deployed_bytes_attested` is `false`. A manifest claiming
     coverage this tool cannot back fails closed
     (`COVERAGE_UNSUPPORTED` / `COVERAGE_UNDECLARED`), so a `PASS`
     never reads as "the deployed bytes were hashed".
   - A Cloudflare deploy id is recorded only when an operator supplies
     one (`--deploy-id`). It is not fetched with a production credential
     and is not authenticated by this tool.
   - Attaching the manifest to the GitHub Release is a release-owner
     action under the same human gate as the release merge / tag /
     Release publish (the `Release PR merge human gate` rule in
     `AGENTS.md` §6, not a step of this pre-merge checklist). The
     release-tag comparison is that owner's command too.
   - Verify a published manifest against the artifact you hold and the
     release tag itself. Fetch the attested bytes first (status-only
     output; no credential is printed):
     `gh run download <run-id> -n cf-build-output-<sha> -D .tmp/release-bytes/<sha>`,
     then compare:
     `pnpm run artifact:attestation:check -- --manifest=<path> --artifact-dir=.tmp/release-bytes/<sha> --release-tag="v$(node -p "require('./package.json').version")"`.
     `actions/upload-artifact` v4 uploads the contents of the given
     directory, so the download directory holds `config.json` and
     `workers/` directly; point `--artifact-dir` at it.
     The tag must resolve to the manifest's `source.commit` and name the
     manifest's package version, otherwise the check fails
     (`RELEASE_TAG_COMMIT_MISMATCH` / `RELEASE_TAG_VERSION_MISMATCH`).
     The manifest that can satisfy this check is the one generated for
     the **tag target commit's own run** — after a normal merge that is
     the merge commit's `main` push run, not the pre-merge candidate
     manifest (see §9.1 phase B). Generation never accepts
     `--source-sha` or `--release-tag`: it always attests the
     checked-out HEAD.

   ### 9.1 Byte comparison — a mandatory release gate

   Owner decision (Issue #816, 2026-11-02, transcribed from the owner
   comment
   [#816](https://github.com/rebuildup/my-web-2026/issues/816#issuecomment-6567573215)
   — this document is an agent-maintained transcription, the comment is
   the source of truth): **from the next release onwards, the byte
   comparison between the published manifest and the bytes of the SAME CI
   run is a mandatory gate.** "Not executed", a FAIL, and a missing
   evidence artifact all STOP the release: the release is not recorded as
   shipped, and the release report says "not executed" — never a PASS.

   The verification runs in **two distinct phases**. Phase A proves the
   pre-merge candidate: the manifest and bytes of the freeze run on the
   release branch. Phase B proves the tag target: after the release PR
   merge creates a new commit on `main` and step 12 tags it, the tag
   names THAT commit — so the manifest that can satisfy `--release-tag`
   is the one generated by the tag commit's own `main` push run, not
   the candidate manifest. Presenting the phase-A manifest against a
   merge-commit tag fails `RELEASE_TAG_COMMIT_MISMATCH` — that failure
   is the contract working, not a defect to route around, and the
   candidate manifest must never be attached to the GitHub Release as
   the tag's attestation. Nothing below weakens the SHA checks: a
   mismatch still stops the release.

   | question | answer |
   | --- | --- |
   | Who | the release owner (human). The manifest, the bytes and the tag live outside the runner, and `AGENTS.md` §6 keeps the release PR merge / tag / publish under the same human gate. |
   | Phase A — when | after the **freeze run** (`workflow_dispatch` on the candidate SHA) is green and **before** the release PR is merged (step 10 / 11). |
   | Phase B — when | after step 11 created the merge commit and step 12 created the tag, and **before** the GitHub Release is published. |
   | Phase A — which run | The `workflow_dispatch` on `release-*` whose `github.sha` is the frozen candidate commit. Verify Step 8 and use its manifest and Build Output. A release push does not build, and the pull request builds a merge ref rather than the release head. Neither substitutes for this run. |
   | Phase B — which run | the `push` run on `main` whose `github.sha` is the merge commit the tag names. Issue #1531 removed the full `validate:integration` re-run from push `main` (the merge commit's tree is the merge ref the release PR just validated); the run builds through the dedicated production-build steps and retains `artifact-attestation-<merge-sha>` + `cf-build-output-<merge-sha>`; find it with `gh run list --branch main --commit <merge-sha>`. If the tag was placed on any other commit, the same rule applies — the run must be the tag target commit's own. |
   | Phase A — which commands | `gh run download <run-id> -n artifact-attestation-<sha> -D .tmp/release-manifest/<sha>` and `gh run download <run-id> -n cf-build-output-<sha> -D .tmp/release-bytes/<sha>`, then `pnpm run artifact:attestation:check -- --manifest=<downloaded manifest> --artifact-dir=.tmp/release-bytes/<sha>` and `pnpm run artifact:bytes:check -- --artifact-dir=.tmp/release-bytes/<sha> --manifest=<downloaded manifest>` (the second command states the reason code when the retained bytes differ from the recorded ones, and scans the retained bytes for a secret shape). release ブランチの head 以外の commit（チケットブランチの push run など）を照合するときは、checkout の HEAD ではなく manifest の source.commit と比較させるため `--source-sha=<run の commit>` を渡す。渡さないと byte が一致していても `SOURCE_COMMIT_MISMATCH` で FAIL する。 |
   | Phase B — which commands | the same two downloads against the merge commit's run, then `git fetch --tags` and `pnpm run artifact:attestation:check -- --manifest=<downloaded manifest> --artifact-dir=.tmp/release-bytes/<merge-sha> --release-tag="v<version>"` (the tag supplies the expected source commit, so no `--source-sha` is needed) plus the same `artifact:bytes:check`. |
   | Where the result is recorded | the release report, and the verification record `docs/verification/supply-chain/attestation-byte-comparison-<date>.md` (run id, commit, artifact names, both verdicts, the tag). A run without that record is "not executed". Phase B gets its own record (or dated section) naming the merge commit, the tag and both verdicts; the phase-A record stays as the candidate evidence and is not rewritten. |

   The manifest's internal-integrity check
   (`scripts/check-attestation/manifest-integrity.mjs`) is **not** a
   substitute: it prints `bytes_verified=false` on every PASS, because it
   compares no bytes.

   Releases before 0.8.1 are exempt because their runs retained no
   bytes: `v0.8.0` stays recorded as **not executed**
   ([attestation byte comparison](verification/supply-chain/attestation-byte-comparison-2026-11-02.md)).

   See [`docs/security/supply-chain/artifact-attestation.md`](security/supply-chain/artifact-attestation.md).

## 0.1.0 Foundation backlog

| Issue | Title                                                       | Depends on | Priority |
| ----- | ----------------------------------------------------------- | ---------- | -------- |
| #001  | Runtime wiring fix                                          | —          | P0       |
| #002  | Repository hygiene fix                                      | —          | P0       |
| #003  | Design system foundation                                    | —          | P0       |
| #004  | Quality gate rebuild (Biome + CI dedup + actionlint)       | —          | P0       |
| #005  | Module restructure (modules/ + http/)                      | #001       | P0       |
| #006  | D1 binding smoke (local workerd SELF)                       | —          | P1       |
| #007  | R2 binding smoke (local workerd SELF)                       | —          | P1       |
| #008  | GitHub delivery setup (main protection + Project + Issues) | —          | P0       |
| #009  | Cut the 0.1.0 release PR (CF real smoke + tag)             | #001–#008  | P0       |
| #010  | Storybook 8.6 + 3 Panda recipe seeds (design-system surface) | #003      | P1       |
| #011  | Playwright 1.63 (chromium HTTP-only E2E) + CI wiring       | #001       | P1       |

(Issue numbers are placeholders. The real numbers are assigned by
GitHub when the Issues are opened.)

Dependency graph:

```
#001 ── #005
#001 ── #011
#003 ── #010
#002 (independent)
#004 (independent)
#006 ──┐
       ├─ #009 (release cut)
#007 ──┤
#008 ──┘
#010 ┐
#011 ┘
```

> Note: #006 / #007 in this backlog are **local Miniflare-simulated**
> SELF smokes via `@cloudflare/vitest-plugin`'s workerd pool. They
> confirm the Worker entry + Hono + binding-API wiring. They do **not**
> confirm real Cloudflare D1 / R2 resources. Real-resource smoke is
> part of #009 (the release cut), not #006 / #007.

## Tools / external subdomain policy

my-web-2026 may host Tools under `tools.<domain>` or as
sub-paths. The Tool Registry ticket (#005 design) is responsible for
the policy; individual Tool tickets follow the convention in
[ADR-0006](adr/ADR-0006-tools-submodule-policy.md).

## Patch releases

Cut a patch from the latest `main` for a coherent change, such as one
page refresh. Do not wait for unrelated pages or the weekly minor.
Use the same version and publication staging, one PR per independent
ticket, applicable checks and specialist reviews, and verified landing
as in the sprint cycle. Retarget existing tickets to the patch branch
and recheck the new base before landing. No separate owner approval is
required for ordinary ticket integration.

Run steps 8 and 9, freeze the candidate, verify Phase A and review the
actual rendered pages. Obtain explicit owner approval for release merge,
tag and publication. Merge into `main`, tag the merge commit, verify
Phase B attestation and bytes against the tag target, then publish the
GitHub Release with its SBOM and verified manifest and run production
smoke checks. Emergency patches follow the same gates. Never update
`main` directly.

## Post-release

- Tag the merged commit with `v<version>`.
- Attach `release-assets/supply-chain/<version>/sbom.cdx.json` to the
  GitHub Release. This is part of release publication, so it is covered
  by the same human gate as the tag push and the Release body: prepare
  the file, then stop. The document is derived from tracked files only
  and carries no credential — see
  [`docs/runbook/ci/sbom.md`](runbook/ci/sbom.md) §3.
- Attach the matching
  `release-assets/supply-chain/<version>/artifact-attestation.json`
  (download it from the `artifact-attestation-<sha>` workflow artifact)
  to the same GitHub Release under the same human gate. The manifest is
  the phase-B one — the artifact downloaded from the **tag target
  commit's own run** (`artifact-attestation-<merge-sha>` on the `main`
  push run, §9.1), not the pre-merge candidate manifest. Verify it first
  with `--release-tag="v<version>"`, so the published manifest names the
  commit the tag points at. It records the CI production-mode Build
  Output, is `unsigned`, and carries no credential; the Cloudflare-deployed
  bytes stay outside the attested scope by owner decision (2026-10-19,
  [attestation §8](security/supply-chain/artifact-attestation.md#8-既知の制約と-owner-決定)); see
  [`docs/security/supply-chain/artifact-attestation.md`](security/supply-chain/artifact-attestation.md) §7.
- Update any downstream consumers (Tools submodules, RSS feeds,
  integration endpoints) according to their own release cadence.
  `rebuildup/rebuildup`'s README is one: when the release changed the
  github-profile render-contract generation, `pnpm run
  profile:readme:sync` bumps its image URLs to `v=<generation>` —
  post-deploy only, per the ordering rule in ADR-0028 §2.3.
- Archive the release branch once the next sprint starts (the
  branch is no longer the integration line).

### Post-deploy operational acceptance (github-profile surfaces, Issue #1254)

A release that changes the GitHub profile surfaces or the stats /
activity sync pipeline is not accepted on HTTP 200 alone. After the
production deploy, verify and record in `docs/verification/`:

1. **Delivery**: `tests/browser/prod/smoke.spec.ts` profile-surfaces block —
   every surface variant 200 with byte floor, `/snapshot-health`
   reports all sources `fresh`, and the camo end-to-end check passes
   (GitHub profile page → camo → origin render).
2. **Sync jobs**: both launchd jobs
   (`dev.rebuildup.my-web-2026-github-activity` /
   `dev.rebuildup.my-web-2026-github-stats`) completed their
   scheduled run after deploy — check `log show` / plist logs for the
   last success timestamp, not just kickstart.
3. **Catch-up**: after a host sleep / missed window, the next
   scheduled slot (evening 21:00/21:30 JST) must recover without
   manual intervention; the `.tmp` lockfile must prevent overlap.
4. **LKG**: with a sync job stopped, surfaces keep serving the last
   snapshot (no honest-empty flash); a deliberately failed ingest
   must leave the previous payload in place.
5. **Partial failure**: a single-source failure shows `stale`/`absent`
   per source in `/snapshot-health` while other sources stay `fresh`.
6. **Render contract** (Issue #1451 / ADR-0028): every README surface
   in the profile-surfaces block carries `data-render-contract`
   equal to the generation committed in
   `src/http/github-profile/render/contract.json`. HTTP 200 alone
   cannot distinguish an old renderer's stored SVG — the marker
   match is the release's proof that no stale generation is being
   served. The camo block applies the same generation check to the
   real README camo URLs: a decoded target on a contract surface
   (API band or static stack SVG) must return the current marker
   through Camo, so origin-new/camo-old fails. Camo honours the
   origin `Cache-Control`, so a just-deployed generation can lag
   ~10 min on API surfaces and up to ~24 h on the static stack
   SVGs (`max-age=86400`).

   **README URL versioning (ADR-0028 §2.3)**: every render-contract
   image URL in `rebuildup/rebuildup`'s README pins `v=<generation>`.
   When this release changed the render-contract generation versus
   the previous release, run `pnpm run profile:readme:sync` **after
   the production deploy is live** — it commits the `v` bump to the
   public README via `gh api`. Never run it before deploy: Camo would
   cache the old worker's unmarked bytes under the new URL for the
   full TTL. When the generation did not change, the sync is a no-op
   and the README stays untouched — that is the contract that keeps
   ordinary releases cache-efficient. A smoke test then fails until
   the README carries the current generation across all 20 required
   surface/theme/layout images; `pnpm run profile:readme:check`
   audits the same contract read-only at any time. The smoke polls
   the README for up to four minutes before failing, so a sync that
   lands while the run is in flight — or a raw.githubusercontent.com
   edge cache still serving the pre-sync bytes — does not red the
   run (Issue #1548). On a marker
   mismatch inside the TTL window before the sync lands, wait for
   the TTL and re-run the smoke — see ADR-0028 §2.3 for the full
   recovery path.
   After a renderer change, stored R2 objects without the current
   marker must read as misses and be overwritten by the next
   ingest; verify one stored object per surface family post-ingest.

### Portfolio publication generations (Issue #1787)

A release that ships the `portfolio_publication` reader changes the
portfolio content contract once migration
`0015_portfolio_publication.sql` is applied to production D1:

- Routine edits to already-published works publish from the next
  scheduled run (09:25 / 21:25 JST, plus the 15-minute watchdog) within
  roughly 30 minutes — no git commit, PR, or redeploy is involved.
- Notion stays read-only for the site. The only writer is the scheduled
  ops job (`node scripts/sync/operations/portfolio.mjs --execute` under
  launchd on a dedicated clean exact-tag `ops/current` checkout), which
  publishes one validated generation to D1 `portfolio_publication`
  atomically and keeps the previous generation for CAS rollback.
- New publications, catalog changes, media approvals, schema and code
  changes still go through the normal release procedure; existing
  `portfolio_project` and related tables are unchanged.
- Post-deploy acceptance for such a release: verify production
  health/version and that all three portfolio detail pages emit a
  `portfolio-generation` meta matching the expected generation. HTTP
  verification failure does not roll back automatically; rollback is
  `node scripts/sync/operations/portfolio.mjs --rollback --execute` run
  explicitly by an operator after pausing the schedule.

The full operator contract — schedule, status markers, notification,
and launchctl commands — lives in
[`docs/runbook/sync/notion-portfolio.md`](runbook/sync/notion-portfolio.md)
§1.2.
