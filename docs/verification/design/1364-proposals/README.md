# Issue #1364 — art-direction proposals for `/` and `/portfolio`

Working route prototypes for owner selection. **Exploration only** —
nothing here is linked from navigation, every page declares
`robots: noindex`, and `/proposals` is excluded from the sitemap. Real
production data (`MY_WEB_2026_DATA_SOURCE=production-readonly`), real
cover media, real catalogue counts.

Routes (dev server):

| Proposal | Home | Portfolio |
| --- | --- | --- |
| A — Exhibition | `/proposals/exhibition` | `/proposals/exhibition/portfolio` |
| B — Kinetic | `/proposals/kinetic` | `/proposals/kinetic/portfolio` |
| C — Atlas | `/proposals/atlas` | `/proposals/atlas/portfolio` |

## Comparison

| | A — Exhibition | B — Kinetic | C — Atlas |
| --- | --- | --- | --- |
| Concept | Media-collage editorial — covers own the page | Kinetic typography + Melty as guide | Data-poetic index — the catalogue as a chart |
| Protagonist | The cover imagery (16:10 / 4:3 plates at exhibition scale) | Oversized display type; Melty recurs as guide (look poses, one run cycle) | The dataset itself — constellation nodes, year strata, facet columns |
| Home structure | Hero = lead cover plate + caption riding its edge; selected works as alternating oversized plates on a `field.code` band; numeric index on `sunken` | Hero = poster lines («works in public.») over a drifting ghost numeral; ledger rows of selected works; Melty run strip on a `field.writing` band | Hero = cover-node constellation (positions = stable slug hash, labelled as such); facet distribution bars; closing count |
| Portfolio structure | Contact-sheet mosaic hero; selected works as plates; per-facet colour-field hangs; uniform full index | «portfolio.» hero; facet `ToggleChip` filter (client state); every project as a ledger row with cover plate | «N works, M years» hero; year strata with count rails; facet columns; same rows re-read across classification |
| Motion character | Ambient + reveal: Drift parallax on hero layers, IO clip-wipe on section arrivals, Melty look-pose cameo | Motion-forward: same Drift/Reveal vocabulary, but display type and ghost numerals carry the scroll story | Calmest: Drift on nodes, Reveal on strata; the chart itself is the interest |
| Tradeoffs | Most faithful to the shipped editorial language; least divergent — safest, but least new information for the owner | Most distinctive voice; type scale (3.5–6rem) is a bigger commitment; Melty is charming but risks reading as decoration if overused | Most structurally different reading of the same data; hash-positioned nodes are honest but arbitrary — needs the «chart, not geography» caption to stay honest; densest build |

## Evidence files

Per `<proposal>--<surface>`:

- `desktop-1440-light.png` / `desktop-1440-dark.png` — 1440×900 viewport stills (2×)
- `desktop-1440-light-full.webp` — full-page still (split `--partN` past the WebP side cap)
- `mobile-390-light.png` / `mobile-390-dark.png` — 390×844 viewport stills (2×)
- `mobile-390-light-full.webp` — full-page still
- `desktop-1440-reduced-motion-full.webp` — full page under
  `prefers-reduced-motion: reduce`; every `Reveal` must already be
  visible (the resting document is the complete document)
- `desktop-1440-light.webm` — `recordVideo` scroll-through (~35 s);
  drift parallax and IO reveals read on playback

`manifest.json` records base URL, capture time, and the file list per
surface. `.video-tmp/` is scratch and not committed.

## Reproduce

```bash
MY_WEB_2026_DATA_SOURCE=production-readonly node scripts/_run-dev.mjs -- --port 3070 --strictPort
node scripts/capture-proposals-1364.mjs            # all surfaces
node scripts/capture-proposals-1364.mjs --only atlas/home
```

## Rights note (owner review)

Proposal surfaces render cover media for the same public catalogue the
shipped index renders. Per ADR-0019 §2.5 the `unreviewed` disclosure
(`PortfolioEvidenceNotice`) ships on project DETAIL pages only — the
shipped index also shows covers without a per-card notice, so the
proposals are at parity there. Because several proposals give covers
exhibition-scale prominence (A hero plate, C constellation nodes, B
ledger thumbs), the owner should confirm the unreviewed-corpus cover
usage is acceptable at that scale. The measured per-slug status is in
the PR body (`rights-status.txt` scan of all 74 public slugs).
