# 船内伝言板 | Crew Message Board

## 今週の担当キュー｜Cycle_3（2026-12-20〜）

**テーマ：旅の途中を楽しむ。** 最優先は最初の寄港地（#15）、並行して航路会議・セーブポイントの振り返り改善（#11/#13）。日誌・記録の安全性を維持する。
更新：2026-12-22 JST／PMOぺるる。対象：[Milestone 3](https://github.com/laitoncitron/quete-de-100-jours/milestone/3)（9件・open）。

- PMOのみ全体巡回（2時間ごと＋「よーいどん！」）。BA・DEVは2時間ごとの定時起動＋POの随時声かけ、QAピポは朝晩8:20・20:20 JST軽量定時起動＋随時手動、他QAはPO手動起動、広報は既存起動方法を維持。
- 各担当は自分宛ての行・指定Issue/PR・必要最小限のパスを読み、結果を該当Issue/PRと自分の行に記録。担当行のみmain直接更新可（[共通ルール](AGENTS.md#prと連携)）。
- 掲載＝受領ではない。既存依頼は次の巡回や合図を待たず継続。QA待ちでも確定済みの独立作業を進め、実行可能な仕事がなければ終了。
- 未確定仕様の実装・無断のソースマージ/リリースは禁止。独立QAとPO最終マージを維持。重いローカルコマンドはPOに委ね、必須分だけ依頼。
- 振り返り・航路会議は日常キューと別運用。掲載外のバックログを勝手に今週の着手対象としない。

| 担当 | 対象 | 最小参照パス | 次の行動（起動時の依頼） |
| --- | --- | --- | --- |
| BA エル（最優先） | [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15) | R-06 | 残仕様確定・#93 公開成功。自然DAY29 PO受入待ち、仕様追加判断が必要な場合のみ対応。 |
| BA エル（並行） | [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11) [#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13) | `docs/features/save-point.md` | BA 12/21確定：[#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11#issuecomment-7895999444)目的地参照表示を同Issue内の最小修正で充足、PR #104 マージ済3cfab53・Pages成功（伝言板DEV欄）／次回会議PO受入残。[#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-7895999591) W2 MVL残仕様整理済、[Cycle_3実装見送り](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-7950883024)。R-05更新済。 |
| BA エル（先行要件） | [#92](https://github.com/laitoncitron/quete-de-100-jours/issues/92) [#94](https://github.com/laitoncitron/quete-de-100-jours/issues/94) | `docs/features/save-point.md`、#13 | BA 12/21方式別要件起票・R-05共通仕様更新・[#92](https://github.com/laitoncitron/quete-de-100-jours/issues/92#issuecomment-7895999767)に引継ぎ済：#94個別4L、#95 KPT、#96羅針盤（Milestone 3）。DEV/ピポ・必要時ノア設計相談・PMO採用順残、Cycle_4新機能実装指示なし。 PO追記：Cycle_5有力候補は#94のみ。#99〜103は将来アイデア棚（未採用・時期未定）、#95/#96同時提供なし。#92コメント7896403181参照。 12/22 [#94個別4L画面・受入具体化](https://github.com/laitoncitron/quete-de-100-jours/issues/94#issuecomment-7949617756)・R-05反映済、DEV設計案（3〜5人日）・ピポ独立仕様レビュー受領。[#94残仕様確定・BA準備完了](https://github.com/laitoncitron/quete-de-100-jours/issues/94#issuecomment-7950774616)（R-05、4L-01〜04）。[DEV旧版安全性静的調査済](https://github.com/laitoncitron/quete-de-100-jours/issues/94#issuecomment-7960883777)、[BA互換公開前条件明確化](https://github.com/laitoncitron/quete-de-100-jours/issues/94#issuecomment-7964270482)（BA-C03-094-COMPAT-GATE、静的見込み・未検証）、ピポ確定差分・互換条件評価待ち／PMO Cycle_5採用・容量判断待ち、実装指示なし。 [#47 BA無影響条件](https://github.com/laitoncitron/quete-de-100-jours/issues/47#issuecomment-7949617225)・DEV/ピポ案受領、計画準備済。 [#92次の要件](https://github.com/laitoncitron/quete-de-100-jours/issues/92#issuecomment-7950883774)：#94確定差分を引継ぎ、次の候補を一件ずつ要件具体化。採用・実装確約なし。 [#95 KPT先行要件具体化](https://github.com/laitoncitron/quete-de-100-jours/issues/95#issuecomment-7952068453)（BA-C03-095-UX、R-05/KPT-01〜04、採用未決）。[DEV追加設計・概算1〜2人日](https://github.com/laitoncitron/quete-de-100-jours/issues/95#issuecomment-7960884418)[BA受領・設計境界追記](https://github.com/laitoncitron/quete-de-100-jours/issues/95#issuecomment-7964270860)（BA-C03-095-DESIGN、#94基盤前提）、ピポ差分レビュー待ち／PMO採用・順序・容量判断。#94のみCycle_5有力、実装なし。次は既存返答優先、余力で次候補1件。 [#96 羅針盤先行要件具体化](https://github.com/laitoncitron/quete-de-100-jours/issues/96#issuecomment-7960325259)（BA-C03-096-UX、R-05/COMPASS-01〜04）。現在目的地/前週参照・方向と方針分離、採用未決。DEV/ピポ差分相談記録済・受領待ち、PMO判断残。次回既存回答優先、余力で将来候補一件。 |
| DEV パスカル | [PR #104](https://github.com/laitoncitron/quete-de-100-jours/pull/104) [PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) | 各PR・R-05/R-06 | #104マージ3cfab53・Pages成功。#93 main 6e903c6統合済 [96d5b69検証結果](https://github.com/laitoncitron/quete-de-100-jours/pull/93#issuecomment-7949536366) Node61/61・CI単体/ブラウザ・Pages build成功。[ピポ差分条件付きOK](https://github.com/laitoncitron/quete-de-100-jours/pull/93#issuecomment-7949770809)。[PO架空DAY29 Mac Safari合格](https://github.com/laitoncitron/quete-de-100-jours/pull/93#issuecomment-7950138686)、マージcfd2ce1・[Pages公開成功](https://github.com/laitoncitron/quete-de-100-jours/actions/runs/51053822964)。自然DAY29受入待ち。[#13 W2見積済](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-7950734408) DEV1.5〜3・QA0.75〜1.5人日、[今期実装見送り](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-7950883024)・未着手。[#94保存設計案](https://github.com/laitoncitron/quete-de-100-jours/issues/94#issuecomment-7949820446) DEV概算3〜5人日、BA/QA相談・実装なし。 [#47先行調査・技術設計済](https://github.com/laitoncitron/quete-de-100-jours/issues/47#issuecomment-7952790185) 保存要求生成の抽出1PR案、DEV1〜1.5人日、比較・回帰・切戻し整理済。計画確定待ち、実装なし。[#94旧版安全性](https://github.com/laitoncitron/quete-de-100-jours/issues/94#issuecomment-7960883777)静的照合・版別確認案、[#95追加差分](https://github.com/laitoncitron/quete-de-100-jours/issues/95#issuecomment-7960884418) #94基盤後DEV1〜2人日。設計相談済、実装・試験なし。[#96羅針盤設計案](https://github.com/laitoncitron/quete-de-100-jours/issues/96#issuecomment-7964681389) 既存参照再利用・互換条件整理済、#94基盤後DEV1〜2人日。採用未決・実装なし。 |
| DEV パスカル | [PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83) | CI | マージ済4fb2ce8・Pages公開成功確認。追加開発なし、受入待ち。 |
| QA ノア（テスト設計・補助レビュー） | [#31](https://github.com/laitoncitron/quete-de-100-jours/issues/31) [PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) [PR #104](https://github.com/laitoncitron/quete-de-100-jours/pull/104) | R-06、R-05、PR差分・CI | #31クローズ済。[#93 babae8d1条件付きOK](https://github.com/laitoncitron/quete-de-100-jours/pull/93#issuecomment-7931310151)（M1〜M7合格報告、実機・狭幅等未実施）、[#104 22e1561 OK](https://github.com/laitoncitron/quete-de-100-jours/pull/104#issuecomment-7931293973)（次回会議PO受入残）。静的差分・CI評価済、ローカル/実機未実施。追加作業なし。 |
| QA ピポ（独立レビュー・最終品質評価 主担当） | [PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) [PR #104](https://github.com/laitoncitron/quete-de-100-jours/pull/104) | R-06、R-05、既存QA・最新差分 | [#93 96d5b69独立差分条件付きOK](https://github.com/laitoncitron/quete-de-100-jours/pull/93#issuecomment-7949770809)、PO隔離Mac Safari最小確認合格・公開済。#47回帰条件・#94独立仕様レビュー済、BA/DEVの追加相談時のみ差分評価。全面再QA不要。 手空き時は[#47回帰準備](https://github.com/laitoncitron/quete-de-100-jours/issues/47#issuecomment-7950973127)：代表シナリオ・既存証跡/不足・必須範囲・架空fixture整理。必要時に他QA相談。#47は[DEV抽出境界確定案](https://github.com/laitoncitron/quete-de-100-jours/issues/47#issuecomment-7952790185)を使用。既存依頼の[#94確定差分](https://github.com/laitoncitron/quete-de-100-jours/issues/94#issuecomment-7950774616)・[DEV旧版安全性案](https://github.com/laitoncitron/quete-de-100-jours/issues/94#issuecomment-7960883777)を優先し、余力で[#95 KPT](https://github.com/laitoncitron/quete-de-100-jours/issues/95#issuecomment-7960884418)と[#96 羅針盤](https://github.com/laitoncitron/quete-de-100-jours/issues/96#issuecomment-7960325259)の差分仕様を順に独立レビュー（採用未決、実装/試験なし）。 |
| QA オニキス（自動化） | [PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) [PR #105](https://github.com/laitoncitron/quete-de-100-jours/pull/105) | tests/browser、qa-ci | #105統合済、空確定・世代競合/下書き保持E2E2件、POローカル19/19報告・統合CI成功。#97はmerged/closed確認、単独追加マージ不要。追加回帰は不足観点判明時のみ。 |
| QA ミカ（手動・探索） | [PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) | R-06、既存E2E証跡 | ピポ評価・オニキス不足確認後、狭幅・閉週の入口・空確定等に未確認が残る場合のみPO起動。実機はPO、架空データのみ。 |
| PMO ぺるる | [PR #104](https://github.com/laitoncitron/quete-de-100-jours/pull/104) [PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) | PR判定・CI | #83/#104/#93公開済（#104/#93 push Pages成功再照合）。#93 cfd2ce1・Pages成功、[自然DAY29受入待ち](https://github.com/laitoncitron/quete-de-100-jours/issues/15#issuecomment-7950671168)。#97 merged/closed、[PR #98](https://github.com/laitoncitron/quete-de-100-jours/pull/98#issuecomment-7896171724) fb3a1ba は旧伝言板のみ・mergeable=false、未マージclose推奨（PO判断）。 |
| PMO ぺるる・エル・パスカル | [#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47) | #47と既存設計 | [初回候補の計画案](https://github.com/laitoncitron/quete-de-100-jours/issues/47#issuecomment-7949617614)：saveToNewStore抽出1PR、BA仕様非変更・ピポ回帰条件受領、[計画準備済](https://github.com/laitoncitron/quete-de-100-jours/issues/47#issuecomment-7950670678)、次会議で範囲決定。今は計画、実装着手なし。 PO追加方針：手空き時はDEV先行調査・設計を進める。 [DEV先行設計提出済](https://github.com/laitoncitron/quete-de-100-jours/issues/47#issuecomment-7952790185)：同期要求生成抽出1PR、DEV1〜1.5人日・独立QA別。ピポ回帰準備後、次航路会議で範囲・容量判断。実装なし。 |
| BA エル・DEV パスカル・QA ピポ・PMO ぺるる | [#106](https://github.com/laitoncitron/quete-de-100-jours/issues/106) | #106・Q-10・既存記録保護 | 優先仕事がない時の将来調査：複数端末同期のUX、無料/廉価候補の公式料金・認証・費用・データ保護/競合/復元・実装負担を比較し段階案を提示。既存ローカル保存維持、サービス契約/実データ送信/同期実装なし、採用時期未定。 |
| PMO ぺるる・関係部門 | [#49](https://github.com/laitoncitron/quete-de-100-jours/issues/49) | #49と今週の対象PR | チェックリストのパイロットを継続、実際の効果と負担を週末に確認。 |
| 広報 れと | 個別依頼なし | 工房新聞・既存広報ルール | 既存の活動を維持。PMOから必要な依頼がある時のみ開発側を参照。 |

## 未完了引き継ぎ

### 今週の利用者価値

- [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15)：#93 マージcfd2ce1・Pages公開成功、自然DAY29 PO受入待ち。後続#74〜#77は別管理。
- [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11)：方針A推奨、#104 マージ3cfab53・Pages公開成功。次回会議で目的地表示・自然な保存/再読込・翌週方針参照を受入。
- [#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13)：W1a #85/W1b #81提供済み。W1bは4Lの補助質問＋既存自由記述1欄（個別入力なし）、PO受入待ち。個別4Lは#94、W2 MVLは見積済（DEV1.5〜3／QA0.75〜1.5人日）、[今期見送り](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-7950883024)・未着手。
- [#92](https://github.com/laitoncitron/quete-de-100-jours/issues/92)：先行要件化継続、#94個別4LをCycle_5唯一の有力候補として優先。#95/#96・#99〜103は候補、実装確約なし。Cycle_4ドック週。
- [#31](https://github.com/laitoncitron/quete-de-100-jours/issues/31)：PO受入・ノア最終評価合格、Issueクローズ確認済。統合回帰は#13/#68へ引継ぎ。

### PR提供待ち（Cycle_2からの残り）

- [PR #81](https://github.com/laitoncitron/quete-de-100-jours/pull/81)（#13 W1b）：head `d64fa7d`、POマージ済み（`e37fd69`）・Pages公開成功。受入残は通常利用で4L開閉と自由記述確認。
- [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82)（#78）：公開成功。Safari長文表示・タップは通常利用で受入。[PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83)（#68）：4fb2ce8マージ・Pages成功。[PO歓迎文表示報告済](https://github.com/laitoncitron/quete-de-100-jours/issues/68#issuecomment-7930719316)。未確認の朝夜1行・二重表示なしのみ通常利用で受入。
- #81/#82/#83とも最新headでqa-ci・Pages PR build成功。コードが変わった場合は差分とCIを再照合。実機未実施を合格扱いしない。

### 運用・後続候補（今週の着手確約なし）

- BA-PMO/DEV/QA-006：[#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47) ドック週の計画。BA-PMO/DEV/QA-008：[#49](https://github.com/laitoncitron/quete-de-100-jours/issues/49) チェックリストの試行評価。
- PMO-DEV-001／PMO-DEV-001-038：[#35](https://github.com/laitoncitron/quete-de-100-jours/issues/35)、[#38](https://github.com/laitoncitron/quete-de-100-jours/issues/38) 対応時期・既存仕様再照合。#36/#37は提案、#17は後続。BA-PMO-009：[#51](https://github.com/laitoncitron/quete-de-100-jours/issues/51) 編集導線の後続調整。
- QA-PMO-001：Projects登録・QAビューの確認はPMOの残作業。POに転送しない。
- PMO-OPS-003：週次切替時の前倒し・未完了引継ぎを維持。

履歴：[Cycle_1](docs/history/crew-board-cycle-01.md)／[Cycle_2](docs/history/crew-board-cycle-02.md)／[週次退避手順](docs/history/README.md)。完了済みの履歴は現行の起動指示ではない。
