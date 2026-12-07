# 船内伝言板 | Crew Message Board

2026-12-07 初版。PMOが全体を整理し、各部門は担当する依頼・結果を記録する。POは判断と動作確認の感想に集中する。

## PO判断待ち
現在、この初期整理で新たにPO判断を求める事項はなし。リリース判断は受入結果が揃った時点で扱う。

## 未伝達・伝達状況未確認
現在、送信先への到達を確認できた新規依頼はなし。過去のチャットで提示した依頼の伝達有無は推測しない。以下の対応中の項目は既存作業の参照であり、新たな実装指示ではない。

## 対応中・未完了（既存作業の参照）

| 管理ID | 担当 | 内容 | 関連 | 状態 |
| --- | --- | --- | --- | --- |
| C01-QA-010 | QA / PO | サイクル1受入・公開環境・iPhone確認、P02と削除警告の確認 | [#10](https://github.com/laitoncitron/quete-de-100-jours/issues/10), [#8](https://github.com/laitoncitron/quete-de-100-jours/pull/8), [#26](https://github.com/laitoncitron/quete-de-100-jours/pull/26) | 受入未完了 |
| C01-QA-027 | QA / BA | 読み込み不能データの保護 | [#27](https://github.com/laitoncitron/quete-de-100-jours/issues/27) | 未解決 |
| C01-QA-028 | QA / BA | 出航準備の未保存入力保護 | [#28](https://github.com/laitoncitron/quete-de-100-jours/issues/28) | 未解決 |
| C01-QA-029 | QA / DEV | データ移行・互換性 | [#29](https://github.com/laitoncitron/quete-de-100-jours/issues/29) | 未解決 |
| C01-QA-030 | QA / DEV | 日付変更・Safari復帰 | [#30](https://github.com/laitoncitron/quete-de-100-jours/issues/30) | 未解決 |
| C01-QA-031 | QA / BA | クエスト0 / 0表示 | [#31](https://github.com/laitoncitron/quete-de-100-jours/issues/31) | 未解決 |

担当欄は初期の整理案であり、正式な割当・着手指示ではない。PMOが既存Issueと照合して更新する。サイクル2以降の候補はIssue一覧を参照し、承認なしに着手しない。

## 保留
- [#18](https://github.com/laitoncitron/quete-de-100-jours/issues/18)：JSONバックアップ・復元の前倒しはPO判断で保留。機能の方針は維持。
- [#17](https://github.com/laitoncitron/quete-de-100-jours/issues/17)：宝箱は後続サイクル。

## 完了履歴
- PR #7、#8：P02仕様・実装の取り込み済み（受入は別）。
- PR #24、#25：運営方針・PO承認仕様の取り込み済み。
- PR #26：削除警告・保存リスク案内の実装取り込み済み（受入は別）。
- PR #32：QA文書取り込み済み（独立テスト実施完了を意味しない）。

## 運用ルール
- GitHubのIssue・PR・仕様書を正本とし、伝言板は未完了作業と次の行動の索引とする。個人の航海日誌や秘密情報は公開リポジトリに記載しない。
- 依頼ID、依頼元・先、依頼内容、関連Issue/PR、伝達状態、対応状態を記録する。既存Issueがあれば再利用する。
- 依頼文はコピー可能にし、伝達済みチェックを付ける。チェックは記録先にも反映する。伝達確認が取れない場合は未確認とする。
- 報告を受けたら依頼IDを照合し、重複報告では新規依頼を出さない。受領と完了を区別する。
- PMOは未完了を引き継ぎ、完了したものは通常の作業一覧から履歴へ移す。
- POへの質問は判断が必要なときだけ。承認済みの事項を再確認しない。報告のみなら返信不要。POの動作確認の感想は担当部門が整理する。
- 各部門は作業開始時に最新の伝言板と関連Issue/PRを確認し、終了時に結果を記録する。アクセスできない場合はPOに必要最小限の伝達を依頼する。
- 各部門の自動起動や自動通知を前提としない。未承認の仕様変更・実装開始・マージは行わない。
