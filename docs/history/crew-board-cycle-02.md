# Cycle_2 船内伝言板アーカイブ（2026-12-13〜12-19）

旧 `CREW-BOARD.md` の記録を2026-12-20に退避。記録当時の状態・役割名・ルールをそのまま残す歴史資料であり、現行の着手指示・品質判定ではない。現状は対応するIssue/PRと現行ボードを参照。

Cycle_2に実際に日付付きで追記された記録のみ。その他の実績は各Issue/PRが正本。

---

## QA-C02-040 追記｜ミカ（QA）：iOS Chrome/Safari 1分チェックリスト案内（2026-12-19 時点の作業メモ）

- **担当欄更新案**：QA / ミカ（既存 `QA-C02-040・041` 連動・未確定のPR差分は要確認）
1. **確認対象**：`CREW-BOARD.md` 起点の PR #40（#11〜#14）、連動候補 #18 / #27 / #29 / #10 / #30（PR #40 本文・最新diffはアクセス制限により未確認）
2. **発見した問題・境界値リスク**：別タブ・旧版データの書き戻し（高・仕様確認/連動）、会議開放/確定時刻・最終週境界（高・仕様確認）、iOS Chrome/Safari 間の保存分離・下部ボタン隠れ（中・UX/境界値）
3. **PO実機確認チェックリスト**：iOS Chrome で短文入力→再読込→別タブ復帰→下部ボタン確認のあと、同一URLをSafariで比較（1分・4ステップを関連チケットへ案内済み）
4. **次の担当への引き継ぎ**：エル（BA）へ境界・参照値確認、パスカル（DEV）へ競合保護方針、オニキス（QA自動化）へ境界値テスト要否、ぺるる（PMO）へPR #40 状態と担当欄反映

---

## Cycle_2 終了確認（2026-12-20 JST、PMO）

マイルストーン2のままクローズ済み。現行の担当キューから除外し、再確認は必要な後続差分のみ。

- [#12](https://github.com/laitoncitron/quete-de-100-jours/issues/12) DAY99までの朝夜日誌：PR #80取り込み済み。Mac Chromeの過去記録・再読込保持をPO確認。[終了判定](https://github.com/laitoncitron/quete-de-100-jours/issues/12#issuecomment-7887584510)。
- [#27](https://github.com/laitoncitron/quete-de-100-jours/issues/27#issuecomment-7887584331) 異常時保護：PR #70取り込み済み、技術QA・承認記録照合。残る原本回収の条件は#11/#66に引継ぎ。
- [#29](https://github.com/laitoncitron/quete-de-100-jours/issues/29#issuecomment-7887584134)・[#66](https://github.com/laitoncitron/quete-de-100-jours/issues/66#issuecomment-7887635432) データ互換とJSON移行：旧版取り込み・旧週閲覧・新版書出しをPO確認。架空データ復元のQA再利用、本人実データの再取込は未実施・不要。
- [#65](https://github.com/laitoncitron/quete-de-100-jours/issues/65#issuecomment-7887584674) 残存QA証跡：回帰文書との紐付け確認。既済PO操作を反復しない。
- QA-C02-040：旧PR #40はmerged。別タブ・旧版の書戻しは#29、会議境界・参照値は#11へ引継ぎ済み。旧PRのレビュー再開不要。

Cycle_3への持越し：#11/#13/#31/#47/#49。新規計画対象は#15/#92。詳細は各Issueを正本とし、現行ボードに掲載する。#31はPO表示受入済みだが最終QA未完了のため閉鎖対象外。

