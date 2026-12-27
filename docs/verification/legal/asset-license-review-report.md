# 資産の権利 / 出典 / ライセンス検証 — 記録

- 判定: **WARN** / 記録: `quality/licensing/license-inventory.json` / 監査対象ファイル: 246
- 資産記録 23 件（根拠を確認済み 20 / 未レビュー 2 / 提供者条件 1 / 記録が矛盾 0）
- 記録済みファイル 246 / 未記録 0 / findings 7（error 0 / warn 2 / info 5）

| 判定 | 記録 id | 種別 | 対象ファイル | 由来 | 公開状態 |
| --- | --- | --- | --- | --- | --- |
| reviewed | `web-app-icons` | image | 9 | repository-generated | published |
| reviewed | `web-favicon` | image | 1 | repository-authored | published |
| reviewed | `custom-cursor` | image | 1 | repository-authored | published |
| reviewed | `web-app-manifest` | config | 1 | repository-authored | published |
| reviewed | `muse-oauth-client-metadata` | config | 1 | repository-authored | published |
| reviewed | `static-asset-headers` | config | 1 | repository-authored | published |
| reviewed | `image-cls-fixtures` | image | 2 | repository-generated | published |
| reviewed | `og-fallback-card` | image | 1 | repository-generated | published |
| reviewed | `share-procon2026-guide` | artwork | 1 | repository-authored | published |
| reviewed | `share-procon2026-fonts-noto-sans-jp` | font | 49 | third-party-bundled | published |
| reviewed | `share-procon2026-fonts-material-symbols` | font | 1 | third-party-bundled | published |
| unreviewed | `share-procon2026-pdfs` | document | 6 | unknown-provenance | published |
| unreviewed | `share-procon2026-images` | image | 35 | unknown-provenance | published |
| reviewed | `pet-melty-sprites` | artwork | 8 | repository-authored | published |
| reviewed | `web-fonts-selfhosted` | font | 26 | third-party-bundled | published |
| provider-terms | `tool-webfont-typekit` | font | 0 | third-party-referenced | published |
| reviewed | `tool-preview-screens` | image | 15 | repository-generated | published |
| reviewed | `github-profile-works` | image | 5 | repository-generated | published |
| reviewed | `github-profile-skills` | image | 76 | third-party-bundled | published |
| reviewed | `github-profile-reel` | image | 1 | repository-generated | published |
| reviewed | `github-profile-showcase` | image | 1 | repository-generated | published |
| reviewed | `github-profile-showcase-light` | image | 1 | repository-generated | published |
| reviewed | `github-profile-stack` | image | 4 | third-party-bundled | published |

## findings

- **L017** (info) `share-procon2026-pdfs` — 検証方法が未検証です。権利・出典・ライセンスの証拠はこのリポジトリにありません（未レビューとして扱います）。
  - remedy: 証拠が揃うまで未レビューとして公開し、公開面上にその状態を表示する。
- **L018** (info) `share-procon2026-pdfs` — 第三者を同梱しているのにライセンスが記録されていません（NOASSERTION・未レビューとして扱います）。
  - remedy: ライセンス表記を同梱すると、レビュー済みとして扱えます。
- **L017** (info) `share-procon2026-images` — 検証方法が未検証です。権利・出典・ライセンスの証拠はこのリポジトリにありません（未レビューとして扱います）。
  - remedy: 証拠が揃うまで未レビューとして公開し、公開面上にその状態を表示する。
- **L018** (info) `share-procon2026-images` — 第三者を同梱しているのにライセンスが記録されていません（NOASSERTION・未レビューとして扱います）。
  - remedy: ライセンス表記を同梱すると、レビュー済みとして扱えます。
- **L011** (info) `tool-webfont-typekit` — コピーを配布していないため、このリポジトリ側では公開を妨げる条件は確認されていません。
  - remedy: 提供側の条件変更時に、この記録をレビューし直す。
- **L019** (warn) `share-procon2026-pdfs` — 未レビューの資産が公開されています（owner の公開決定の対象外です）。
  - remedy: 公開面にはこの状態を表示する（ADR-0019 §2.5）。owner が公開を許可した記録に追加するか、記録の根拠を揃える。
- **L019** (warn) `share-procon2026-images` — 未レビューの資産が公開されています（owner の公開決定の対象外です）。
  - remedy: 公開面にはこの状態を表示する（ADR-0019 §2.5）。owner が公開を許可した記録に追加するか、記録の根拠を揃える。
