# 小雲的單人晨間訊息

這是唯一能主動發訊息的排程，預設關閉。由 GitHub Actions 在台北時間 08:17 排程，若延遲到中午便跳過。每個日期共用一個 LINE retry key。沒有廣播或群發功能。

- Actions 變數 PUSH_MODE 選 daily 或 holidays 才能啟用，留空即停。節日模式含台灣國定假日、台大學期重要日的第一天、角色生日及選填紀念日。
- Secrets 只放 LINE_CHANNEL_ACCESS_TOKEN、YOUR_LINE_USER_ID 和可選的 KNOWN_DATE。後者使用 YYYY-MM-DD，不將紀念日寫進公開設定。
- 每次先確認帳號名稱與 LINE 月用量。僅在有限額、上限不超過 200，且保留五則後仍夠用時才會推送。API 異常會停止。
- 手動執行 validate 只驗證帳號和訊息格式。webhook 另對已設定的回呼端點送出 LINE 的空事件測試。兩者都不發訊息給使用者。
- 共用核心固定在[主程式的已檢查版本](https://github.com/turtlelalala/XiaoYun-Line-bot/tree/e456e0da43a0dab2ab6aacfc41872218c7c4ce12)，更新行事曆時一併更新 workflow 內的版本。公開排程可能因長期無活動而被 GitHub 暫停。
