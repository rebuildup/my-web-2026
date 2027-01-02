# v0.26.11 公開前照合（Phase A）

2027年1月2日、[凍結実行 53259939448](https://github.com/rebuildup/my-web-2026/actions/runs/53259939448) の `Validate frozen release (Step 8)` が成功した。
対象は #1821 の統合コミット `a1354fa5f2b9f773edcbecd1e58fba7636466c89`。

同じ実行から `artifact-attestation-a1354fa5f2b9f773edcbecd1e58fba7636466c89` と
`cf-build-output-a1354fa5f2b9f773edcbecd1e58fba7636466c89` を取得した。
`artifact:attestation:check` と `artifact:bytes:check` はともに PASS。
395ファイル、31,667,258バイトが一致した。集約値は
`sha256:6ccd58c2b8ea440dd9cc7521930beba4a6cffce10b5b17ef3cd5b46f75f093b5`。
秘密値形式の検査では156ファイルで検出なし。非テキストまたはサイズ超過の239ファイルは検査対象外。

Step 9 では Infisical prod、凍結物のバインディング、稼働中の Worker の `final` 契約が一致した。
契約外の環境変数に関する参考通知は5件。本番 R2 の全230キーが許可範囲内だった。

マニフェストは未署名。タグ作成後、対象コミットの main push 実行で Phase B を別途行う。
