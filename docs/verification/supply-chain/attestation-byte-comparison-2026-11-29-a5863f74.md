# Phase A attestation + byte comparison — v0.18.0 candidate a5863f74

- Date: 2026-11-29 (JST)
- Candidate: `release-0-18-0` head `a5863f744c05c607fee0878127985b59ae8afe12`
- Freeze run: [46169610508](https://github.com/rebuildup/my-web-2026/actions/runs/46169610508)
  (`workflow_dispatch` on `release-0-18-0`, conclusion **success**,
  validate 11m31s + storybook axe 2m26s — validate:integration,
  Playwright E2E 203 passed, SBOM, attestation manifest, Build Output)

## Commands executed

```bash
gh run download 46169610508 \
  -n artifact-attestation-a5863f744c05c607fee0878127985b59ae8afe12 \
  -D .tmp/release-manifest/a5863f74
gh run download 46169610508 \
  -n cf-build-output-a5863f744c05c607fee0878127985b59ae8afe12 \
  -D .tmp/release-bytes/a5863f74
pnpm run artifact:attestation:check \
  -- --manifest=.tmp/release-manifest/a5863f74/0.18.0/artifact-attestation.json \
     --artifact-dir=.tmp/release-bytes/a5863f74 \
     --source-sha=a5863f744c05c607fee0878127985b59ae8afe12
pnpm run artifact:bytes:check \
  -- --artifact-dir=.tmp/release-bytes/a5863f74 \
     --manifest=.tmp/release-manifest/a5863f74/0.18.0/artifact-attestation.json
```

## Results

| check | verdict |
| --- | --- |
| `artifact:attestation:check` | **PASS** — schema v1, 635 file records, source commit `a5863f74`, tree clean, project `my-web-2026@0.18.0`, pnpm 12.3.4, unsigned (no signature claimed) |
| `artifact:bytes:check` | **PASS** — BYTES match: 635 file(s), 49,114,718 byte(s), aggregate `sha256:64f78a3cf28c6036830955e4c29407365b62515f7531b33424c2cbe92a58b347`; SECRETS clean: 193 text file(s) scanned, 442 skipped |

## Scope note

The attested scope is the GitHub Actions production Build Output;
Cloudflare-deployed bytes are not attested (unchanged contract).
Phase B (post-merge, tag-target commit's own `push` run on `main`)
will be recorded separately per `docs/release.md`.
