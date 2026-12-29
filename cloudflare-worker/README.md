# Pikmin Tracker 背景驗證碼推播（Cloudflare Workers 免費版）

此 Worker 使用 Cloudflare Workers 免費方案（含免費 SQLite Durable Objects）幫手機在背景代收 GuerrillaMail 驗證信，一收到任天堂驗證碼就透過標準 Web Push (VAPID) 主動推播到 iOS PWA / Android 手機橫幅。

## 部署步驟（約 3 分鐘）

### 1. 登入 Cloudflare 並部署 Worker
在終端機切到 `cloudflare-worker` 目錄：

```bash
cd cloudflare-worker
npx wrangler login
npx wrangler deploy
```

部署成功後，終端機會顯示你的 Worker 網址，例如：
`https://pikmin-push-watcher.<你的子網域>.workers.dev`

### 2. 產生並設定 VAPID 金鑰（不放進 GitHub）
執行產生器取得一組公私鑰：

```bash
node generate-vapid.mjs
```

接著把輸出的公鑰與私鑰存成 Cloudflare Worker Secret（私鑰只存在 Cloudflare，不會進 GitHub）：

```bash
npx wrangler secret put VAPID_PUBLIC_KEY
npx wrangler secret put VAPID_PRIVATE_KEY
```

### 3. 驗證 Worker 是否就緒
用瀏覽器打開：
`https://pikmin-push-watcher.<你的子網域>.workers.dev/health`

看到 `{"ok":true,"configured":true}` 即代表設定完成！

### 4. 填入前端網址
打開專案根目錄的 `js/main.js`，搜尋 `CLOUD_PUSH_WORKER_URL`，把你的 Worker 網址填進去並推送即可：

```js
const CLOUD_PUSH_WORKER_URL = 'https://pikmin-push-watcher.<你的子網域>.workers.dev';
```

> **提示**：你也可以先在瀏覽器開發者工具 Console 執行  
> `localStorage.setItem('pikmin_push_worker_url', 'https://你的worker網址')`  
> 做本機測試，確認手機橫幅正常跳出後再寫進 `js/main.js` 公開給大家用。
