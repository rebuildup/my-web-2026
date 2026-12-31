# v0.26.11 公開候補の照合（Phase A）

2027-01-01 JST、[PR #1815](https://github.com/rebuildup/my-web-2026/pull/1815) の凍結対象
`29b47f37edc539c20e7e5e88dcde4254a56f6cff` を検証した。
[実行 52995202163](https://github.com/rebuildup/my-web-2026/actions/runs/52995202163)
は `release-0-26-11` の `workflow_dispatch` で、`Validate frozen release (Step 8)` が成功した。
本記録は凍結後の文書のみの変更。タグは未作成で、本番配備バイトは判定対象外。

## 取得物と判定

- `artifact-attestation-29b47f37edc539c20e7e5e88dcde4254a56f6cff`：
  `pnpm run artifact:attestation:check` **PASS**。ソース、バージョン、ロックファイルとビルドの記録が一致。
- `cf-build-output-29b47f37edc539c20e7e5e88dcde4254a56f6cff`：
  `pnpm run artifact:bytes:check` **PASS**。393ファイル、31,660,812バイト。
  集約値 `sha256:7d32ace2b7e114941934d9172a8d4bc96e8bb4b12252e0dc90e6561dcb0dffa7`。
  検査対象154ファイルに秘密値形式の検出なし。撮影端末への転送後にも同じ結果を確認した。
- [独立目視記録](https://github.com/rebuildup/my-web-2026/tree/645623083/docs/verification/release-0-26-11-candidate)：
  **表示PASS**。隔離D1と凍結成果物を使用した。操作画像、実データの再利用範囲、外部サービスの未検証範囲は対象別の記録を参照。

## 運用環境（Step 9）

- `r2:media:audit`：本番の230件すべてが許可範囲内。列挙完了、差分なし。
- `infisical:check:cf --execute --require-live-worker --environment=prod`：
  Infisical、凍結成果物のバインディング、稼働中のWorkerの契約が一致。
- `secrets:status:check`：同じ照合のステータス出力を使用し、必須5項目が `MATCH`、判定 `OK`。
