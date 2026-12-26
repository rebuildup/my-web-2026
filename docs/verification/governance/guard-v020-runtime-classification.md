# guard v0.2.0 実行環境の同定と違反の再分類 (Issue #1633)

> 監督再判定（2026-12-24 JST）の指示に従い、報告されていた
> 「1028 errors (PORT 899 / DOC 129)」を**独立に再計測**し、
> ① 実際に呼ばれる executable の identity、
> ② 同一 tree 上での複数 version の比較、
> ③ ADR slug / 非 root README / root 重複 / portability の**対照 fixture**、
> を実 binary で突き合わせた記録である。
> 違反を命名変更や一括免除で減らした事実はない。**測った値だけ**を載せる。
>
> 測定時刻: 2026-12-23T18:20–18:45Z / 測定 tree:
> `release-0-26-3` 系 worktree と共有 checkout（branch `main`、tracked 5853 files）。

## 1. 実行環境の同定

| 項目 | 実測値 |
| --- | --- |
| 正規 release | `v0.2.0`（published 2026-12-23T12:03:37Z） |
| tag → commit | `05c7eadea4e2912d4b987731ee8e7d0698387f79` |
| 配布 asset `guard-0.2.0-x86_64-unknown-linux-gnu.tar.gz` | sha256 `1b5dfe73634539c4c5d0924574944665ddf3743c92f18fdbda32a74d2546e41f` |
| 同 tarball を展開した `guard` binary | sha256 `98cee0f7a79128f6fff71e9634df8e4f39ef0294fb7c0d06298e28863ab4db44` |
| mise install `…/installs/github-rebuildup-guard/0.2.0/guard` | sha256 `98cee0f7…4db44`（**配布物と bit 一致**） |
| `guard --version`（0.2.0/0.1.6/0.1.4） | `guard 0.2.0` / `guard 0.1.6` / `guard 0.1.4` |
| 0.1.6 binary sha256 | `995f7655cf184ba282ef7f10dff893638f2ae82d7729e10006e11fac3b6ec224` |
| 0.1.4 binary sha256 | `00017cd22d9db9c67a8def7a790f221ff4e9151686d03455b4d98f76893f7e61` |

**結論（packaging defect ではない）**: 配布 tarball の digest は公開 asset の
digest と一致し、そこから展開した binary は install 済み binary と bit 一致
した。tagged source と release artifact の挙動差を示す証拠は得られていない。
差は **binary の version 間**（§2）にある。

### 1.1 実際に呼ばれる executable と、それが定まらない原因

- hook は `core.hooksPath=/home/basic/.config/guard/hooks` の shim で、
  `pre-commit` のときだけ `guard check` を実行する（`GUARD_BIN` 既定は `guard`）。
- 素の login shell と `mise which guard` はどちらも
  `…/github-rebuildup-guard/0.1.4/guard` を返す。理由は
  `~/.config/mise/config.toml` の `[tools."github:rebuildup/guard"] version = "0.1.4"`。
- 同 file の mtime は測定時 `2026-12-24T03:01:14+09:00` で、
  `config.toml.pc-setup-backup-*` が 1 時間おきに残っている。**pc-setup の同期が
  pin を 0.1.4 に書き戻す**ため、0.2.0 へ上げても次の同期で戻る。
  これが「実行環境の不整合」の実体であり、恒久修正は pc-setup 側の pin
  （`rebuildup/pc-setup#421` / `#451`）に属する。本 repository は pin を所有しない。
- 本 repository の作業では、commit / push の間だけ
  `PATH="…/installs/github-rebuildup-guard/0.2.0:$PATH"` を前置して
  **同じ tree を正規 v0.2.0 で判定**した（規則の免除ではなく実行 binary の固定）。

### 1.2 rules provenance

| 項目 | 実測値 |
| --- | --- |
| rule root 1 | `~/.config/guard/rules/common-generations/v0.20.1-c483f1662cf1` |
| 同 provenance | `aude-skills` `v0.20.1` / commit `73b28b946ac59269363df1d1716f982e2b8a8e41` / `rules_sha256 c483f166…f58d3` / 19 files |
| rule root 2 | `/home/basic/.dotfiles/rules`（**個人 rule 集合**） |
| required | 上記 generation（min 19 rules） |
| catalog | 21 rules |
| cache | `.git/guard/conformance-v1.json`（13 rules / 2 snapshots） |

`personal/structure/file-limit` は rule root 2 由来であり、required catalog
（19–21 rules）には含まれない。個人 rule が常時有効になっている点は
本 repository の設定ではなく machine 側の状態である。

## 1.3 どの tree を測ったか、そして差の正体

`main` tree の **861** と `release-0-26-3` 系 candidate tree の **16** は同じ測定では
ない。差の正体を 3 通りで確かめた。

| 測定点 | 結果 |
| --- | --- |
| 共有 checkout（`main`、`.config/evidence-roots.json` なし） | 861（PORT 60 / MEDIA 761 / SEC-003 16 / SEC-002 11 / SOT 11 / DOC-001 1 / file-limit 1） |
| linked worktree（candidate、`--root .`） | 16（すべて `AG-SEC-003`） |
| **別の primary checkout**（`git clone --shared` で同 commit を checkout） | 16（上と同一） |

primary checkout でも 16 だったので、**worktree 固有の取りこぼしではない**。
（一度その説を立てて upstream へ起票したが、別 primary checkout の実測で反証し、
`rebuildup/guard#178` は同日中に誤りとして retract・close した。）

差の実体は candidate tree が持つ **`.config/evidence-roots.json`** と
**`.config/evidence-manifests/*.json`** である。前者は `docs/verification/` と
`docs/migration/` を evidence root として宣言し、後者は root ごとに **file と blob OID を
1 件ずつ固定**している（schema v2、生成は `scripts/check/repo/evidence-manifest.mjs`）。
実測した挙動:

- 一覧に載っている 56 file は macOS user path を含んだまま **受理**される。
- 一覧に載っていない file は同じ文字列で **検出**される（`docs/verification/governance/`
  に probe を 1 件置いて確認、そのとき合計は 17 件になった）。
- `main` tree は同 file 群を持つのに `.config/evidence-roots.json` を持たないため 60 件出る。

つまり候補の PORT 0 は「消えた」のではなく **宣言された per-file 例外**である。
件数（56 file）と生成器、pin の粒度をここに明示する。prefix 一括免除ではなく、
file ごとに内容 hash を固定する仕組みだが、**例外であることに変わりはない**ので
owner の判断材料として数を残す。`AG-SOT-001` は candidate で 0 であり、これは
例外ではなく実修正（`181f1a315`）である。

> **2026-12-24 追記（Issue #1622）。** 上の 56 file は agy review の run JSON と
> capture report で、いずれも一回限りの実行記録だった。本追記の時点でその run JSON
> を削除し、`docs/verification/` を evidence root から外した。現在 `.config/evidence-roots.json`
> が宣言する root は `docs/migration/` のみで、manifest は `.config/evidence-migration.json`
> 1 枚である。つまり `PORT` の per-file 例外は「消えた」のではなく、例外を必要と
> していた file 自体が tree から無くなった。

## 2. 同一 tree・同一 flag での version 比較

共有 checkout（branch `main`）で `guard check --no-cache --all --format json`。

| version | 合計 | 内訳 |
| --- | --- | --- |
| 0.1.4 | **1832** | PORT 796 / MEDIA 761 / DOC-002 128 / SEC-003 78 / TEST-001 44 / SOT-001 11 / SEC-002 11 / file-limit 1 / DOC-001 1 / DEP-001 1 |
| 0.1.6 | **861** | MEDIA 761 / PORT 60 / SEC-003 16 / SOT-001 11 / SEC-002 11 / file-limit 1 / DOC-001 1 |
| 0.2.0 | **861** | 0.1.6 と**同一 histogram**（差 0） |

したがって報告値 `1028 errors`（PORT 899 / DOC 129）は **0.1.4 の出力**であり、
v0.1.6→v0.2.0 は本 tree に対して同じ判定をする。0.1.4 の PORT 796 / DOC-002
128 / TEST-001 44 は v0.1.6 以降で解消している（§3 の fixture で機序を確認）。

## 3. 対照 fixture（実 binary で実行）

`<repo>/.tmp/guard1633/fix` に最小 git repo を作り、`git add` 後に
`guard check --no-cache --all` を 3 binary で実行した。

| case | 内容 | 0.1.4 | 0.1.6 | 0.2.0 |
| --- | --- | --- | --- | --- |
| slug 付き ADR | `docs/adr/ADR-9999-sample-title.md` | **violation** | 適合 | 適合 |
| underscore ADR | `docs/adr/ADR-9998_Sample_Title.md` | violation | violation | violation |
| 非 root README（内容が独立） | `docs/notes2/README.md` | **violation** | 適合 | 適合 |
| 非 root README（root と内容一致） | `docs/notes/README.md` | violation | violation | violation |
| POSIX home 絶対 path | `"/home/basic/work/my-web-2026/.tmp/x"` | violation | violation | violation |
| macOS / Windows / UNC / root 相対 Web URL | `C:\Users\basic\work`, `//server/share/path`, `/media/hero.webp`, `https://rebuildup.dev/media/hero.webp` | 適合 | 適合 | 適合 |

読み取れること:

1. **ADR slug**。現行の正規形は `ADR-<number>[-<slug>].md` であり、slug 付きは
   適合する。0.1.4 だけが slug 付きを違反にしていた。報告の「29 件の ADR slug」
   は **0.1.4 の誤検出**であり、真の違反ではない（0.2.0 の本 tree で DOC-002 は 0 件）。
2. **非 root README**。独立内容の README は 0.1.6 以降で適合し、違反になるのは
   root `README.md` と**内容が一致**する場合だけである。報告の「99 件の非 root
   README」も 0.1.4 の誤検出で、0.2.0 の本 tree では 0 件。
3. **portability**。絶対 path の検出は 3 binary で同じ。`C:\` / UNC /
   root 相対 Web URL はどれも検出されない。**0.1.4 固有の誤検出**は「repo 相対
   path の `/home/`」で、次節のとおりである。

## 4. guard#177 の症状を実測で切り分ける

0.1.4 の PORT 796 のうち **737 件**は `POSIX home directory path` で、実際の
一致行は絶対 path ではない:

- `browser/a11y/keyboard-navigation.spec.ts:568` → `` `src/home/reactions/widget.tsx` ``
- `browser/a11y/storybook-manifest.ts:225` → `file: 'src/home/access/tiles.stories.tsx'`
- `docs/verification/content/publication-surface.snapshot.json:869` → `"src/home/chrome/mark.tsx"`
- `migrations/0004_emoji_catalog.sql:5` → `` `src/home/reactions/emoji-catalog.ts` ``

つまり **repo 相対 path に含まれる `/home/`** を機械固有 path と読み違えていた。
これは 0.1.6 以降で消えており、本 tree での PORT は 60 件に落ちる。

残る 60 件は真の検出である:

| 区分 | 件数 | 対象 | 判定 |
| --- | --- | --- | --- |
| macOS `/Users/<user>/…` | 59（46 file） | `docs/verification/github-profile/v10・v11/agy-review-*.json`（`workdir`）、`docs/migration/portfolio-2025/inventory.json`（`path`） | **真の違反**（個人環境 state が tracked file に残っている） |
| POSIX `/home/<user>/…` | 1 | `migrations/0007_portfolio.sql:6`（2025 側 inventory の実 path を説明するコメント） | **真の違反**（同上。ただし migration は履歴記録であり、扱いは履歴記録の規則に従う） |

prefix 一括免除は行っていない。`/home/` の 737 件が消えたのは binary 側の修正
（0.1.6）によるもので、規則文の改変ではない。

## 5. 現 tree の 861 件の分類と所有者

| rule | 件数 | 実体 | 所有者 |
| --- | --- | --- | --- |
| `AG-MEDIA-001` | 761 | `docs/verification/**/*.png` 等。規則自身が `.config/media-exceptions.json` の per-file 例外を認めている | 既に `release-0-26-3` 側で 712 件の per-file 例外（5 理由カテゴリ）を commit `3758db2db` で宣言済み。branch tree では 0 件 |
| `AG-PORT-001` | 60 | 上表の真の機械 path | #1622（証跡と仕様の分離）で Redact |
| `AG-SEC-003` | 16（warning） | `dangerouslySetInnerHTML`（GA mount / Breadcrumbs / structured-data）、`http://`（sitemap） | 規則文自身が「意図的なら作業継続」と定める inspect 項目 |
| `AG-SOT-001` | 11 | `AGENTS.md` と `docs/runbook/**` の壊れた anchor（例 `quality/profile.yaml#r2_media_key_set_audit`） | **真の違反**。#1622（docs 再編）で解消 |
| `AG-SEC-002` | 11 | `scripts/**/*.test.mjs` の**偽 credential fixture**（private key header / AWS key ID / npm token / GH token） | 偽値 fixture。真の secret ではない（値は出力されない） |
| `AG-DOC-001` | 1 | `AGENTS.md` の hand-maintained file-index | #1622（root contract の短縮） |
| `personal/structure/file-limit` | 1 | `src/editorial/primitives/blocks/` 直接 14 file（上限 10） | #1623（layout 再配置）。ただし個人 rule root 由来 |

`AG-CI-002` は `quality-profile.yaml` を探すが、本 repository の正本は
`quality/profile.yaml` であり **NOT_RUN** になる（diagnostic 4 件のうち 1 件）。
これは #1621（scripts・quality の汎用分類の解体）で扱う契約名の差である。

## 6. `.guard/baseline.json` の provenance 不整合

`git ls-files` 上の `.guard/baseline.json` は 64 entry / 2 rule id
（`rules/code/identifier-case-ts`, `rules/code/registered-abbreviations-ts`）を持つ。
しかし現行 catalog のどの rule もこの id を出力しないため、861 件との一致は
**0 件**（rule id 一致 0、rule+path 一致 0）だった。つまり baseline は現在
**何も抑制していない**。`--emit-baseline` による再生成や baseline への追加は
行っていない（禁止手順）。

## 7. `.config/media-exceptions.json` の実体（隠していない）

`release-0-26-3` 系 tree の同 file は **712 entry / 5 理由カテゴリ**で、
`docs/verification/**` の証跡 PNG について「再エンコードすると記録の byte 来歴が
壊れる」旨を per-file で書いている（commit `3758db2db`）。規則が認める手段だが、
件数が多いため**ここに明示**する。5 カテゴリの文言を増やして件数を分散させる
操作はしていない（カテゴリ数は理由の種類数であって file 数ではない）。

## 8. 未解決（この記録で閉じないもの）

- pin の書き戻しは pc-setup 側（machine 設定）。本 repository からは固定できない。
- `guard#177` の root 相対 Web URL 誤検出は、本 tree の形では 0.1.6 以降で
  再現しない。再現形が別にあるなら上流へ最小再現を追加する必要がある。
- `AG-MEDIA-001` の 761 件は `main` では未例外のまま。`release-0-26-3` が
  landing して初めて branch tree の状態が `main` に移る。
- 個人 rule root（`~/.dotfiles/rules`）が常時有効な点は machine 側の設定。

## 9. 再現手順

```sh
G2=~/.local/share/mise/installs/github-rebuildup-guard/0.2.0/guard
$G2 check --no-cache --all --format json > /tmp/guard.json   # 861
PATH="$(dirname $G2):$PATH" git commit …                     # 正規 hook を 0.2.0 で実行
```

fixture（§3）は `.tmp/guard1633/fix`（`git init` 済みの最小 repo）で、
同じ 3 行を `--all` で実行すれば再現する。
