# v0.26.8 配信成果物の照合

| 検査 | GitHub Actions | 対象コミット | 証明書検査 | バイト検査 |
| --- | --- | --- | --- | --- |
| Phase A | [release-0-26-8 の手動実行](https://github.com/rebuildup/my-web-2026/actions/runs/52763957737) | `2753bc4d313b7c539a2b15c68b7175d4728f634b` | PASS | PASS |
| Phase B | [main への統合](https://github.com/rebuildup/my-web-2026/actions/runs/52767934715) | `0709c310eb65ecfb527a9000730e5f2f80d14384` | PASS | PASS |

各実行の `artifact-attestation-<SHA>` と `cf-build-output-<SHA>` を取得し、`artifact:attestation:check` と `artifact:bytes:check` で検証した。Phase B は `--release-tag=v0.26.8` を指定した。両方とも393ファイル、31,646,062バイト、集約 SHA-256 は `86d9ef729f6a329848f767336277ce539530543cbd3a20589cc1d927de1287a7`。ディレクトリの再帰比較でも差分なし。照合対象はCIの生成物であり、Cloudflareで別途ビルドしたバイトの同一性を示すものではない。

[正式リリース](https://github.com/rebuildup/my-web-2026/releases/tag/v0.26.8) の添付ファイルは以下の SHA-256 に一致した。

- Phase B の `artifact-attestation.json`: `1ed800afb691af9c3ed31b81838f5b020e5e5b4e0104cd4a8b00e639f9a2e07d`
- 902コンポーネントの `sbom.cdx.json`: `c7fe75fd470a7acf2698d9642f19c165f36841b27158a57866302aebaf0f6c1f`
