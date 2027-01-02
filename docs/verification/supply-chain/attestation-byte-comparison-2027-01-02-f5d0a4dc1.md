# v0.26.11 再凍結後の照合（Phase A）

2027年1月2日、#1828 の統合後に `release-0-26-11` を再凍結した。
[実行 53272189259](https://github.com/rebuildup/my-web-2026/actions/runs/53272189259) の `Validate frozen release (Step 8)` は成功した。
対象コミットは `f5d0a4dc176bc43c6f956b006bb1b842e86bc94e`。

同じ実行の[マニフェスト](https://github.com/rebuildup/my-web-2026/actions/runs/53272189259/artifacts/18455606469)と[出力](https://github.com/rebuildup/my-web-2026/actions/runs/53272189259/artifacts/18454249700)をダウンロードし、再ビルドせずに照合した。
`artifact:attestation:check` と `artifact:bytes:check` はともに PASS。
395ファイル、31,666,904バイトが一致した。集約値は `sha256:83f0b518934373babfafa8f8b1a16efe89c55a7ae67c59c01c311f274895abfc`。
秘密値形式の検査では156ファイルで検出なし。非テキストまたはサイズ超過の239ファイルは対象外。

Step 9 では Infisical prod の4項目、凍結物の共有バインディング3項目、稼働中の Worker の最終契約が一致した。ローテーション検査も OK。本番 R2 は全230キーが許可範囲内だった。

マニフェストは未署名で、稼働中の配信物とのバイト一致を示すものではない。Phase B ではタグの指す統合コミットと、その `main` push で生成した出力を照合する。
