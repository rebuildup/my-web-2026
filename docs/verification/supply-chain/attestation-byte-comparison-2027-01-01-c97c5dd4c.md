# v0.26.11 公開前照合（Phase A）

2027-01-01 JST、[凍結実行 53102193203](https://github.com/rebuildup/my-web-2026/actions/runs/53102193203)
の `Validate frozen release (Step 8)` が成功した。対象は #1816 統合後の
`release-0-26-11` の `c97c5dd4c63e37f638179dbc88708a4eafe92128`。
この記録を追加するコミットは凍結対象に含まない。

- `artifact-attestation-c97c5dd4c63e37f638179dbc88708a4eafe92128` と
  `cf-build-output-c97c5dd4c63e37f638179dbc88708a4eafe92128` を同じ実行から取得。
  `artifact:attestation:check` と `artifact:bytes:check` はダウンロードした出力を指定して成功。
  393 ファイル、31,645,946 バイト。集約値は
  `sha256:8595ac358b13e1a68be66c23c4ca599b5ebad1d0b582638609aba21f00757c15`。
  秘密値形式の検査は対象 154 ファイルで検出なし。非テキスト・サイズ超過の 239 ファイルは対象外。
- Step 9 は同じ凍結物のバインディング、Infisical prod、稼働 Worker の `final` 契約で一致。
  必須 5 項目はすべて `MATCH`。期限超過・不一致は 0、参考通知は 5。
  本番 R2 の読み取り監査は全 230 キーが許可範囲内。

マニフェストは未署名。この結果はタグ、本番配備バイト、公開承認を証明しない。
タグ作成時には main の該当 push 実行で Phase B を別に行う。
