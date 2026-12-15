# Issue #29/#66 JSON取り込み確認の隔離試作

展開先のルートから Node 22以降とpnpmで実行します。

```sh
pnpm --dir tests/browser install --frozen-lockfile
pnpm --dir tests/browser exec playwright install chromium webkit
pnpm --dir tests/browser exec playwright test --config import-preview.config.mjs
```

手動で操作する場合は `node tests/browser/serve.mjs` を起動し、Macの隔離プロファイルで `http://127.0.0.1:48192/import-preview.html` を開きます。自動テストと同時に起動しないでください。架空ファイルだけを使います。

確認画面はCycle 2の隔離試作です。保存先はこの試験オリジンのIndexedDB。隔離版の `/?storage=v2` から通常の日誌と設定へ接続しています。公開版と出港フローは対象外です。新しい航海を既存の現在航海に自動で切り替えません。新版ファイルの内部表現は試案で、旧版原本は読み書きしません。
