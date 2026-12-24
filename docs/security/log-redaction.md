# ログ redaction 契約 (#467)

> 監査ログ・計測・API error・Auth・Infisical の各 stream に、token /
> Authorization / cookie / 個人情報が到達しないことを保証する契約と、
> その検査 (監査) の手順。

## なぜログを「公開面」として扱うのか

Worker の log stream は複数人が読む。運用者が `cf tail` / Cloudflare dashboard で確認し、
vendor dashboard が複製し、Issue に貼られる。つまり **ログに書いた値は
公開したのと同じ**。

ログに到達しうる値:

- `Authorization` / `Cookie` ヘッダ (API key, session token, actor id)
- upstream が 5xx で返す本文 (リクエストを echo する reverse proxy を含む)
- Better Auth の email payload (宛先 = 個人情報、本文 = 単発リンクの token)
- GA4 の page_view payload (URL の query = token / email / 検索語)
- operator script の status 出力 (値は出さない|NAME は出す)

## 構造: `src/logging/` (leaf obligation)

```text
src/logging/redact.ts   値を書いてもよいか の判定 (3 層)
src/logging/logger.ts   src/** で console に触れてよい唯一の module
```

`redact.ts` の 3 層:

1. **key 名** — `authorization` / `cookie` / `*token*` / `*secret*` /
   `api_key` / `session_id` / `actor_id` / `email` / `user_agent` などの
   property は値ごと `[redacted]`。camelCase は snake_case に正規化してから
   判定 (`refreshToken` を捕捉するため)。
2. **値の形** — Bearer / Basic / JWT / 既知の key prefix (`mk_`, `sk-`,
   `ghp_`, `AKIA`, `AIza`, …) / `?token=` 等の query secret /
   `Cookie:` ヘッダ / email / 24 文字以上の不透明 blob を置換。
3. **構造** — depth / array 件数 / object key 数 / 文字列長の上限、
   循環参照の検出、class instance (`Headers` など getter を持つ型) は
   歩かない。`Error` は `{ name, message }` に畳み、stack は落とす。

### `Error.name` は allowlist / redaction を通す (#702)

`Error.prototype.name` は通常の書き込み可能な string property なので、
catch 側でも `err.name = 'Bearer mk_…'` と書けば、名前 field に
credential を滑り込ませられる。`redactErrorName()` は fail-closed で
3 段の判定を行う。

1. 標準の allowlist (`Error` / `TypeError` / `DOMException` / …) はそのまま。
2. それ以外の名前は通常の text redaction を通す (credential 形・email・
   不透明 blob は置換される)。
3. 残った文字列が「素の識別子」(先頭英字 / 以後英数字と `_` / 64 文字以下)
   でなければ `[redacted-error-name]` に落とす。

これにより、このリポジトリ独自の error class (`BoundaryInputError` 等) は
読みやすいまま残しつつ、smuggle された値 Names は operator に読めない。
class instance の constructor name も同じ判定を通す (own `constructor`
property で任意の文字列を差せるため)。

### audit record の予約 key (`event` / `at`) (#702)

`audit(event, fields)` の `event` と `at` は **logger が所有する予約
key** である。event 名と時刻は「何が起きたか / いつ起きたか」そのもの
なので、caller の field に同じ名前で上書きされると incident report を
偽装できてしまう。`fields` の `event` / `at` は予約 key を **拒否**され、
`caller_event` / `caller_at` として保存される (値は消さない。予約された
名前の下には出ない)。

### correlation token (唯一の例外)

`#457` が公開する request id (`X-Request-Id` / 5xx body) は
128-bit lowercase hex で、operator がログを grep する token。
層 2 の「24 文字以上の不透明 blob」はこの形と区別できないので、
**別 channel** に置く: `AuditLogger.errorCorrelated(message,
requestId, ...details)` は `[scope] message (request_id=<token>)`
を出し、token だけを `redactCorrelationId()` が **このリポジトリの
mint 形式と一致した場合だけ** 残す。形式 外 (UUID 付き dash、
128 文字の trace-id、`mk_…`、空文字) と `null` は
`[redacted-correlation]` になる。

例外が安全なのは、**caller が自分で mint した id であることを
示した場合だけ通す**からである。`src/http/middleware/request-id.ts`
が `requestIdMinted` を記録し、`src/http/core/errors.ts` はそれを見る。
client が選んだ文字列は response body / header にはそのまま載る
(#457 の契約。client は自分の値を知っている) が、operator が読む
log には書かれない。

redaction は **lossy** が既定。安全と判定できない値は置換する。
_call site_ がより多く-carry する必要がある場合は、生 payload ではなく
目的特化の最小 record をログする (実装例: `describeAuthEmail`)。

## gate: `pnpm run log:redaction:check`

`scripts/check-log/redaction.mjs`。`validate:fast` に含まれる。

1. **runtime console** — `src/**` が `src/logging/logger.ts` 以外で
   `console.*` を呼ぶと失敗。redaction を迂回できない。除外は
   directory ではなく `logger.ts` 1 ファイルだけで、`src/logging/` に
   新しい module を足しても検査対象のまま。
   (`*.test.*` / `*.stories.*` は「console 出力を assert する」ことが
   目的なので除外)
2. **operator output** — `scripts/**` の `console.*` /
   `process.stdout.write` / `process.stderr.write` が secret 名の
   **値**を評価すると失敗。メッセージ中に secret の**名前**を書くのは
   status-only 契約として許可 (`REQUIRED_RUNTIME_SECRETS` の出力など)。
   例外は `ALLOWED_SECRET_VALUE_PRINTS` に理由を添えて 1 件だけ登録。

## 検査 (監査) の再現手順

```bash
pnpm run log:redaction:check                                  # 静的 gate
node --test scripts/check-log/redaction.test.mjs              # gate 自体の fixture
node --test scripts/log/redaction-report.test.mjs             # 検証レポートの自己検査
pnpm exec vitest run src/logging src/cloudflare/identity/better-auth.test.ts \
  src/editorial/measurement/GoogleAnalytics.test.tsx \
  test/contract/errors/log-redaction.test.ts                      # runtime 面
node --test scripts/infisical/verify.test.mjs                 # Infisical 面 (stub CLI)
node scripts/log/redaction-report.mjs                         # 検証レポート生成 → .tmp/
```

検証レポート (`node scripts/log/redaction-report.mjs`) は
`docs/verification/security/log-redaction-test.webp` の元になる HTML で、
「after」列は `src/logging/redact.ts` を**実行して**得た値。

- canary が 1 件でも残れば非ゼロ終了し、HTML は書かない。さらに以前
  の正常実行が残した HTML は**削除する**（古い PASS をそのまま撮影して
  =redaction 済みと誤解する事故を避けるため）。
- 各 sample は自分が守る canary を同じ定義の中で宣言する。canary を
  1 件も宣言していない、または宣言した canary がその sample の一部で
  ない場合は、レポートを書く前に非ゼロ終了する（exit 2）。(canary を
  別リストに持つと、値と guard が静かにずれて PASS が出る — 別リストを
  持たせないのはその回避のため)

## 検査対象 (カバレッジ matrix)

| ログ面 | 入口 | 注入する疑似入力 | 主張 | 証跡 |
| --- | --- | --- | --- | --- |
| API error | `src/http/core/errors.ts` (`publicErrorResponse` ← `src/http/hono.ts`) / `src/home/{access,reactions}/load.ts` / `src/portfolio/public-errors.ts` | canary Authorization / cookie / `?token=`、upstream 502 が request を echo、canary を含む例外 | response body と console のどちらにも canary なし。loader は縮小結果を返す | `test/contract/errors/log-redaction.test.ts`, `src/http/core/errors.test.ts`, `src/portfolio/public-errors.test.ts` |
| Auth | `src/cloudflare/identity/better-auth.ts` (`sendEmail`) | 宛先 address + `?token=` を含む本文 | `to: [redacted-email]` / `hasBody` / `bodyLength` のみ | `src/cloudflare/identity/better-auth.test.ts` |
| Infisical | `scripts/infisical/verify.mjs` ほか | stdout と stderr に canary を吐く stub CLI | driver の出力は status 行のみ | `scripts/infisical/verify.test.mjs` |
| Analytics | `src/editorial/measurement/GoogleAnalytics.tsx` | `?token=…&email=…` 付き location key | `page_path` / `page_location` は pathname のみ (SPA 遷移の page_view。初回 page_view の制約は Known limits) | `src/editorial/measurement/GoogleAnalytics.test.tsx` |

すべての test は**合成した canary** を使い、local fixture / workerd pool /
stub adapter の外へ出ない。本番 D1 / R2 / Infisical / Cloudflare API を
触る操作は含まない。

## 失敗時の挙動

- gate 違反 → `validate:fast` が非ゼロ終了 (build 失敗)。redaction を
 迂回する log call は追加できない。
- redaction が canary を残す → 対応する test が失敗し、レポート生成も
  非ゼロ終了する。fail-closed: 詳細(Log そのもの)を晒すより
  「到达しないこと」を保証する。
- upstream が落ちた場合、loader は例外を投げず契約どおりの縮小結果
  (`upstream_error` / `enabled: false`) を返す。ログは redacted な
  1 行だけで、throw して詳細を leak させることもない。
- 前提のない外部機能 (Infisical CLI など) は、**独立した stub / adapter
  として**検査を完成させる。安全性保証を飛ばした公開経路は作らない
  (Issue #467 受け入れ条件 3)。

## Known limits

- **初期 page_view**: `gtag('config', …)` による最初の page_view は
  GA 自身が `document.location` を読むため、本リポジトリのコードでは
  query を落とせない。`stripAnalyticsQuery` が効くのは SPA 遷移の
  page_view (`gtag('event', 'page_view', …)`) 側。解決には
  `__root.tsx` から pathname を `GoogleAnalytics` に渡して config に
  `page_path` を override する変更が要り、#286 の「config が最初の
  page_view をちょうど 1 回記録する」契約の再判断になるため本 Issue の
  範囲外。`/admin/invitations/accept?token=…` は pathname gate で
  admin 扱いになるため現状 GA には乗らない。
- **gate の静的解析は限定**: 2 つの half とも「テキストを読む」判定で
  ある。operator script 側は「secret 名の値を読む表現」を検出する静的
  ルールであり、値が別名 (`const v = secret`) に入った場合は検出しない。
  runtime 側は `console.method(` の直接呼び出しに加え、`console` を
  名前へ束縛する式（`= console` / `: console`。Issue #996 で追加）
  も検出する。`const c = console; c.error(x)` のような alias 経由の
  呼び出し自体は依然として一致しないが、束縛の時点で fail するため
  この迂回経路は塞がっている。`console['error'](x)` のような
  computed な呼び出しは検出しない (検出できたとしても
  `src/logging/logger.ts` 1 ファイルのみ除外)。実行時の保証は marker
  ベースの `node --test` (stub / fake 入力) が担う。
- **`Error` の stack は落ちる**: `redactLogError` は `{ name, message }`
  に畳むので、`src/http/core/errors.ts` の `publicErrorResponse`（= `/api/v1/*`
  の 5xx と `/api/v1/db|media/ping` の失敗経路が使う境界 record）にも
  stack が出ない。fail-closed を debuggability より優先した意図的な
  選択であり、意図しない運用 regression として扱う場合はこの Known
  limits の再判断が要る。
- **client が選んだ request id は log に残らない**: `#457` は
  「body / header / log line に同じ id を載せる」契約だったが、`#467`
  の opaque-blob 規則とは衝突する (32 桁 hex は credential と区別不能)。
  解決として **worker 自身が mint した id だけ** を log に出し、
  client 由来の id は `[redacted-correlation]` にする。採否は
  `requestIdMinted` で証明する。response body / header の契約は
  変わらない。**owner decision**: client 由来 id の log 追跡が
  運用上必要なら、追跡可能な別値 (例: hash 済み fingerprint) を
  別途導入する必要がある — この PR では決定していない。
- **`src/logging/redact.ts` の over-redaction**: 24 文字以上の不透明な
  token 風文字列 (UUID を含む) は `[redacted-blob]` になる。debug 上の
  可読性より漏えいを優先した意図的な選択。
