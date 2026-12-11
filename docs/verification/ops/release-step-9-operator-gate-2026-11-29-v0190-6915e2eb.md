# release step 9（operator ゲート）実行記録 — v0.19.0 候補 6915e2eb

- 対象: release ブランチ `release-0-19-0` の freeze 対象 commit
  `6915e2eb`（PR #1366 merge 後の head = 最終候補。cut `89293b8b` +
  #1359 モーション `233df330` + #1331 動的 surface 事前生成
  `a0fdf6d0` + #1314 残 surface 視覚改善 `6915e2eb` を全て含む）
- 状態: **実施済み**。agent が operator 権限のある環境
  （本機の Infisical CLI 認証済みセッション）で実行した。
- 手順の正本: [`docs/release.md`](../../release.md) step 9、
  [`docs/runbook/data/r2-media-key-set-audit.md`](../../runbook/data/r2-media-key-set-audit.md)、
  [`docs/runbook/secrets/rotation-status.md`](../../runbook/secrets/rotation-status.md)
- 先行記録: [v0.18.1 fbfeb433](./release-step-9-operator-gate-2026-11-29-v0181-fbfeb433.md)、
  [v0.18.0 a5863f74](./release-step-9-operator-gate-2026-11-29-v0180-a5863f74.md)

**値は一切出力・記録していない**（status-only 契約、AGENTS.md §4）。

## 実行結果サマリ

| 半分 | 検査 | verdict | 状態 |
| --- | --- | --- | --- |
| A | R2 key-set audit（production read-only） | `OK` | **PASS** |
| B-1 | Infisical prod 契約観測 + live Worker（`check-cf-secrets --execute --require-live-worker`） | `all checks OK`（Tier 3 live Worker 含む） | **PASS** |
| B-2 | secret 名 parity 分類（`secrets:status:check --observation`） | `OK`（drift_failures=0 / overdue=0 / advisory=5） | **PASS** |
| freeze | CI run [46241538495](https://github.com/rebuildup/my-web-2026/actions/runs/46241538495) `workflow_dispatch` @ `6915e2eb` | （Phase A 記録を参照） | **PASS** |

## A. R2 key-set audit

```text
[r2-key-set] verdict=OK
[r2-key-set] reason=-
[r2-key-set] keys_total=163 keys_inside_allowlist=163 keys_outside_allowlist=0
[r2-key-set] allowlist_prefixes=3 prefix_source=src/cloudflare/media/visibility.ts
[r2-key-set] pages_walked=1 enumeration=complete
[r2-key-set] diff=none
```

exit 0。keys_total=163 は v0.18.1 と同一。`allowlist_prefixes` が
2→3 に増加 — #1331 が `PUBLIC_MEDIA_PREFIXES` に
`github-profile-rendered/` を追加したため（producer と同時
レビューの規約どおり `media-visibility.ts` と同一 commit で
変更）。production bucket にはまだ rendered object が存在しない
（初回 ingest は deploy 後の sync で発生）が、allowlist 側の
拡張は既存 key の違反を生まない。

## B-1 / B-3. Infisical 契約観測 + live Worker

```text
[OK] Infisical runtime contract (4-name)
  extra:   CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_D1_API_TOKEN, CLOUDFLARE_R2_API_TOKEN, RELEASE_SMOKE_ADMIN_EMAIL, RELEASE_SMOKE_ADMIN_PASSWORD
[OK] Build Output binding contract (shared runtime, exact 3-name)
[check-cf-secrets] live Worker matches the "final" contract (auto-detected)
[OK] Cloudflare Worker (live) final contract
[execute] all checks OK
```

Tier 3（live Worker binding 観測）まで実施 — v0.18.1 と同じ
`final contract` 一致。transcript は `.tmp/cf-secrets-prod-6915e2eb.txt`
（status-only、値なし）。

## B-2. secret 名 parity 分類

```text
[secret-status] verdict=OK reason=-
[secret-status] counts rows=11 required=5 audit_only=1 drift_failures=0 overdue=0 advisory=5
```

v0.18.1 と同一の advisory=5（`UNEXPECTED` の運用 secret 5 件は契約外だが
既知・記録済み）。

## 実行上の注記（再現性のための記録）

- `CLOUDFLARE_API_TOKEN` は dev env `/`、`CLOUDFLARE_R2_API_TOKEN` は
  prod env `/` から `infisical secrets get --plain` で取得。
  今回は `INFISICAL_TOKEN`（user session）認証のため
  `--projectId=89cda9cb-…`（`.infisical.json` の workspaceId）を
  明示する必要があった（machine identity 用の要件が user token にも
  適用される CLI 0.45.14 の挙動）。
- `pnpm run infisical:check:cf` / `secrets:status:check` は pnpm 12 で
  `--` 区切りをそのまま渡すため付けない（v0.18.1 と同じ注記）。
- `INFISICAL_TOKEN` は `infisical user get token` の `Token:` 行から
  `awk '/^Token: /{print $2}'` で抽出。secret 値の取得は
  `INFISICAL_TOKEN` の export **前**に行う制約は v0.16.0〜v0.18.1 と同じ。
- exec 経由の環境変数はコマンドを跨いで保持されないため、
  token 取得と gate 実行は同一コマンド内で完結させた。
- local disk が 99%（残 7.7GiB）まで逼迫していたが、artifact
  download（約 35MB）と照合は完了。他セッションの worktree・
  `.tmp` には触れていない。

## v0.19.0 固有の補足（最終候補 6915e2eb 時点）

- runtime secret / binding / migration / wrangler 設定に差分なし
- #1331 は R2 `MEDIA` bucket への書き込み経路を追加するが、
  binding（`env.MEDIA`）自体は既存のまま。新 prefix
  `github-profile-rendered/` は `PUBLIC_MEDIA_PREFIXES` と同一
  commit でレビュー済み（allowlist 2→3、上記 A の実測どおり）
- #1359（SVG 内 CSS アニメーション）・#1314（SVG 描画変更）は
  いずれも Worker コードと生成 SVG のみで、secret・binding・
  外部 API 呼出の契約面に変更を持ち込まない
- 事前生成 SVG は ingest 時に生成され、GET は保存 bytes を
  優先して返す。ただし保存物がない場合・`?grid=1` の場合・
  presence の `fresh-until` 期限切れの場合は GET が live render
  に切り替わる（cache miss でも描画処理は走り得る）。
  deploy 直後に旧 renderer の保存物が残り得る点は同じで、
  `fresh-until`（presence のみ）と次回 ingest で自然に更新される
  設計（`docs/domain/github-profile-data.md` §7.2）。
