# 小雲的天氣早報

這是唯一能主動發送的排程。台北時間每天 08:17 排程，可能因 GitHub Actions 排隊稍晚，延誤至中午自動跳過。每位收件人每日共用自己的 LINE retry key。沒有廣播或群發功能。

- Actions 變數 PUSH_MODE 設 daily 才啟用每天的預報，設 holidays 僅在節日或校曆重要日傳給主要收件人，留空即關閉。主要收件人的節日、紀念日及校曆提醒併入同一則天氣早報。
- Secrets 放 LINE_CHANNEL_ACCESS_TOKEN、YOUR_LINE_USER_ID 和選填的 KNOWN_DATE。紀念日使用 YYYY-MM-DD。只有實際確認身分後才填入 SECOND_LINE_USER_ID，該收件人只收自己的天氣，不含紀念日、校曆或節慶提醒。
- 用 MORNING_ORIGIN 設定自己管理的正式 Worker HTTPS 根網址，不含路徑和結尾斜線。MORNING_KEY 使用與其相同的獨立隨機密鑰。只傳送以密鑰產生的代號，不將 LINE ID 傳給天氣服務。讀不到偏好時停止。每個人能在聊天室說「暫停早報」「恢復早報」或「更換城市」。
- 確認 LINE 回報有限額且上限在 200 以內或恰為 500 才會執行，再把本月已使用量限制在 95 以內，較低方案另留五則。額度不明即停止。收件人、城市、用量與內容不寫入公開日誌。
- 手動執行 validate 只驗證帳號、收件人設定、偏好連線和訊息格式。webhook 另讓 LINE 對目前入口發送空事件。兩者都不會推播。
- 使用[固定版本的共用核心](https://github.com/turtlelalala/XiaoYun-Line-bot/tree/149aa0cf553e3ebcdb6b09b911c53eac06bc2af7)，每年更新行事曆時同步更新 workflow 版本。GitHub 可能在公開庫長期無活動後停用排程。
