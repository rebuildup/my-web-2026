# Compatibility / layout verification

> Browser-level compatibility records for this directory. They answer the same
> question at different layers: does an adopted Web API / CSS exist in every engine
> (#415), does the shipped layout survive a narrow viewport, long content and a
> visible scrollbar (#416), and is an adoption Baseline-compatible at all (#414,
> recorded under `standards/`).

> **証跡 media の扱い**: Issue #1622（unit C）で `docs/verification/**` の committed 画像を撤去した。
> 下表の画像 cell は当時の判断の記録であり、ファイルは存在しない。判定は各 gate の終了コードと
> unit test が担保する。

| Document | Issue | Screenshot (撤去済み) |
| --- | --- | --- |
| Web feature adoption gate (Baseline) | #414 | `../standards/browser-baseline.webp` |
| Multi-engine public UI matrix | #415 | `browsers-matrix.webp` |
| Layout stress fixture (320px / long content / visible scrollbar) | #416 | `stress-story.webp` |

## Layout stress fixture (Issue #416)

[`stress-story.md`](stress-story.md) records the fixture, its ten stress
stories, the fail-closed rules, the three controls that prove the detector can
fail, and the environment the numbers were recorded in. Regenerate with
(`node --test scripts/check-layout/stress.test.mjs`); the gate itself is
`pnpm run compat:stress:check`.
