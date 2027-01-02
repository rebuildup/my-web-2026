# v0.26.11 再凍結後の照合（Phase A）

2027-01-01 JST、[実行 53003934605](https://github.com/rebuildup/my-web-2026/actions/runs/53003934605)
で `release-0-26-11` の `e83fa2c3e89c4f4a02526289b6d1f97c8e4270ce` を再凍結した。
`workflow_dispatch` の Step 8 は成功。`29b47f37e` に代わる公開候補であり、タグは未作成。

- `artifact-attestation-e83fa2c3e89c4f4a02526289b6d1f97c8e4270ce`：
  `artifact:attestation:check` **PASS**。ソースと記録が一致した。
- `cf-build-output-e83fa2c3e89c4f4a02526289b6d1f97c8e4270ce`：
  `artifact:bytes:check` **PASS**。393ファイル、31,660,609バイト。
  集約値 `sha256:ea7499a71338af21d0f4694439ff4754ddef6028499ee455faefe63d2e90f303`。
  撮影端末でも同一。検査対象154ファイルに秘密値形式の検出なし。本番配備バイトは対象外。
- Step 9：新しい成果物とInfisical、稼働Workerの照合に成功。必須5項目は `MATCH`。
  R2参照・許可範囲に変更がないため、[同日の監査](attestation-byte-comparison-2027-01-01-29b47f37e.md)を継承した。

初回凍結からの実装差分は反応の説明を情報ボタンの直上に収める変更に限る。
[5面の再撮影と座標](https://github.com/rebuildup/my-web-2026/tree/b3a44bf66/docs/verification/release-0-26-11-candidate/e83fa2c3e)
で、320・390・820・1280pxの表示と離脱後の非表示を確認した。判定は **PASS**。
他の画面にはこの説明を表示する要素がなく、初回の目視記録を継承する。
