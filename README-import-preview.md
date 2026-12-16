# Issue #29/#66 JSON取り込み確認の隔離試作

展開先のルートから Node 22以降とpnpmで実行します。

```sh
pnpm --dir tests/browser install --frozen-lockfile
pnpm --dir tests/browser exec playwright install chromium webkit
pnpm --dir tests/browser exec playwright test --config import-preview.config.mjs
```

手動で操作する場合は `node tests/browser/serve.mjs` を起動し、Macの隔離プロファイルで `http://127.0.0.1:48192/import-preview.html` を開きます。自動テストと同時に起動しないでください。架空ファイルだけを使います。

確認画面はCycle 2の隔離試作です。保存先はこの試験オリジンのIndexedDB。隔離版の `/?storage=v2` から通常の日誌と設定へ接続しています。公開版と出港フローは対象外です。新しい航海を既存の現在航海に自動で切り替えません。新版ファイルの内部表現は試案で、旧版原本は読み書きしません。

## DAY 99候補のSafari代表試験

固定候補を起動する前に、試験専用のオリジンとSafariの専用プロファイルまたはプライベートウインドウを使います。iPhoneでは承認済みの限定HTTPSを使います。架空ファイルを作る端末と試験端末の暦日をそろえます。端末の時計は変更しません。

```sh
node --input-type=module <<'JS'
import { writeFileSync } from 'node:fs';
import { dateForDay, localDate } from './app/model.js';

const departedOn = dateForDay(localDate(), -97);
const voyage = {
  version: 1, step: 'map', departedOn, islands: {},
  destination: { name: '架空の島' }, names: { adventurer: '架空', fairy: '架空' },
  journals: { [dateForDay(departedOn, 2)]: { gift: '既存の架空記録' } }
};
writeFileSync('qa-day99-legacy.json', JSON.stringify(voyage), { flag: 'wx' });
JS
```

1. 架空JSONを取り込み、確認画面で現在航海を確かめて新版を開きます。海図がDAY 99で、会議を確定せずに朝の日誌が開くことを確認します。
2. 朝にクエスト1件を保存し、夜の同日に表示されることを確認します。夜のタイトルと贈り物を保存して開き直し、再表示を確認します。日付をDAY 2へ切り替え、既存の贈り物を確認します。
3. 全航海を書き出し、別の試験用オリジンまたは空の試験プロファイルで復元します。現在航海とDAY 99の日誌が一致し、同じファイルの再取込で追加0件になることを確認します。
4. QA・PMOがPR #70の追加確認を必要と判断した場合は、同じ時間枠に別オリジンの固定PR #70試験を行います。正常起動した架空の日誌へ入力後、別タブで異常な架空原本を設定し、日誌へ戻って保存ボタンを押します。入力保持・保護案内・原文一致を確認し、押す前に無効ならその状態を記録します。

最初の3手順は各端末で約8〜12分、手順4はiPhoneで約3分が目安です。途中で切り上げるときは試験タブを閉じます。配信担当が全試験用の転送を停止します。DAY 100の境界は自動試験で確認し、実機での確認範囲はピポ・ぺるると調整します。
