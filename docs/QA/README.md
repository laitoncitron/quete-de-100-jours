# QA部門の運用
2026-12-07 PO承認に基づく初期整備。要件の正本は ../requirements.md。QAは独立評価を行い、仕様・実装を独断で変更しない。POが最終承認、BAが仕様、DEVが実装・開発者テスト、PMOが進捗と優先順位、QAが品質分析・テスト設計・再確認を担当。
## 管理
- QAタスクには既存ラベル QA を付与し、課題種類のラベルも併用する。重大度（高・中・低）と優先度は別。既存Issueを再利用する。
- サイクル別フォルダ cycle1/, cycle2/ …に review.md、acceptance-tests.md、results.md を置く。Issueを進捗・実施結果の正本にし、results.mdは判定時点のスナップショット。
- regression/ は過去機能の共通回帰観点、handover/ は次サイクルの未解決事項と依存関係。新規受入と回帰を混同しない。
- 指摘は分類、重大度、根拠、条件、影響、対応案、担当、検証状態を記載。静的レビュー・DEV報告・独立実行・実機を区別。
- 公開リポジトリのため実際の個人記録・秘密情報を登録しない。架空データのみ。破壊的テストは隔離環境。
- 文書はPRでレビュー、PO承認後にマージ。Issue起票は実装指示ではない。
## 文書一覧
- [サイクル1レビュー](cycle1/review.md)
- [受入テスト](cycle1/acceptance-tests.md)
- [結果](cycle1/results.md)
- [共通回帰](regression/checklist.md)
- [データ互換性](regression/data-compatibility.md)
- [次サイクル引継ぎ](handover/next-cycle.md)
