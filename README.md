# 小雲早報的名單與備援

每天由 Cloudflare Worker 在台北時間 08:17 投遞，08:29 與 08:37 只重試當天未成功者。GitHub Actions 預定 08:27 查詢已登記直接 ID 的收件人，當天還沒成功才補送。邀請配對的第二人由 Worker 單獨管理。GitHub 可能延後執行，中午起不再補送。

主收件人收到天氣和日曆。第二人只收天氣。兩人各自控制預報點、暫停與恢復。預設區只在 Worker 的 `OWNER_DISTRICT`、`GUEST_DISTRICT` Secrets 設定。備援會讀回各自實際使用的預報點。禁止全體廣播。若兩個天氣來源到 08:37 都沒恢復，主收件人保留日曆和「再查天氣」按鈕。第二人略過這次推播。

## 設定

- Actions 變數 PUSH_MODE 可設 daily、holidays 或留空。holidays 只在節日或校曆重要日寄給主收件人。留空停用。改模式、改名單或停用後，都要手動執行 validate 同步到 Worker。
- Secrets 放 LINE_CHANNEL_ACCESS_TOKEN、YOUR_LINE_USER_ID、MORNING_ORIGIN、MORNING_KEY。根網址限自己的 Worker HTTPS 網址，不加結尾斜線。密鑰需與 Worker 相同。選填 KNOWN_DATE、CAT_BIRTHDAY，使用 YYYY-MM-DD。
- ROSTER_CHECK 依主、次順序每行填入一個已核對的 LINE 顯示名稱。第二人選用 SECOND_LINE_USER_ID 或六位數 GUEST_INVITE，兩者擇一。邀請內容只在確認過的一對一聊天室傳遞。綁定需通過顯示名稱、簽章與配對碼核對，效期 30 天。
- 以相同設定驗證會保留已完成的配對與個別暫停狀態。更換配對碼會撤銷舊配對。要移除第二人，清空次要 ID、邀請與第二行名稱，再手動驗證。

## 如何驗證

- `vision` 每天最多手動測一次。正式 Worker 把公開日曆小圖和虛構對話交給 Sol，核對能否依前文答出對應物品，再讓 LINE 驗證兩則文字與貼圖。測試受同一份模型預算限制，不讀聊天室、收件名單或私人照片。沒有開啟 Sol 或可用額度不足時會失敗。

- `weather` 讓正式 Worker 依預設區產生早報。若有設定第二預報區，一併檢查該區純天氣卡。LINE 只驗證格式，不會發送訊息。任何一份預報缺失都會失敗。此模式不讀取名單或個人的手動選擇，無法判斷配對狀態。
- `validate` 檢查官方帳號、名單、天氣及日曆卡片，再同步並讀回排程。
- `webhook` 執行上述兩項，也讓 LINE 測試空事件。

手動檢查都不會發訊息。失敗時只列出卡住的步驟與可用的 HTTP 狀態碼，方便分辨名單、LINE 格式、排程同步或投遞問題。只有排程事件能走備援投遞。

[程式入口](pusher.mjs)和[核對名單](roster.mjs)共用[固定版本的核心](https://github.com/turtlelalala/XiaoYun-Line-bot/tree/7f88ba5dd04cfcfdbd3dd8446c57baf45738290e)。排版與天氣邏輯只改主程式。升級時同步更新工作流程的 ref 與上方連結，將固定版本放入 core 目錄，以 Node 24 跑 `node --test test/*.test.mjs`。

## 免費額度

只接受 LINE 回報有限額且上限在 200 內或正好 500 的已確認方案。當月總用量達 95 則或額度較低只剩五則時停止，無法讀取用量也停止。Worker 和備援共用每人每日的 LINE 重試識別碼。不要把私人設定、收件代號或驗證回應寫入日誌。
