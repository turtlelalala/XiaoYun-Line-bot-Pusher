# 小雲的天氣早報

台北時間每天 08:17 由 Cloudflare Worker 先處理。這個儲存庫在 08:27 補送已驗證 ID 且未成功的收件人，可能因 GitHub Actions 排隊稍晚，延誤至中午自動跳過。每位收件人每日共用自己的 LINE retry key。沒有廣播或群發功能。

- Actions 變數 PUSH_MODE 設 daily 才啟用每天的預報，設 holidays 僅在節日或校曆重要日傳給主要收件人，留空即關閉。主要收件人的節日、紀念日及校曆提醒併入同一則天氣早報。
- Secrets 放 LINE_CHANNEL_ACCESS_TOKEN、YOUR_LINE_USER_ID 和選填的 KNOWN_DATE。紀念日使用 YYYY-MM-DD。只有實際確認身分後才填入 SECOND_LINE_USER_ID，該收件人只收自己的天氣，不含紀念日、校曆或節慶提醒。
- 私密設定 ROSTER_CHECK 依序填寫主要與次要收件人的 LINE 顯示名稱，一人一行。手動驗證會向官方 API 比對 ID 與名稱是否相符，順序不符或重複時不更新名單。日常推送使用固定 ID，改暱稱不會將早報轉送他人。
- 若未取得第二人的 Messaging API ID，請留空 SECOND_LINE_USER_ID，在 ROSTER_CHECK 第二行填入已確認的原始 LINE 暱稱，另設 GUEST_INVITE 為六位隨機數字。執行 validate 後，經本人同意再把「早報」與六位數字私訊給指定的人。對方在 30 天內貼回即可配對，之後由 Worker 送出。任何邀請資料都不可放進公開檔案、議題或工作流程輸入欄。核對失敗時不綁定、不廣播。
- 重跑相同設定會保留原配對與個別暫停狀態。更換邀請碼即撤銷原配對。要移除第二人，請清除次要 ID 和邀請、只保留主收件人的核對名稱，再執行 validate。
- 用 MORNING_ORIGIN 設定自己管理的正式 Worker HTTPS 根網址，不含路徑和結尾斜線。MORNING_KEY 使用與其相同的獨立隨機密鑰。偏好查詢只傳代號，手動同步時把已核對的 ID 加密交給 Worker。天氣服務不會拿到 LINE ID。讀不到偏好時停止。每個人能在聊天室說「暫停早報」「恢復早報」或「更換城市」。
- 確認 LINE 回報有限額且上限在 200 以內或恰為 500 才會執行，再把本月已使用量限制在 95 以內，較低方案另留五則。額度不明即停止。收件人、城市、用量與內容不寫入公開日誌。
- 更換收件人或模式後，務必手動執行 validate 驗證帳號、收件人、偏好連線和訊息格式，並同步具名額上限的簽章設定。清空模式後也要執行一次，讓 Worker 停止。webhook 另讓 LINE 對目前入口發送空事件。兩者都不會推播。
- 使用[固定版本的共用核心](https://github.com/turtlelalala/XiaoYun-Line-bot/tree/f192ce072064f4e8fd5929341437021eacc2afd5)，每年更新行事曆時同步更新 workflow 版本。GitHub 可能在公開庫長期無活動後停用備援排程。已註冊的收件人由 Worker 負責主排程與 08:37 補送，無需持續喚醒主機。
