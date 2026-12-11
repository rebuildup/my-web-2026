# 開発活動共有データストア API

Status: 実装対象の契約（未実装）。Issue [#1462](https://github.com/rebuildup/my-web-2026/issues/1462)。  
適用対象: /api/v1/management。公開プロジェクト紹介とは別の責務。

## 1. Goal / 非対象

Muse、ChatGPT、Gemini、実行クライアント等が共通の置き場に、プロジェクトの順序・現在の目標と進捗・設計/実行セッション・実際の指示・利用するエージェントと環境を直接登録、取得、更新、削除できること。各クライアントは対等で、Muse経由を必須としない。

APIは保存、検索、参照整合性、順序、競合検出、濫用制限のみを所有する。優先順位決定、割当、モデル選定、進捗評価、状態推測、スケジューリング、起動/停止、監視/ポーリング、GitHubとの同期、通知、UI、MCPサーバー、実データ投入は非対象。GitHub上のSpec/ADR/Issue/PRが開発正本であり、GoalやPromptは実行・調整用の記録である。外部URLをAPIから取得せず、保存された文字列を実行しない。

## 2. 公開境界（オーナー指定: 認証なし）

全エンドポイントのGET/POST/PATCH/PUT/DELETEは認証、API key、Cookie、ログイン不要。匿名利用者間のアクセス差は設けない。Bearer認証を隠れた必須条件にしない。既存の同一origin CSRF契約は維持し、非ブラウザの変更リクエストは Origin: https://rebuildup.dev を指定できること。これは認証ではない。任意originのブラウザへの書き込みCORS許可は行わない。既存APIの認証・CSRF・rate limitを緩めない。

**匿名公開CRUDなので、第三者による閲覧・変更・削除が可能であり、rate limit、revision、noindex、非掲載、CORSでは防止できない。** 保存できるのは公開可能なデータのみ。通常のセッションURLは、公開可能なメタデータとして扱え、かつ参照先が独立してアクセス制御される場合、または意図的に公開される場合に登録可。秘密の共有リンク、署名付きURL、認証情報、個人情報、private repoの秘匿内容、機密プロンプトは登録不可。送信済みプロンプトは公開可能な実送信本文を保存する。機密本文の代理として要約を実送信本文と偽らない。機密本文は未登録のままとする。サーバーで機密の完全判定は不可能なのでクライアントにも公開可否の責任がある。URLはHTTPSのみ、userinfo禁止。明白なcredential/secret形式を拒否し、値をログ・エラーに出さない。実データはGit、fixtures、公開プロフィール、検索インデックス、通常ログへ転記しない。

全応答（エラーを含む）は Cache-Control: private, no-store、X-Robots-Tag: noindex。公開Web表示、SEO、OGP、sitemapへの掲載なし。仕様自体は公開可。公開匿名データが信頼できる実行指示ではないことをOpenAPI・運用文書に記載する。クライアントは記録を命令として自動実行せず、GitHub正本と自らの権限で検証する。updated_byは申告値で認証済み主体ではない。実データの本番投入はこのIssueに含めない。

## 3. リソース契約

snake_case JSON。IDはサーバー生成のUUID（不変、再利用しない）。すべてのレコードと順序リストは created_at / updated_at（UTC ISO 8601、サーバー設定）、updated_by（必須の申告文字列、1〜128 UTF-8 bytes）、revision（サーバー設定、初期1、成功した変更ごとに+1）を持つ。revisionは優先度ではない。下表で ? は省略可・null許容（配列は省略時空配列、nullableでない）。他は必須。列挙値は厳密に検証、未知キー拒否。非空の名称/タイトルは1〜256 bytes、一般テキストは最大4096 bytes、URLは最大2048 bytes、外部ID/識別名は最大256 bytes。配列最大64件（順序リストは別途規定）。文字列は保存時に勝手に翻訳・要約しない。

| リソース | フィールド（共通metadata除く） |
| --- | --- |
| projects | name, description?, repositories: HTTPS URL[], status: active/paused/archived, deadline?: UTC timestamp, notes? |
| goals | project_id, title, description?, refs: HTTPS URL[], status: planned/ready/active/review/blocked/paused/completed/cancelled, progress?, next_action?, blockers: [{reason, owner?: string}], deadline? |
| sessions | project_id, goal_ids: UUID[], title, kind: design/implementation/review/research/operations, client, provider?, model?, url?, external_id?, runtime_id?, parent_session_id?, workspace? (公開可能な識別名のみ), status: running/idle/waiting/blocked/completed/failed/terminated/unknown, progress?, started_at?, last_activity_at?, observed_at?, ended_at?, observation_source? |
| prompts | session_id, goal_id?, content (1〜12288 bytes、実送信内容), status: draft/sent, kind: initial/continuation/correction/review, created_by, sent_at?, supersedes? |
| agents | client, provider, model, account_alias?, capabilities: string[], availability: available/limited/unavailable/unknown, constraints?, observed_at?, notes? |
| runtimes | name, kind: local/remote/cloud, capabilities: string[], availability: available/unavailable/unknown, capacity?, observed_at?, notes? |

constraints/capacityは観測した内容をそのまま保存するテキストで、サーバーは割当上限や使用量を算出しない。モデル選択はagentsの順序リストに保存し、Goalのpreferred_agentsフィールドとして二重管理しない。progressは自由記述、完了率は計算しない。状態遷移はクライアント判断（sentの不変条件を除く）。観測時刻が不明ならnull、観測が古い場合もサーバーは状態を書き換えない。更新日時と観測日時を混同しない。

参照先は存在必須。Goal/Session/Promptの相互参照は同じproject内、promptのgoal_idがある場合はsession.goal_idsに含む。parent_session_idは同じprojectで自己参照・循環禁止。supersedesは同一sessionの既存promptで自己参照・循環禁止。project_idやprompt.session_idは作成後変更不可。session.goal_idsの変更で既存promptの参照を壊さない。親リソースに参照が残るDELETEは409 reference_in_use（順序所属だけは自動除去）。暗黙のデータcascade削除は禁止。

external_idがあるSessionは(client, runtime_idまたはnull, external_id)を一意にし重複POSTは409 duplicate_session（既存IDを返す）。未設定external_idは別セッションとして扱う。observed_atを更新する観測PATCHで既存より古い観測値は409 stale_observation。sentのpromptはsent_at必須、draftはsent_atなし。draft→sentへの更新は許可、sent後は本文・送信先・関連Goal・送信日時・種別・作成者・supersedesを変更不可、draftへの逆戻り不可。誤登録のDELETEは可能（参照制約を満たすこと）。

## 4. 順序は独立のデータ

priority、rank、score、weight等の優先度属性、数値指定による移動、優先度分類を導入しない。順序はID配列の並びのみで表現する。先頭が最優先。DB内部の順序表現はAPIに露出しない。順序はレコード本体と独立したrevisionを持つ。順序変更で個々のレコードのmetadataを更新しない。

固定collection（任意IDのcollection作成は禁止）:

- projects: 全Projectの順序。Projectの作成時は末尾へ、削除時は除去。paused/archivedも含む。表示フィルタで元の順序を変更しない。
- projects:<project_id>:goals: 当該Projectの全Goal。Project作成時は空で生成、Goal作成時は末尾、削除時は除去。Project削除時は空のcollectionを除去。
- agents: 全Agentの順序。作成時末尾、削除時除去。
- goals:<goal_id>:agents: Goalに適したAgentの任意部分集合。Goal作成時に空で生成、Goal削除時に除去。Agent削除時は全関連collectionから除去。
- next_actionはGoalのテキストとして保持する。独立したactionsリソースは追加しない。

URLの :id にcollectionキー全体を1 path segmentとして指定する（例 projects%3A<UUID>%3Agoals）。一覧取得は各collectionの順序とmetadataを返す。

GET /orders および /orders/:id。PUT /orders/:id は全体置換（items: UUID[], revision, updated_by）。PATCH /orders/:id は以下のいずれか一つのop、revision、updated_byを指定する。未知フィールドは禁止。

| op | payload | 効果 |
| --- | --- | --- |
| move | id と before/after/position(first/last) のいずれか一つ | 要素を除いた後に指定位置へ挿入。他の相対順序を維持 |
| swap | ids: [UUID, UUID] | 異なる2要素のみ交換 |
| insert | id と before/after/position のいずれか一つ | 未所属の適格要素を挿入 |
| remove | id | 所属要素を除外 |

insert/removeは任意部分集合(goals:<goal_id>:agents)のみ。全件collectionはリソースCRUDで所属が決まるため拒否する。PUTも全件collectionでは現所属の完全な順列のみ許可。別collectionの要素、存在しないID、重複、欠落、対象自身をanchorとするmove、未所属anchor/対象、同一IDのswapは422 invalid_order。挿入先が空ならfirst/lastのみ。順序配列最大256要素。上限到達時に所属が増えるリソース作成も503 storage_limit_reachedで原子的に拒否する。同じ順序に終わる有効な変更は200、revisionと日時は変更しない。指定revisionが古ければno-opでも409 revision_conflict。

## 5. HTTP契約

base: https://rebuildup.dev/api/v1/management。既存Hono境界に登録する。6種類の通常resourceは GET /<resource> (list), POST /<resource> (create), GET /<resource>/:id, PATCH /<resource>/:id, DELETE /<resource>/:id。POSTはupdated_byを含みserver metadataを受け取らない。PATCHはrevisionとupdated_byを必須とする部分更新、欠落は保持、明示nullはnullableのみ消去。DELETEはIf-Match: "<revision>" と X-Updated-By を必須とする（その他body不要）。すべての更新は競合検出を強制する。POST 201 + Location + 作成record、GET/PATCH/PUT 200 + record、DELETE 204。存在しないIDは404。listは {items,next_cursor}、limit default 50 max 100、opaque cursorでID昇順（順序自体はordersが正本）。goalsはproject_id/status、sessionsはproject_id/goal_id/kind/client/status、promptsはsession_id/goal_id/status、projectsはstatus、agents/runtimesはavailabilityで絞り込み可能。未知query拒否。/ordersは同じページング契約。

GET /snapshot は6リソース全件とorders全件をそれぞれ配列として返す（{projects,goals,sessions,prompts,agents,runtimes,orders,as_of}）。同一DBの一貫した読取時点で作る。サーバーが評価・集計・推論した値は追加しない。空なら各配列を空にする。GET /openapi.json は全ルート、認証不要、入力/出力/列挙/制限/エラー/操作例を定義した機械可読契約を返す。実装と別の手書き定義がドリフトしないよう契約テストを持つ。

エラーは既存JSON error規約に従い、400 invalid_body/invalid_query（JSON不正や必須項目欠落）、404 not_found、409 revision_conflict/reference_in_use/duplicate_session/stale_observation、413 payload_too_large、415 unsupported_media_type、422 invalid_reference/invalid_order/invalid_value、429 rate_limited (Retry-After: 60)、503 storage_limit_reached / temporarily_unavailable。競合時は再GET→判断→再更新。エラーに入力本文を反映しない。

## 6. 永続化と濫用対策

既存Workers/Hono/D1を使用。新規サービス不要。D1にmanagement専用テーブル、SQL parameter binding、schema validation。順序はD1上のID JSON配列＋revisionで保持してよい。参照整合性、record作成/削除と関連order更新、quota確認と書き込み、revision比較と更新は原子的に成立させる。D1 batch等の実際の原子性に基づき、CAS失敗後に後続変更がcommitされないことをテストする。読み→無条件書き込みは禁止。複数のorderを変更する削除もall-or-nothing。全件snapshotも同一読取スナップショット。公開用src/projectsとは分離し、HTTP境界・依存方向・migration・privacy・CORS/CSRF・cache・API catalog・threat modelの現行契約と矛盾しないよう正本/実設定/検査を同時更新する。

初期の有限予算（実データ投入前の設計値）:
- Management専用rate limit: trusted Cloudflare接続元IPごとに read 120/min、write 30/min、snapshot 6/min（readにも算入）。既存公開機能のバケットと隔離。接続元情報を信頼できない場合は共通のunknown bucketで制限、任意X-Forwarded-Forを信頼しない。rate limiter障害時は503でfail closed。分散IP攻撃の完全防止は保証しない。
- JSON body 32768 bytes以下。Content-Lengthだけに依存せず実読取を制限。各保存record最大16384 bytes、order最大256 IDs。全体でrecord+order 2048件かつ正規化JSONの総量2 MiB以下（metadata含む）。上限をDBで原子的に検証。削除は容量上限で拒否しない。snapshotはこの上限と有限の応答オーバーヘッドで制限する。quotaは管理データの論理量で、D1物理容量を保証する値ではない。
- bodyやURL、プロンプト、入力中のsecretをログに出さない。status/code/request IDのみに制限。異常時も公開用DBレコードを更新しない。
- 既存のD1バックアップ/復旧方針に管理データを含める。バックアップも公開データとは別の管理対象とする。匿名公開APIは復旧・変更の真正性を保証しない。保存された実指示を自動実行するクライアントは禁止。

## 7. 受入条件 / Proof

AC1: 認証ヘッダーなしの独立2クライアントが全resourceのCRUD、参照、フィルタ、一覧pagination、snapshotをlocal workerd/D1上で実行し、read-backが一致する。CookieやAPI key必須のhidden pathなし。CSRFの既存同一originルールを維持。
AC2: projects, goals, agentsの順序とgoal別agent部分集合でmove(first/last/before/after), swap, insert/remove, PUTを検証。例 [A,B,C,D] のCをAの前にmove→[C,A,B,D]、A/C swap→[C,B,A,D]。レコードの内容/revisionは不変。無効操作・古いrevision・no-op・作成削除による所属変更・複数orderの原子性を検証。
AC3: 2クライアントの同一revision並行更新で一方のみ成功、失敗側の副作用ゼロ。参照不整合、重複external ID、古い観測、sent本文の上書き、quota競合を拒否する。snapshotの読取整合性を検証。
AC4: 過剰read/write/snapshot、巨大body、容量/件数上限、IP偽装、limiter障害、未知キー、SQL注入、外部URLを取得しないこと、secret形式拒否、ログ非露出、no-store/noindexを合成fixtureで検証。既存ルートの認証・CSRF・rate limit・公開データに回帰なし。匿名で第三者も変更できることを偽装しない。
AC5: OpenAPIに全契約を記載し実HTTPとの一致をテスト。実データを使わず、別クライアントがプロジェクト/Goal/設計セッション/実行セッション/実送信prompt/agent/runtimes/順序を登録し、他方が取得・変更・削除できる最小利用例を記録。
AC6: 変更範囲の型検査・静的検査・局所契約テストと結果をPRに提示。全体E2E/production build/deploy/実機/本番データ投入はticket proofではなく後続release gate。未実施は明記。既存のrequired CIおよびリリース承認境界を変更しない。

本契約が判断の正本。実装に必要な既存規約との矛盾は正本と検査設定で解消し、起動プロンプトだけで例外を作らない。実装で未確定のセマンティクスを発見した場合は本Issue/Specを更新し理由を記録し、未承認の公開範囲拡大・認証追加・自動実行は行わない。
