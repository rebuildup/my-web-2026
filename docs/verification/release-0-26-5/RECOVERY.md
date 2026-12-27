# 詳細を開いた後、同じ作品から比較を再開できるか

## Goal

映像や開発の詳細を読んだあと、一覧のどこまで見たかを失わずに次を選ぶ。#1556・#1740 の[追加した棄却条件](https://github.com/rebuildup/my-web-2026/issues/1740#issuecomment-8098719961)を適用。[見方を選ぶまでの評価と本番の画像](GALLERY.md)の続きです。

## Proof

[修正前](https://github.com/rebuildup/my-web-2026/commit/12da7ab707d00ff6fc4669854c657217337864dd) は、開発の ac-test へ進み、戻って再試行すると一覧の先頭の ty-plus が出ました。URL と見出しが合い、ページ内検索で作品が見つかっても、選んだ場所から比較を続けられません。失敗前に一度スクロール位置が合うだけで通る検査を撤回しました。

[修正後の #1667](https://github.com/rebuildup/my-web-2026/commit/826c0a78f3fab95462f984d8f5b3410c4eabdcb3) では、単発の通信失敗は最初の一覧の GET に限り1回だけ再取得。続く失敗は一覧内で案内し、再操作で公開中の一覧を読みます。履歴と見方と作品、選んだ絵か題の対応が残っていれば、その操作位置に戻します。定型のデータ利用案内は表示を残し、一覧と無関係な通信をなくしました。

- ブラウザ側で「戻る」の一覧 GET または案内 GET だけを1.7秒遅らせて503を返しました。公開中の障害の発生率や原因を推定する検査ではありません。処理が落ち着いてから、見方・題・実際のリンク先・読み込まれた絵と対応・重なり・同じ詳細の再表示を照合。スクロールで救済した場合は失格です。
- 一覧を連続して止めた条件で、前は1回で画面全体が503。再試行で選択位置は390で上端373→5,466、1280で311→4,357。後は2回目の失敗で一覧内に再試行が出ます。押すと各373・311に戻りフォーカスも復帰。ページ移動や絞り込み、取消、Retry-After、公開対象から外れた場合には過去の一覧のまま再開させません。[取得の検査](https://github.com/rebuildup/my-web-2026/blob/826c0a78f3fab95462f984d8f5b3410c4eabdcb3/src/portfolio/components/gallery/catalogue-request.test.ts) ／ [復帰の検査](https://github.com/rebuildup/my-web-2026/blob/826c0a78f3fab95462f984d8f5b3410c4eabdcb3/src/portfolio/components/gallery/return.client.test.tsx)
- #1667 に #1610 の表紙と #1743 の画面変更を一時合成。前の tree は `6b7514c39bc0cf238b2fd1e5d23d74e4a543ca44`、後は `dcbdac189d277a1bf7a26bc439ff4d23b66b723f`。両方とも配信用と同じクライアント出力を照合し、読み取り限定で同一の公開画像を使用。高さ900、明色、初回に拒否、390はタッチ・1280はマウス。外部リクエストと書き込みを遮断。実運用への統合・配備なし。
- 版を伏せた並べ替えで画面を読み直しました。mac 単独の事後評価です。390では、明るい前作と黒い端末の間に間隔があり、ac-test の説明と GitHub が次の改ページの手前でまとまります。1280では同じ行の左の用途と右の操作画面で選べます。再試行直後に選択枠が現れるので、別の作品から探し直す必要がありません。失敗中のPCには大きな空白が残り、取得できるまでは個々の内容を比較できません。

### 390 × 900

| 開発から ac-test を選択 | 戻ると全面が失敗 | 旧案の「再試行」後 |
| --- | --- | --- |
| [<img src="recovery/hardBefore/development-ac-test-390-pick.png" width="155" alt="開発の ac-test">](recovery/hardBefore/development-ac-test-390-pick.png) | [<img src="recovery/hardBefore/development-ac-test-390-back.png" width="155" alt="一覧と選択状態がない">](recovery/hardBefore/development-ac-test-390-back.png) | [<img src="recovery/hardBefore/development-ac-test-390-retry.png" width="155" alt="先頭の別作品に戻る">](recovery/hardBefore/development-ac-test-390-retry.png) |

| 修正後の一覧の失敗 | 再試行で選択位置を復元 | その場から同じ詳細へ |
| --- | --- | --- |
| [<img src="recovery/hardMarks/development-ac-test-390-back.png" width="155" alt="取得できないのは一覧">](recovery/hardMarks/development-ac-test-390-back.png) | [<img src="recovery/hardMarks/development-ac-test-390-retry.png" width="155" alt="ac-test にフォーカス">](recovery/hardMarks/development-ac-test-390-retry.png) | [<img src="recovery/hardMarks/development-ac-test-390-reopened.png" width="155" alt="選び直した ac-test">](recovery/hardMarks/development-ac-test-390-reopened.png) |

| どこを失敗させたか | 修正前 | 修正後 |
| --- | --- | --- |
| 1回目の一覧 | [全面の失敗](recovery/loadBefore/development-ac-test-390-back.png) → [再試行後](recovery/loadBefore/development-ac-test-390-retry.png) | [1回再取得](recovery/loadMarks/development-ac-test-390-back.png) → [再び詳細](recovery/loadMarks/development-ac-test-390-reopened.png) |
| 連続した一覧 | [最初の詳細](recovery/hardBefore/development-ac-test-390-detail.png) → [GitHub 入口](recovery/hardBefore/development-ac-test-390-source.png) → 上表 → [手動で元の位置へ](recovery/hardBefore/development-ac-test-390-rescrolled.png) | [最初の選択](recovery/hardMarks/development-ac-test-390-pick.png) → [詳細](recovery/hardMarks/development-ac-test-390-detail.png) → [同じ入口](recovery/hardMarks/development-ac-test-390-source.png) → 上表 |
| 定型の案内の取得 | [一覧200でも全面が失敗](recovery/noticeBefore/development-ac-test-390-back.png) → [再試行後](recovery/noticeBefore/development-ac-test-390-retry.png) | [不要な取得なし](recovery/noticeMarks/development-ac-test-390-back.png) → [再び詳細](recovery/noticeMarks/development-ac-test-390-reopened.png) |

### 1280 × 900

| 開発から ac-test を選択 | 戻ると全面が失敗 | 旧案の「再試行」後 |
| --- | --- | --- |
| [<img src="recovery/hardBefore/development-ac-test-1280-pick.png" width="302" alt="開発の ac-test">](recovery/hardBefore/development-ac-test-1280-pick.png) | [<img src="recovery/hardBefore/development-ac-test-1280-back.png" width="302" alt="一覧と選択状態がない">](recovery/hardBefore/development-ac-test-1280-back.png) | [<img src="recovery/hardBefore/development-ac-test-1280-retry.png" width="302" alt="先頭の別作品に戻る">](recovery/hardBefore/development-ac-test-1280-retry.png) |

| 修正後の一覧の失敗 | 再試行で選択位置を復元 | その場から同じ詳細へ |
| --- | --- | --- |
| [<img src="recovery/hardMarks/development-ac-test-1280-back.png" width="302" alt="取得できないのは一覧">](recovery/hardMarks/development-ac-test-1280-back.png) | [<img src="recovery/hardMarks/development-ac-test-1280-retry.png" width="302" alt="ac-test にフォーカス">](recovery/hardMarks/development-ac-test-1280-retry.png) | [<img src="recovery/hardMarks/development-ac-test-1280-reopened.png" width="302" alt="選び直した ac-test">](recovery/hardMarks/development-ac-test-1280-reopened.png) |

| どこを失敗させたか | 修正前 | 修正後 |
| --- | --- | --- |
| 1回目の一覧 | [全面の失敗](recovery/loadBefore/development-ac-test-1280-back.png) → [再試行後](recovery/loadBefore/development-ac-test-1280-retry.png) | [1回再取得](recovery/loadMarks/development-ac-test-1280-back.png) → [再び詳細](recovery/loadMarks/development-ac-test-1280-reopened.png) |
| 連続した一覧 | [最初の詳細](recovery/hardBefore/development-ac-test-1280-detail.png) → [GitHub 入口](recovery/hardBefore/development-ac-test-1280-source.png) → 上表 → [手動で元の位置へ](recovery/hardBefore/development-ac-test-1280-rescrolled.png) | [最初の選択](recovery/hardMarks/development-ac-test-1280-pick.png) → [詳細](recovery/hardMarks/development-ac-test-1280-detail.png) → [同じ入口](recovery/hardMarks/development-ac-test-1280-source.png) → 上表 |
| 定型の案内の取得 | [一覧200でも全面が失敗](recovery/noticeBefore/development-ac-test-1280-back.png) → [再試行後](recovery/noticeBefore/development-ac-test-1280-retry.png) | [不要な取得なし](recovery/noticeMarks/development-ac-test-1280-back.png) → [再び詳細](recovery/noticeMarks/development-ac-test-1280-reopened.png) |

### 障害を作らず別の種類・ページで再検査

| 見方と選択した対象 | 390 | 1280 |
| --- | --- | --- |
| 全ての作品 ／ ac-test | [選択](recovery/recoverTripsMarks/all-ac-test-390-pick.png) → [詳細](recovery/recoverTripsMarks/all-ac-test-390-detail.png) → [戻った一覧](recovery/recoverTripsMarks/all-ac-test-390-back.png) → [再操作](recovery/recoverTripsMarks/all-ac-test-390-reopened.png) | [選択](recovery/recoverTripsMarks/all-ac-test-1280-pick.png) → [詳細](recovery/recoverTripsMarks/all-ac-test-1280-detail.png) → [戻った一覧](recovery/recoverTripsMarks/all-ac-test-1280-back.png) → [再操作](recovery/recoverTripsMarks/all-ac-test-1280-reopened.png) |
| 開発 ／ ac-test | [選択](recovery/recoverTripsMarks/development-ac-test-390-pick.png) → [詳細](recovery/recoverTripsMarks/development-ac-test-390-detail.png) → [戻った一覧](recovery/recoverTripsMarks/development-ac-test-390-back.png) → [再操作](recovery/recoverTripsMarks/development-ac-test-390-reopened.png) | [選択](recovery/recoverTripsMarks/development-ac-test-1280-pick.png) → [詳細](recovery/recoverTripsMarks/development-ac-test-1280-detail.png) → [戻った一覧](recovery/recoverTripsMarks/development-ac-test-1280-back.png) → [再操作](recovery/recoverTripsMarks/development-ac-test-1280-reopened.png) |
| 映像の2ページ目 ／ alice | [選択](recovery/recoverTripsMarks/video-alice-390-pick.png) → [詳細](recovery/recoverTripsMarks/video-alice-390-detail.png) → [戻った一覧](recovery/recoverTripsMarks/video-alice-390-back.png) → [再操作](recovery/recoverTripsMarks/video-alice-390-reopened.png) | [選択](recovery/recoverTripsMarks/video-alice-1280-pick.png) → [詳細](recovery/recoverTripsMarks/video-alice-1280-detail.png) → [戻った一覧](recovery/recoverTripsMarks/video-alice-1280-back.png) → [再操作](recovery/recoverTripsMarks/video-alice-1280-reopened.png) |
| デザインの2ページ目 ／ blue-white-design | [選択](recovery/recoverTripsMarks/design-blue-white-design-390-pick.png) → [詳細](recovery/recoverTripsMarks/design-blue-white-design-390-detail.png) → [戻った一覧](recovery/recoverTripsMarks/design-blue-white-design-390-back.png) → [再操作](recovery/recoverTripsMarks/design-blue-white-design-390-reopened.png) | [選択](recovery/recoverTripsMarks/design-blue-white-design-1280-pick.png) → [詳細](recovery/recoverTripsMarks/design-blue-white-design-1280-detail.png) → [戻った一覧](recovery/recoverTripsMarks/design-blue-white-design-1280-back.png) → [再操作](recovery/recoverTripsMarks/design-blue-white-design-1280-reopened.png) |
| デザインの2ページ目 ／ design-001 | [選択](recovery/recoverTripsMarks/design-design-001-390-pick.png) → [詳細](recovery/recoverTripsMarks/design-design-001-390-detail.png) → [戻った一覧](recovery/recoverTripsMarks/design-design-001-390-back.png) → [再操作](recovery/recoverTripsMarks/design-design-001-390-reopened.png) | [選択](recovery/recoverTripsMarks/design-design-001-1280-pick.png) → [詳細](recovery/recoverTripsMarks/design-design-001-1280-detail.png) → [戻った一覧](recovery/recoverTripsMarks/design-design-001-1280-back.png) → [再操作](recovery/recoverTripsMarks/design-design-001-1280-reopened.png) |
| 全体の3ページ目 ／ aulymo-v03 | [選択](recovery/recoverTripsMarks/all-aulymo-v03-390-pick.png) → [詳細](recovery/recoverTripsMarks/all-aulymo-v03-390-detail.png) → [戻った一覧](recovery/recoverTripsMarks/all-aulymo-v03-390-back.png) → [再操作](recovery/recoverTripsMarks/all-aulymo-v03-390-reopened.png) | [選択](recovery/recoverTripsMarks/all-aulymo-v03-1280-pick.png) → [詳細](recovery/recoverTripsMarks/all-aulymo-v03-1280-detail.png) → [戻った一覧](recovery/recoverTripsMarks/all-aulymo-v03-1280-back.png) → [再操作](recovery/recoverTripsMarks/all-aulymo-v03-1280-reopened.png) |

戻った URL と今見ていた作品の対応、位置と再操作を全経路で確認しました。2ページ目以降はリンクからの再訪も確認。映像の再生、アプリ取得後の実行、更新で選択した作品自体が消えた場合の配備後の実測、後続の文字拡大修正を含む凍結候補はこの画像では判定できません。
