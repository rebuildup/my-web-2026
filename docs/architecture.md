# Architecture

> 現在の source ownership を 1 ページで示す。判断理由は
> `docs/adr/`、実装詳細は source を参照する。

## Source ownership

my-web-2026 は 1 Worker / 1 repository の deployment monolith だが、
source は固定 layer や file type ではなく **obligation** で境界を作る。

obligation は、同じ規則・判断権限・ライフサイクルに支配される仕事の集合である。
path はその境界を見える形にした結果であり、path 自体を先に設計しない。

```text
src/
├─ home/
│  ├─ composer.tsx
│  ├─ hero.tsx
│  ├─ footer.tsx
│  ├─ capabilities/
│  │  ├─ capability.ts
│  │  ├─ registry.ts
│  │  └─ grid.tsx
│  └─ status/
│     ├─ health.ts
│     ├─ services.ts
│     ├─ load.ts
│     └─ tiles.tsx
├─ portfolio/
│  ├─ schema.ts
│  ├─ contract.ts
│  ├─ load.ts
│  ├─ media.ts
│  ├─ seed.ts
│  ├─ public.ts
│  └─ index.ts
├─ i18n/
│  ├─ unicode.ts
│  ├─ slug-identity.ts
│  ├─ fixtures.ts
│  └─ index.ts
├─ external-api/
│  ├─ contract.ts
│  ├─ timeout.ts
│  ├─ reader.ts
│  ├─ github.ts
│  ├─ ExternalReadCard.tsx
│  ├─ ExternalReadCard.stories.tsx
│  └─ index.ts
├─ legal/
│  ├─ contract.ts
│  ├─ inventory.ts
│  ├─ inventory-table.ts
│  ├─ AssetLicenseReview.tsx
│  └─ AssetLicenseReview.stories.tsx
├─ editorial/
│  ├─ tokens.ts
│  ├─ semantic-tokens.ts
│  ├─ primitives/
│  ├─ social-card/
│  │  ├─ contract.json
│  │  ├─ contract.ts
│  │  ├─ card.ts
│  │  └─ index.ts
│  └─ error-states/
│     ├─ contract.ts
│     ├─ ErrorState.tsx
│     ├─ NotFoundState.tsx
│     ├─ ServiceUnavailableState.tsx
│     ├─ DependencyFailureState.tsx
│     └─ ssr-fallback.ts
├─ cloudflare/
│  └─ health.ts
├─ http/
│  ├─ hono.ts
│  └─ health.ts
├─ routes/
├─ server.ts
├─ client.tsx
└─ router.tsx
```

この tree は template ではない。新しい feature を追加するときに
`home/` と同じ形を複製しない。新しい仕事について owner / change reason /
dependency / lifecycle を確認し、その結果として必要な境界だけを作る。

## Current obligations

### `home/`

canonical home surface の composition と Home 固有の表示判断を所有する。

- `composer.tsx` — Home の reading order と page composition
- `capabilities/` — Home が公開する capability inventory とその表示
- `status/` — platform health を Home 上でどう説明するか
- `hero.tsx` / `footer.tsx` — Home 固有の public communication

Home は Cloudflare binding の probe 方法を所有しない。

### `portfolio/` (Issue #76, target 0.5.0)

employment-facing Portfolio surface の data model と publication contract を所有する。

- `schema.ts` — Project / Link / Media の TS 型 + Zod schema + 行 → 公開型 変換
- `contract.ts` — `PortfolioLoader` interface + DI seam 用 `PortfolioEnv`
- `load.ts` — D1 実装 + facet/visibility/limit filter。TanStack Start server-fn (`public.ts`) はここを呼ぶ
- `media.ts` — R2 media URL 合成 (foundation は `null` 返却、UI で placeholder 表示)
- `seed.ts` — `docs/personal/domain.md` で grounded されている project のみを seed
- `public.ts` — `createServerFn` ラッパー (handler 内で env 解決)

`portfolio/` は `home/` の peer obligation で、どちらもお互いを import しない。Cloudflare runtime とは DI seam (`createD1PortfolioLoader(env)`) 経由で結合し、テストでは偽 env を渡して workerd 依存を排除する。

### `i18n/` (Issue #433)

テキストの Unicode と URL identity の**規則**を所有する。surface ではなく policy なので、依存は 1 方向（誰かが `i18n` を知る）だけ。

- `unicode.ts` — 表示本文ポリシー。byte-exact に保持し、比較用の NFC fold だけを行い、互換 fold が何を変えるかは報告する
- `slug-identity.ts` — slug ポリシー。候補を owner の grammar で分類し（`non-ascii` は導出せずに拒否）、カタログの衝突を監査する
- `router-path.ts` — **リクエスト path の読み方**のポリシー（Issue #700）。`decodeURI` → `toLowerCase` → namespace ちょうど or `/` 区切りの子孫。platform の request-path namespace（`ADMIN_SURFACE_NAMESPACE`）もここが公開する
- `fixtures.ts` — 判断表。unit test・`scripts/check-i18n/policy.mjs`・検証 capture が共有する単一のデータ

**leaf obligation**（repository 内の import なし）。`scripts/check/repo/architecture.mjs` が強制する。
slug grammar の所有は各 obligation のまま（`reactions/slug-regex.ts` の `EMOJI_SLUG_GRAMMAR`、`portfolio/schema.ts` の `PORTFOLIO_SLUG_GRAMMAR`）。
request path の読み方も同じ方針で 1 箇所に集約する（Issue #700）。`http/admin-path.ts`（Admin cache policy・anomaly surface）と `editorial/measurement/consent.ts`（GA4 mount 判定）が同じ owner を読む。`editorial` は `http` を import できないので、共通 rule は leaf 置于只能是ここ。どの route が存在するかの決定権は route tree にあり、公開した namespace は `tests/contract/analytics/admin-path.test.ts` が route tree と突き合わせる。
決定記録は `docs/adr/ADR-0017-unicode-normalization-and-url-slug-separation.md`、説明は `docs/domain/i18n.md`。

### `external-api/` (Issue #499)

**第三者 API を呼ぶ表示コンポーネントの信頼性契約**を所有する。

- `contract.ts` — snapshot の公開型と状態遷移の純関数。timeout、stale timestamp、非破壊 fallback、breaker（遮断）状態、retry cadence。失敗しても前回の値は破棄されず、確定した試行が `loading` を残さないことは関数と `reader.ts` が保証する（型だけでは強制しない）
- `timeout.ts` — **outbound リクエスト発行はここ 1 箇所**。応答サイズ上限、status → 公開 failure reason、credential header の拒否
- `reader.ts` — 唯一の可変状態（in-flight attempt・breaker・最終成功値）。同時呼び出しは 1 回へ合流し、reader 自身が deadline を強制する。snapshot が公開した `retryAt` より前の試行は上流に到達しない（宣言した cadence は守られる）。**policy の解決もここ 1 箇所**（`reader.policy` は adapter へ試行ごとに渡す同一オブジェクト）
- `github.ts` — アダプタ 1 件。公開・未認証の read 1 本。allowlist 写像なので未宣言フィールドは表示に到達しない。`accept` のような source 固有の header は adapter 側が持ち、transport は持たない。**policy は持たない**（解決済みのものを reader から受け取るので、`reader.policy` の境界と transport が強制する境界が二重設定で食い違わない）
- `ExternalReadCard.tsx` — 6 状態を同じ component が描画する（fresh / stale / timeout fallback / 遮断中 / 初回失敗 / 読み込み中）。badge は画面上の状態だけを名指しし、近傍の状態の文言を借りない。再試行ボタンの可否は snapshot の `retryAt` と現在時刻から `retryAffordanceOf` で**導出**する（押しても reader が拒否する上有効なボタンを描かない）。その deadline 到来時だけ 1 回の再描画を自身で予約する（poll ではなく、試行も発行しない）

`home/` / `portfolio/` / `about` とは **peer obligation**。`editorial` primitive だけを消費し、`http/`（inbound boundary）や `cloudflare` binding とは結線しない。route には結線されていないため、現時点で**実行時に外部通信は発生しない**。promotion は `docs/domain/surface/integrations.md`（capability-scoped first）に従う。

### `legal/` (Issue #497)

**このプラットフォームが出荷する / 参照するバイトの権利レビュー**を所有する。

- `contract.ts` — 権利レビューの純粋な契約。由来（このリポジトリで書いた / 生成した / 第三者を参照 / 第三者を同梱 / 由来未記録）、ライセンス識別子、検証方法、公開状態の語彙と、判定を**導出**する関数。記録は「公開中である」とは書けるが「レビュー済みである」とは書けず、画面が出すのは導出値だけ。`covers` / `excludes` は 1 ディレクトリに複数のライセンスがあるとき記録どうしがファイルを取り違えないようにする仕組み（除外は fail-closed）
- `inventory.ts` — レビュー済み記録（`quality/licensing/license-inventory.json`）の fail-closed reader。未知キーは拒否し、壊れた記録を部分採用しない
- `inventory-table.ts` — 記録一覧を `DataTable` 用の投影にする style-free モジュール
- `AssetLicenseReview.tsx` — 1 資産の権利 / 出典 / ライセンス / 再配布条件 / 根拠を表示する面。提供側 URL はホスト名だけ、ブラウザで観測できない根拠は「未確認」と書く

`external-api/` とは **peer obligation**。`editorial` primitive だけを消費し、route には結線されていない。gate（`scripts/check-asset/licenses.mjs`）は利用側であって例外ではなく、規則は `src/legal/` にある（`scripts/check/repo/architecture.mjs` の obligation table が強制する）。

### `editorial/`

現在の public surface が話す editorial visual language を所有する。

raw / semantic tokens と、その visual language の primitive をまとめる。
これは「全 UI component の共有置き場」ではない。別の visual language が必要に
なった場合、観測された同一 obligation がない限り自動的には統合しない。

`social-card/`（Issue #421）は link unfurler へ公開する Open Graph /
Twitter card の**公開契約**を所有する。`contract.json` が canonical origin・
site name / locale・既定 fallback card・route ごとの宣言（og:type と
`cardPolicy`）を持つ SoT で、`card.ts` がその宣言から head の meta だけを
組み立てる。fact source は `about/` と `portfolio/` のまま（この module は
どちらにも import しない）。「media が無いとき」の分岐を無言にしないことが
契約の主眼で、fallback card の URL が `og:image` に出ることが劣化の可視化に
なる。検証は `scripts/check-ogp/card.mjs`（宣言 vs route tree）と
`tests/contract/media/ogp-card.test.ts`（宣言 vs 実 SSR HTML）が同じ engine を
使い分ける。

`error-states/`（Issue #501）は failure surface の**公開契約**を所有する。
1 kind につき 1 component（404 / 503 / 依存取得失敗）、共有 shell、そして
`contract.ts` の宣言 — 訪問者に何を出すか / 何を絶対に出さないか /
どの公開面なら開けるか。styling ではなく情報公開の判断で変わるため、
primitive と同列の別 obligation として切っている。結線先は
`src/router.tsx` の `defaultNotFoundComponent` / `defaultErrorComponent`
（解決順が route 単位のため、root route に置いても子 route の失敗には届かない）。

同じ `defaultErrorComponent` には transient な loader 失敗と恒久的な
入力検証失敗が着地するため、`src/router.tsx` が両者を分類する。判定は
route 自身の検証結果から導出する（`isPermanentInputFailure`）。訪問者に
公開する kind の集合は増やしていない。

route component 自体が SSR 中に throw する場合は React の Error Boundary
では捕まらないため、`ssr-fallback.ts` が standalone の fallback document を
組み立て、`src/server.ts` が SSR handler の HTML response を検査して
置き換える（`settleSsrDocumentResponse`）。fallback の文言・代替面は
`contract.ts` と同じ宣言から導出し、公開契約を二重化しない。

### `cloudflare/`

Cloudflare runtime によって変更理由が決まる仕事を所有する。

現在は D1 / R2 health probe がここにある。Home は public-safe な health contract
だけを消費し、binding API や probe implementation を知らない。

### `http/`

外部 HTTP contract を所有する。

- `hono.ts` — external REST / webhook / OAuth / integration boundary
- `health.ts` — この boundary の stable health description

### `logging/` (Issue #467)

実行時ログの redaction contract を所有する leaf obligation。

- `redact.ts` — 「この値を operator が読む stream に書いてよいか」の判定。key 名・値の形・構造の 3 層で redact する
- `logger.ts` — `src/**` で `console` に触れてよい唯一の module

`logging/` は「何のログを出すか」ではなく「その value を書いてよいか」だけを
決定する。access counter / reactions / auth email が何を記録するかは、それぞれ
`home/` / `cloudflare/` の判断であり、`logging/` はその記録を狭めるだけ。
独立した contract を持つのは、AGENTS.md §4 の「secret 値を	value-listing しない」
不変条件を operator tooling から runtime stream 全体へ一般化したもの。

`scripts/**` は `logging/` を import しない。Node script は Worker bundle なしで
動く必要があり、status-only 出力は marker ベースの `node --test` suite が担保する。

境界評価の 5 問 (本章 "How boundaries are evaluated") への回答:

1. **Obligation** — 実行時 stream (Worker log / browser console / GA4 payload) に出してよい値の判定と、その唯一の出力口。
2. **Change reason** — redaction 規則自体が変わった時。secret の形式、personal data とみなす範囲、log の保持方針を変えた時。
3. **Authority** — `docs/security/log-redaction.md` の契約と `scripts/check-log/redaction.mjs` の規則。gate の exemption を増やす判断は owner review が持つ。
4. **Dependency direction** — 全 owner が `logging/` を知る。`logging/` は他の obligation を知らない。
5. **Lifecycle** — runtime のログ面とともに出生・消滅する。同じ stream 契約を持つ別出力 (外部 APM など) が増えた場合も、この obligation の中に住む。

### `routes/` and runtime entries

`routes/` は TanStack Start の file-based routing contract によって場所が決まる。
`server.ts`, `client.tsx`, `router.tsx` も runtime/framework contract の
entrypoint である。

これらは technical name だが、単なる分類ではなく独立した外部契約を所有するため
有効な obligation boundary である。

#### 不変条件: loader の戻り値は公開ペイロードである (Issue #1009)

`routes/**` の `loader` が返した値は、TanStack Start が `$_TSR` として SSR HTML
へシリアライズし、そのまま訪問者のブラウザへ届く。**loader の戻り値 = 公開
ペイロード** であり、narrow な公開 projection を返すことは route 側の責務で
ある。registry / manifest / 生の DB row / 内部 JSON をそのまま返してはならない。

- 内部オブジェクトを読む必要がある route は `createServerFn` 境界
  (`src/tools/public.ts`, `src/portfolio/public.ts`, `src/about/render/public.ts` 等)
  を通し、handler の戻り値を「その state が render する field だけ」の view 型
  (例: `ToolPageData`, `ToolIndexEntry`) に絞る。manifest が client bundle にも
  `$_TSR` にも入らないことは #836 / #994 / #1005 で 3 度踏んだ欠陥クラス。
- loader が throw する error もペイロードの一部である:
  `ShallowErrorPlugin` は失敗した match の `error.message` だけを
  `$_TSR` にシリアライズする (`tests/contract/errors/states.test.ts` が
  message-only を pin)。loader / server function が投げる error は
  redact 済みの固定コード (例: `portfolio_unavailable (ref=…)`) でなければ
  ならず、内部値を message に埋め込まない。
- 例外として「そのまま返してよい」のは、commit 済みの artefact 自体が
  公開用に書かれた来歴データで、page がその field をそのまま render する
  場合だけである。現行の該当例は 2 件: `/keyboard` の provenance manifest
  (`src/keyboard/sources/manifest.json` → `KeyboardPageData.manifest`) と
  `/projects/dotfiles` の introduction snapshot
  (`src/projects/dotfiles.json` → `ProjectIntroductionView.snapshot`)。
  どちらも公開 repo・commit SHA・取得日を「出典」として page 上に表示する
  authored content であり、内部識別子ではない。
- 残存する低リスク項目 — `PortfolioProject` の bookkeeping key
  (`id`, `visibility`, `status`, `evidenceStatus`, `pinned`, `displayOrder`,
  `createdAt`, `updatedAt`) や media の `r2Key` のように、render されないが
  camelCase 公開 shape の一部として `$_TSR` に残る schema field 名 — は
  Issue #1009 が「既知の低リスク項目」として baseline 記録を認めた分類で
  ある。値が内部識別子 (repo path / Issue ref / release ref / 規定 field 名)
  を含む場合はこの分類に入らず、fail-closed で narrow 化する。
- `/admin/**` は認証境界の内側なので優先度は低いが、`route-coverage.json` が
  `audience: public` と宣言する route (`/admin/login`) は他の public route と
  同じ規則に従う。

機械検査は 2 層で効く:

- `tests/contract/privacy/id-surface.test.ts` —
  `quality/release/route-coverage.json` の public addressable route 全件と
  `/tools/<slug>` 全 manifest slug の SSR HTML、および error document
  (unmatched / `notFound()` / `validateSearch` 失敗 / loader throw) に
  `scripts/check-public/private-ids.mjs` と同一の検出 rule を適用する。
  roster 由来なので route 追加時の走査漏れは coverage test が fail させる。
- `scripts/check-public/private-ids.mjs` — copy surface 側の同一
  rule。シリアライズ境界は別契約だが、検出語彙は共有する。

## Dependency direction

```text
routes ───────────────▶ home
routes ───────────────▶ portfolio
home/reactions ──────▶ i18n
reactions ───────────▶ i18n
portfolio ───────────▶ i18n
http ────────────────▶ i18n (request-path reading rule, Issue #700)
editorial ───────────▶ i18n
home/status ─────────▶ cloudflare
home/status ─────────▶ http
portfolio ───────────▶ cloudflare (DI seam)
portfolio ───────────▶ editorial
external-api ────────▶ editorial
legal ──────────────▶ editorial
home ────────────────▶ editorial
home/http/cloudflare ─▶ logging (leaf)
server ──────────────▶ http
server ──────────────▶ editorial (SSR render-failure fallback document)
```

逆向きは禁止する。

- `cloudflare/` は `home/` も `portfolio/` も知らない。
- `http/` は `home/` も `portfolio/` を知らない。
- `editorial/` は特定 surface を知らない。
- `logging/` は他のどの obligation も知らない (leaf)。
- `portfolio/` は `home/` / `routes/` / `http/` を import しない (peer obligation)。
- `i18n/` は他の obligation を import しない (leaf obligation)。policy の例外を足すなら、ここ、拡大ではなく ADR 改訂が先。
- `http/` と `editorial/` はどちらも `i18n/` の request-path 読み方の rule に従う (Issue #700)。片方に private な copy を作らない。
- `external-api/` は `home/` / `routes/` / `portfolio/` / `cloudflare/` / `http/` を import しない (peer obligation)。outbound read と inbound boundary は別の obligation。
- `legal/` は `home/` / `routes/` / `portfolio/` / `cloudflare/` / `http/` を import しない (peer obligation)。権利レビューは route に結線されず、規則は `src/legal/` にだけある。
- framework route は Home / Portfolio を bind するが、Home / Portfolio は route file を知らない。

## TanStack Start / Hono boundary

```text
Cloudflare Worker
        │
        ▼
src/server.ts
        │
        ├─ /api/v1/* /webhooks/* /oauth/* /integrations/*
        │       ▼
        │   src/http/hono.ts
        │
        └─ everything else
                ▼
       @tanstack/react-start/server-entry
                ▼
       settleSsrDocumentResponse (render failure -> fallback document)
```

`settleSsrDocumentResponse` は SSR が返した HTML を読み、React の
client-rendered boundary marker を見つけた場合だけ `editorial/errors`
の fallback document に差し替える。loader 失敗のように React が error
component を描画できた場合は何もしない。

TanStack Start の default CSRF middleware を維持するため、custom
`src/start.ts` / `startInstance` は ADR なしで追加しない。

`/api/v1/*` は dispatch により TanStack Start に到達しないため、
外部境界は独自の Origin チェックを持つ: `csrfGuard`
(`src/http/middleware/csrf.ts`, `src/http/hono.ts` で `/api/v1/*` に
mount)。書込メソッドだけを検査し、fail-closed。契約・拒否コード・
運用上の影響は [`docs/security.md`](security.md#csrf) を参照。

UI から使う internal operation は TanStack Start server function とする。
第三者向け stable HTTP contract は Hono が所有する。

## How boundaries are evaluated

新しい boundary を作る前に最低限次を確認する。

1. **Obligation** — 何を守る仕事か。
2. **Change reason** — どの判断・契約が変わると変更されるか。
3. **Authority** — その判断を最終的に決める権限は何か。
4. **Dependency direction** — どこまでがこの仕事を知ってよいか。
5. **Lifecycle** — 何と一緒に生まれ、何と一緒に消えるか。

「同時に変更された」は boundary 仮説を検証する evidence であり、同一 obligation
であることの定義ではない。

物理的な directory 分離にもコストがある。独立した概念を見つけても、分離によって
blast radius / ownership / navigation が改善しないなら無理に directory を増やさない。

## Promotion and demotion

共有化は一方向ではない。

- local な実装が独立した contract / authority / lifecycle を持つようになれば昇格する。
- shared/cross-surface な boundary が 1 owner だけの仕事に戻れば、その owner の下へ降格できる。
- duplication は shared obligation の候補を示す evidence であって、統合の証明ではない。

将来利用されるかもしれない、という理由だけで shared layer や adapter を先に作らない。

## Persistence and deployment

Bindings は `cloudflare.config.ts` が canonical source である (Issue #247 で旧 `wrangler*.jsonc` pair を統合)。binding を変更したら
`pnpm run cf-typegen` を実行し、`worker-configuration.d.ts` を同じ PR に含める。

| Binding | Name | Purpose |
| --- | --- | --- |
| D1 | `DB` | Structured content |
| R2 | `MEDIA` | Blobs / media |
| Assets | `ASSETS` | Vite static assets |

SELF integration tests は local workerd / Miniflare 上の contract を確認する。
real Cloudflare resource smoke は release cut で確認する。

## Static assets

`public/` は `ASSETS` binding の on-disk projection である。Vite は `public/` を
`dist/client/` へ verbatim copy し、Cloudflare Workers Static Assets が配信する。

`run_worker_first` は未設定なので、asset server が先に path を照合し、一致すれば
**Worker コードを実行せずに** 応答する。`not_found_handling` も未設定なので、
一致しない path だけが Worker（`src/server.ts`）へ落ちる。

したがって静的資産を配信する legislation は route を書かずに済む:

- `src/routes/` に route 定義を追加しない
- `env.ASSETS` を触るコードを追加しない
- binding 変更・ADR・`pnpm run cf-typegen` は不要

現行の資産は `share/` namespace のみ:

| Path | URL |
| --- | --- |
| `public/share/procon2026/index.html` | `https://rebuildup.dev/share/procon2026/` |
| `public/share/procon2026/assets/**` | `https://rebuildup.dev/share/procon2026/assets/*`（HTML からの相対参照） |

### 規約: `public/share/<slug>/index.html`

共有したい静的 HTML 文書の置き場所は **directory + `index.html`** とする。
`html_handling` は未設定 = Cloudflare default の `auto-trailing-slash` で、
実仕様は次の通り:

| Request | 結果 |
| --- | --- |
| `/share/<slug>/` | 200 — `share/<slug>/index.html` を配信 |
| `/share/<slug>` | 307 → `/share/<slug>/` |
| `/foo.html`（単体 file） | 307 → `/foo`（拡張子が strip される） |

`.html` で終わる名前でも、拡張子なしの URL（`/share/<slug>/hexaudon`）には到達
できる。ただしその場合 canonical URL は「末尾スラッシュなし・拡張子なし」の単数形に
固定され、**directory 形の URL**（`/share/<slug>/`）は作れない。`auto-trailing-slash`
が trailing-slash を付けるのは index 解決だけ（`/foo` → `/foo/`）であり、単体
`.html` file に対しては逆に拡張子を落とす（`/foo.html` → `/foo`）。

共有物を directory 形の URL で公開したい場合は directory + `index.html` が必要。
本規約は後者を採用している。

- `<slug>` = 共有対象の識別子。小文字・ハイフン区切り。
- 1 共有 = 1 directory。`index.html` がその文書そのもの（別 layer の
  landing page は作らない）。
- 同一 directory に付随ファイルを置いてもよい（同一 origin なので相対 path は
  動く）。ただし root 絶対 path `/foo` は壊れる — Static Assets は path を
  rewrite しない。

### 制約

- **per-file 上限 25 MiB。** 超過すると deploy が hard fail する。資産を
  差し替える前に size を確認する。
- 1  版ごとに git blob が同 size 増える。共有物が 3 件（約 47 MiB）に達したら
  git-lfs または R2（`MEDIA`）への移管を再評価する。
- deploy のたびに同 size が再 upload される。

### 意図的に作らないもの

`/tools/` には `scripts/build/tools.mjs` + `scripts/check-tools/manifest.mjs` という
manifest 駆動の生成 precedent がある。ただし shared namespace については
**それらを導入しない**。共有物が 2 件目になった時点で contract が観測され、
その時点で実 instance 2 つに対して設計して昇格する。現時点の実装は 1 件であり、
将来利用されるかもしれないという理由だけで abstraction を先に作らない
（AGENTS.md §3 / ADR-0008）。

## Repository-level contracts outside `src/`

`src/` 以外の top-level directory も、耐久的な契約を持つものは存在する。
以下は **resource 契約**として観測されたものの表で、全体像ではない。
（`cloudflare.config.ts` のような Cloudflare 構成契約も
`src/` 外にある。AGENTS.md §4「Worker 構成に宣言されたものしか存在しない」の
相手であり、この表の対象外。）

| Path | 所有する契約 | gate |
| --- | --- | --- |
| `migrations/` | D1 schema の逐次履歴 | `pnpm run db:migrate:*` / integration dry-run |
| `quality/profile.yaml` | `validate:fast` / `:integration` / `:release` の構成 | 自身がレビュー対象（hidden step を workflow YAML に置かない） |
| `src/i18n/publication/resources.json` | visitor-facing copy の capability ごとの公開 locale 宣言 | `pnpm run copy:i18n:check` |
| `quality/text/editorial-surfaces.json` | 公開日本語 copy を持つファイル（opt-in 宣言。ディレクトリ粒度の `publicCopyGlobs` と、ファイル粒度の `publicCopyFiles`） | `pnpm run copy:approval:check`（CI の `validate` ジョブ） |
| `quality/text/editorial-approvals.json` | 公開日本語 copy の変更に対する owner の承認記録 | `pnpm run copy:approval:check`（CI の `validate` ジョブ） |
| `quality/stale-review.json` | 「今」を指す公開 copy に対する owner の review date 記録 | `pnpm run copy:stale:check`（`validate:fast` の一部） |
| `quality/text/japanese-surfaces.json` | 日本語レビュー対象の scope 宣言（記事 Markdown + #506 surface への参照） | `pnpm run copy:diff:report`（CI の `validate` ジョブ、report のみ） |

copy の実体は各 obligation のコンポーネントが持ち、
`src/i18n/publication/resources.json` は「どの文言を翻訳対象として登録し、どの locale に
出荷済みか」だけを宣言する。`copy/` root は Issue #1623 で撤去し、locale 公開契約は
Unicode text policy を持つ `src/i18n/` へ移した（独立 root を作らない）。未翻訳キー・未登録キー・fallback 連鎖の終端・
数値/否定/権限の保持・禁則は `scripts/check-text/i18n.mjs` が判定する。
locale は capability ごとに opt-in であり、全機能に全言語を要求しない
（`docs/personal/owner.md`「Working languages」）。
詳しくは [`src/i18n/publication/README.md`](../src/i18n/publication/README.md)。

## Verification

Architecture boundary の変更は path の見た目だけで承認しない。
代表的な change scenario を当て、変更が想定 owner に局所化されるか確認する。

- Home に section を追加する → `home/` と route binding 以外へ不要な変更を漏らさない。
- D1 / R2 probe を変更する → `cloudflare/` が変更を所有し、Home composition は維持する。
- editorial spacing を変更する → `editorial/` が変更を所有し、platform code は触らない。
- routing convention を変更する → `routes/` / runtime entry が変更を所有し、Home の意味を変えない。

詳細は ADR-0008 を参照する。

### Storybook story の ownership（Issue #509）

Storybook story は feature-local UI の preview 対象である。preview は browser で
走るため、binding も Worker runtime も存在しない。よって story の **実行時
import closure** は、その obligation の中に収まっていなければならない。

`scripts/check-storybook/ownership.mjs`（`pnpm run storybook:ownership:check`、
`validate:fast` に配線済み）がこれを機械的に検証する。主語（subject）は
`.storybook/main.ts` の `stories` glob が実際に宣言した story だけであり、glob の
非 glob 部分を walk の起点にするため `src/` 外に宣言された story も対象になる。
`stories` 配列に文字列リテラル以外（spread、テンプレートリテラル等）がある、
glob が repository 外を解決する場合は「主語集合が読めない」ものとして exit 2 に
する（黙って狭い集合を pass にしない）。foreign boundary は次の
5 種で、いずれも browser preview では解決・実行できない。

- `src/routes/**` — file-route contract。import すると route tree 一式が入る。
- `src/server.ts` — Worker runtime entrypoint。
- `src/http/**` — 外部 HTTP boundary (Hono)。
- `src/cloudflare/**` — binding を所有する obligation。
- `cloudflare:workers` — Workers virtual module。

**除外（理由つき）**

- 上記のうち **path の 4 種**（`src/routes/**` / `src/server.ts` / `src/http/**` /
  `src/cloudflare/**`）は本規則の *対象* であり *主語* ではない。owner 間の依存
  方向は `scripts/check/repo/architecture.mjs` が所有しており、本 checker は preview が
  何をロードできるかだけを判定する（出力の `not applicable` 欄）。boundary 配下に
  置かれた story も主語にせず、`not applicable` として列挙する。
  `cloudflare:workers` は path ではないため、この欄には現れず、違反と
  known limitations（出力の最終段）に現れる。
- `import type` と `import { type A } from` は `verbatimModuleSyntax: true` で
  build 時に消えるため到達とみなさない（AGENTS.md §3 の type-only edge、
  `home → http` が登録済み）。`import { type A, b }` のように runtime binding が
  1 つでも残る clause は runtime edge として扱う。
- npm package / 生成物 `styled-system/` / 静的 asset は終端 leaf。`src/` 外の
  **source file** は leaf ではなく walk する（外部 story の helper 経由の境界到達を
  取りこぼさないため）。`src/` 外の specifier が解決できない場合は `external` として
  表示する（生成物の codegen 未実行を CI の失敗にしないため）。
- **server-function seam**: `createServerFn` を value import する module は、
  `.handler(…)` body **の中だけ**が Worker 側とみなされ、walk はそこで止まる
  （client build から body を落とすのは start compiler plugin だけだから）。
  それ以外の edge は **module-level edge** で、module の読み込み時に評価される
  ので、story がどの export を要求したかに関わらずすべて walk する。
  `import { env } from 'cloudflare:workers'` が module-level にあるかぎり、
  その module を import する preview は virtual module をロードすることになり、
  export の到達性で絞り込んではならない（Issue #509 の review で判明した穴）。
  したがって server 専用 binding は **handler body の中で**
  `await import(…)` で解決する（`src/home/reactions/load.ts` /
  `src/admin/emoji/load.ts` がその形）。factory は import 句の
  ローカル名（`import { createServerFn as serverFn }` なら `serverFn`）でも検出
  する。dynamic `import()` は binding を持たないため要求では絞れないので、
  handler range の内側にあれば walk せず、外側にあれば walk する
  （`const unused = () => import(…)` も handler 外なので walk する）。
  edge 自体は隠さず `seam` として報告する。
  `src/home/reactions/widget.stories.tsx` のコメントが、preview では画面上の
  mutation が inert であることを宣言している。

**ソースの読み方** — import の照合は、コメント・文字列リテラル・テンプレート
リテラルを伏せた上に対して行う。補間なしテンプレートは placeholder として残し、
`import(`../x`)` も edge として読む。`return` などキーワード直後の `/` は正規表現
リテラルとしてマスクする）。
`.storybook/main.ts` の `stories` も同じマスクの上から読むため、コメントアウト
された古い `stories` 配列が subject set になることはない。
`import` と `(` の間の空白・コメント（マスク後は空白になる）も許す。
ドキュメントとして import 例を表示する story
が誤って違反になり、逆に import 形のコメントが server-function seam と読まれて
本物の違反が隠れることを防ぐ。

**判定の4状態** — `pass` / `fail` / `not run` / `not applicable`。`not run`
（`src/` 内で解決できない specifier がある、主語集合が読めない）は「green ではない」
として exit 2 にする。walk が不完全なまま pass を主張しないため。
fixture による検証は `scripts/check-storybook/ownership.test.mjs`。

**既知の制約（manual work）** — alias は `~/` のみ解決する。`vite.config.ts` が
宣言している唯一の alias なので現状の誤検出はないが、新しい alias（`@/` 等）が
入ると checker 側が unknown alias を leaf 扱いして黙る。 Checker 側の
`known limitations` にも同じ内容を出す。主語集合が 0 になった場合は「glob に
story が無い」のか「全 story が foreign boundary 配下で除外された」のかを
stderr で区別する。

**この checker が所有しないもの** — 「shared UI layer」の新設。違反を直す正しい
方法は、render できる部分を owner obligation へ移し loader の結果を prop として
渡すこと（`src/home/status/tiles.stories.tsx` がその形の参照実装）。route 層や
共通 UI を新設して境界を薄めることは本 checker の目的ではない。
