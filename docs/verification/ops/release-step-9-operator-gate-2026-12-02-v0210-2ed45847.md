# release step 9（operator ゲート）実行記録 — v0.21.0 候補 2ed45847

- 対象: release ブランチ `release-0-21-0` の freeze 対象 commit
  `2ed45847d322670e02469b4c7837a2f3a1a87826`（#1440 merge commit —
  #1441 v35 タイポグラフィスケール再設計 + #1440 v34 局所アンビエント
  計器モーション統合後の v0.21.0 最終リリース候補 head）
- 状態: **A / freeze は実施済み。B（Infisical 契約観測 + live Worker +
  secret parity）は Universal Auth credential 未取得のため未実施**
  （後述「B のブロッカー」）。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/r2-media-key-set-audit.md`](../../runbook/r2-media-key-set-audit.md)、
  [`docs/runbook/secret-rotation-status.md`](../../runbook/secret-rotation-status.md)
- 先行記録: [v0.21.0 30528d3a](./release-step-9-operator-gate-2026-12-02-v0210-30528d3a.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK`（180/180 allowlist 内、`diff=none`） | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | — | **未実施（credential 待ち）** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | — | **未実施（B-1 の観測待ち）** |
| freeze | CI run [46882746710](https://github.com/rebuildup/my-web-2026/actions/runs/46882746710) `workflow_dispatch` @ `2ed45847` | （[Phase A 記録](../supply-chain/attestation-byte-comparison-2026-12-02-2ed45847.md)を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] source=production target=production bucket=my-web-2026
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=180 keys_inside_allowlist=180 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media-visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。先行候補 30528d3a / 437b6dda と同一の 180 keys。

実行形態: `infisical run --env=prod --path=/ -- pnpm run r2:media:audit`
（Infisical prod の `CLOUDFLARE_R2_API_TOKEN` をプロセス内注入）。

## B のブロッカー（credential）

`check-cf-secrets.mjs --execute` は Tier 1（Infisical API の name
drift 観測）に `INFISICAL_TOKEN`（Universal Auth access token）または
`INFISICAL_CLIENT_ID` / `INFISICAL_CLIENT_SECRET` を要求する
（`scripts/check-cf-secrets.mjs` L465 付近）。本機で確認した範囲では:

- `infisical` CLI の user session token（`infisical user get token`）
  は `/api/v3/secrets/raw` に対し HTTP 403 `invalid token`。
- Infisical prod / dev の secret inventory に `INFISICAL_TOKEN` /
  `INFISICAL_CLIENT_*` は存在しない（name のみ確認）。
- Universal Auth の client id / secret は Cloudflare Workers Builds
  の env vars が正本（ADR-0015）であり、ローカルの平文コピーは
  発見できなかった。

B-1 / B-2 を完了するには operator が Universal Auth credential を
プロセスへ供給する必要がある。供給後の手順:

```bash
# Build Output は freeze run の成果物を .cloudflare/output/v0 に配置済み
# （本 worktree では .tmp/release-bytes/2ed45847… を symlink）
INFISICAL_TOKEN=<universal-auth-token> \
  node scripts/check-cf-secrets.mjs --execute --require-live-worker \
  | tee .tmp/cf-secrets-prod.txt
pnpm run secrets:status:check -- --observation=.tmp/cf-secrets-prod.txt
```

## v0.21.0 候補 2ed45847 固有の補足

- PR #1440（#1439 v34 モーション）+ PR #1441（#1393 v35 タイポグラフィ）
  の製品コード差分は `src/http/github-profile/`（`design.ts` /
  `bands.ts` / `motion.ts` 他）と proof スクリプトに限定され、secret・
  binding・外部 API・R2 key 空間・配信基盤に変更なし。
- B 未実施のまま release PR merge / tag / 公開へ進むことは
  `docs/release.md` step 9 の契約上できない。B-1 / B-2 完了をもって
  operator gate 全体が PASS となる。
- 最終承認ゲートとして #1393 の実画像・実動画による人間視覚受入
  （[v35-final-readme 証跡](../github-profile/v35-final-readme/README.md)）
  および PR #1432（`release-0-21-0 → main`）の正式公開
  （merge / tag / Release）は人間の明示承認待ちのまま維持する。
