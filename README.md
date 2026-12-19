# 小雲的天氣早報

台北時間每天 08:17 由 Cloudflare Worker 先處理。這個儲存庫在 08:27 補送尚未配對或未成功的收件人，可能因 GitHub Actions 排隊稍晚，延誤至中午自動跳過。每位收件人每日共用自己的 LINE retry key。沒有廣播或群發功能。

- Actions 變數 PUSH_MODE 設 daily 才啟用每天的預報，設 holidays 僅在節日或校曆重要日傳給主要收件人，留空即關閉。主要收件人的節日、紀念日及校曆提醒併入同一則天氣早報。
- Secrets 放 LINE_CHANNEL_ACCESS_TOKEN、YOUR_LINE_USER_ID 和選填的 KNOWN_DATE。紀念日使用 YYYY-MM-DD。只有實際確認身分後才填入 SECOND_LINE_USER_ID，該收件人只收自己的天氣，不含紀念日、校曆或節慶提醒。
- 私密設定 ROSTER_CHECK 依序填寫主要與次要收件人的 LINE 顯示名稱，一人一行。手動驗證會向官方 API 比對 ID 與名稱是否相符，順序不符或重複時不更新名單。日常推送使用固定 ID，改暱稱不會將早報轉送他人。
- 用 MORNING_ORIGIN 設定自己管理的正式 Worker HTTPS 根網址，不含路徑和結尾斜線。MORNING_KEY 使用與其相同的獨立隨機密鑰。只傳送以密鑰產生的代號，不將 LINE ID 傳給天氣服務。讀不到偏好時停止。每個人能在聊天室說「暫停早報」「恢復早報」或「更換城市」。
- 確認 LINE 回報有限額且上限在 200 以內或恰為 500 才會執行，再把本月已使用量限制在 95 以內，較低方案另留五則。額度不明即停止。收件人、城市、用量與內容不寫入公開日誌。
- 更換收件人或模式後，務必手動執行 validate 驗證帳號、收件人、偏好連線和訊息格式，並同步具名額上限的簽章設定。名單只傳送代號。清空模式後也要執行一次，讓 Worker 停止。webhook 另讓 LINE 對目前入口發送空事件。兩者都不會推播。
- 使用[固定版本的共用核心](https://github.com/turtlelalala/XiaoYun-Line-bot/tree/4e09e6b51c4245e58e76319adfd71a3e84c28f70)，每年更新行事曆時同步更新 workflow 版本。GitHub 可能在公開庫長期無活動後停用備援排程。名單同步後第一次主動私訊會配對 Cloudflare 排程，之後不依賴 GitHub 的排程。
