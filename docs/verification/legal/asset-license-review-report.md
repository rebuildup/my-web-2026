# 資産の権利 / 出典 / ライセンス検証 — 記録

- 判定: **FAIL** / 記録: `quality/signoff//assetLicenseInventory.json` / 監査対象ファイル: 240
- 資産記録 20 件（根拠を確認済み 15 / 未レビュー 2 / 提供者条件 1 / 記録が矛盾 2）
- 記録済みファイル 239 / 未記録 1 / findings 12（error 3 / warn 4 / info 5）

| 判定 | 記録 id | 種別 | 対象ファイル | 由来 | 公開状態 |
| --- | --- | --- | --- | --- | --- |
| reviewed | `web-app-icons` | image | 9 | repository-generated | published |
| reviewed | `web-favicon` | image | 1 | repository-authored | published |
| reviewed | `web-app-manifest` | config | 1 | repository-authored | published |
| reviewed | `static-asset-headers` | config | 1 | repository-authored | published |
| reviewed | `image-cls-fixtures` | image | 2 | repository-generated | published |
| reviewed | `og-fallback-card` | image | 1 | repository-generated | published |
| reviewed | `share-procon2026-guide` | artwork | 1 | repository-authored | published |
| reviewed | `share-procon2026-fonts-noto-sans-jp` | font | 49 | third-party-bundled | published |
| reviewed | `share-procon2026-fonts-material-symbols` | font | 1 | third-party-bundled | published |
| unreviewed | `share-procon2026-pdfs` | document | 6 | unknown-provenance | published |
| unreviewed | `share-procon2026-images` | image | 35 | unknown-provenance | published |
| inconsistent | `pet-melty-sprites` | artwork | 8 | repository-authored | published |
| reviewed | `web-fonts-selfhosted` | font | 25 | third-party-bundled | published |
| provider-terms | `tool-webfont-typekit` | font | 0 | third-party-referenced | published |
| reviewed | `tool-preview-screens` | image | 15 | repository-generated | published |
| inconsistent | `github-profile-works` | image | 5 | repository-generated | published |
| reviewed | `github-profile-skills` | image | 76 | third-party-bundled | published |
| reviewed | `github-profile-reel` | image | 1 | repository-generated | published |
| reviewed | `github-profile-showcase` | image | 1 | repository-generated | published |
| reviewed | `github-profile-showcase-light` | image | 1 | repository-generated | published |

## findings

- **L017** (info) `share-procon2026-pdfs` — 検証方法が未検証です。権利・出典・ライセンスの証拠はこのリポジトリにありません（未レビューとして扱います）。
  - remedy: 証拠が揃うまで未レビューとして公開し、公開面上にその状態を表示する。
- **L018** (info) `share-procon2026-pdfs` — 第三者を同梱しているのにライセンスが記録されていません（NOASSERTION・未レビューとして扱います）。
  - remedy: ライセンス表記を同梱すると、レビュー済みとして扱えます。
- **L017** (info) `share-procon2026-images` — 検証方法が未検証です。権利・出典・ライセンスの証拠はこのリポジトリにありません（未レビューとして扱います）。
  - remedy: 証拠が揃うまで未レビューとして公開し、公開面上にその状態を表示する。
- **L018** (info) `share-procon2026-images` — 第三者を同梱しているのにライセンスが記録されていません（NOASSERTION・未レビューとして扱います）。
  - remedy: ライセンス表記を同梱すると、レビュー済みとして扱えます。
- **L005** (error) `pet-melty-sprites` — "docs/verification/legal/pet-melty-rights-review.md" の内容が記録した sha256 と一致しません（レビュー後に変更された）。
  - remedy: 変更内容を確認してレビューし直し、記録を更新する。
- **L010** (warn) `pet-melty-sprites` — 記録がリポジトリ自身の事実と矛盾しているにもかかわらず、このリポジトリでは公開中と宣言されています。
  - remedy: 矛盾を解く（根拠を直す / 取り下げのどちらかを記録する）。公開の可否は owner の決定であり、矛盾は矛盾のまま記録する。
- **L011** (info) `tool-webfont-typekit` — コピーを配布していないため、このリポジトリ側では公開を妨げる条件は確認されていません。
  - remedy: 提供側の条件変更時に、この記録をレビューし直す。
- **L004** (error) `github-profile-works` — 根拠として宣言したファイル "src/http/github-profile/works/works.json" がリポジトリに存在しません。
  - remedy: パスを修正するか、根拠として宣言し直す。
- **L010** (warn) `github-profile-works` — 記録がリポジトリ自身の事実と矛盾しているにもかかわらず、このリポジトリでは公開中と宣言されています。
  - remedy: 矛盾を解く（根拠を直す / 取り下げのどちらかを記録する）。公開の可否は owner の決定であり、矛盾は矛盾のまま記録する。
- **L019** (warn) `share-procon2026-pdfs` — 未レビューの資産が公開されています（owner の公開決定の対象外です）。
  - remedy: 公開面にはこの状態を表示する（ADR-0019 §2.5）。owner が公開を許可した記録に追加するか、記録の根拠を揃える。
- **L019** (warn) `share-procon2026-images` — 未レビューの資産が公開されています（owner の公開決定の対象外です）。
  - remedy: 公開面にはこの状態を表示する（ADR-0019 §2.5）。owner が公開を許可した記録に追加するか、記録の根拠を揃える。
- **L001** (error) `public/fonts.css` — 監査対象のファイルに資産記録がありません（権利記録がないまま配布されます）。
  - remedy: 資産記録を追加するか、監査対象から外す判断を記録する。
