# v0.21.2 Phase B attestation — merge commit `041269e4`

- Release: [v0.21.2](https://github.com/rebuildup/my-web-2026/releases/tag/v0.21.2)
- Tag target: `041269e4e61cd3d26f4474d9b40ab9d04d53eb9c`
  （release PR #1460 merge commit）
- Phase B source run:
  [47078308960](https://github.com/rebuildup/my-web-2026/actions/runs/47078308960)
  （CI workflow、`main` push on merge commit）

## 結果

| check | 結果 |
|---|---|
| `artifact:attestation:check --release-tag=v0.21.2` | **PASS** |
| `artifact:bytes:check` | **PASS** |

- files: 635 / bytes: 49,155,217
- aggregate: `sha256:6598ad5e1ca319951ef67c24a6db49bce9116380b9f6051e557b1e882783dad9`
- Phase A 候補（`471c7e4f` freeze / `88670e63` re-freeze）と **byte 同一**。
  merge commit の tree は frozen head `0182bd9f` と diff ゼロであることを
  `git diff` で確認済み（docs-only 差分は shipped bytes に影響しない）。

## Scope note

- attested scope は `github-actions-production-build-output` のみ。
  Cloudflare-deployed bytes は対象外（post-deploy smoke / 公開面実測が
  別経路で検証）。unsigned attestation、deploy id 未検証は v0.21.0 /
  v0.21.1 と同じ契約。
