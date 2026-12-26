# 小雲早報的名單與備援

這裡負責核對收件名單、同步訂閱設定，以及在排程中補送早報。只想看內容時，請直接選天氣或校曆預覽。

[小雲主程式](https://github.com/turtlelalala/XiaoYun-Line-bot) · [天氣預覽](https://github.com/turtlelalala/XiaoYun-Line-bot-Daily-Broadcast) · [校曆與假日預覽](https://github.com/turtlelalala/XiaoYun-Line-bot-Holiday-Broadcast) · **早報備援**

## 先選擇需要的檢查

| 要確認的事 | 入口 | 連到正式服務 | 同步正式排程 | 發送早報 |
| --- | --- | --- | --- | --- |
| 名單核對規則 | [本機測試](#本機測試) | 否 | 否 | 否 |
| Worker 今天能否產生天氣卡 | `weather` | 是 | 否 | 否 |
| 帳號、名單、額度和訊息格式 | `validate` | 是 | **是** | 否 |
| 上述設定、Webhook 和實際天氣卡 | `webhook` | 是 | **是** | 否 |
| 已啟用訂閱的漏送檢查 | 排程事件 | 是 | 否 | 符合條件才送 |

> [!IMPORTANT]
> [工作流程](.github/workflows/daily_push.yml)的手動預設選項是 `validate`。它會寫入正式排程。如果只要確認天氣卡，請改選 `weather`。執行正式檢查前先讀[設定](#設定)與[如何驗證](#如何驗證)。

## 早報時間表

每天由 Cloudflare Worker 在台北時間 08:17 投遞，08:29 與 08:37 只重試當天未成功者。GitHub Actions 預定 08:27 查詢已登記直接 ID 的收件人，當天還沒成功才補送。邀請配對的第二人由 Worker 單獨管理。GitHub 可能延後執行，中午起不再補送。

主收件人收到天氣和日曆。第二人只收天氣。兩人各自控制預報點、暫停與恢復。禁止全體廣播。若兩個天氣來源到 08:37 都沒恢復，主收件人保留日曆和「再查天氣」按鈕。第二人略過這次推播。

## 本機測試

[名單測試](test/roster.test.mjs)用模擬查詢代替 LINE，不讀正式憑證。[roster.mjs](roster.mjs) 會載入核心的 `line-api.mjs`，所以首次測試仍需下載固定版本。在沒有 `core/` 的本庫根目錄，使用 Git 和 Node.js 24 執行下列指令。

```sh
ref=$(awk '$1 == "ref:" {print $2}' .github/workflows/daily_push.yml) &&
git clone --no-checkout https://github.com/turtlelalala/XiaoYun-Line-bot.git core &&
git -C core checkout --detach "$ref" &&
node --test test/roster.test.mjs
```

後續可離線執行 `node --test test/roster.test.mjs`。請勿提交本機的 `core/`。兩項測試分別核對直接登記的名單，以及邀請模式下的設定。可以在這裡安全地檢查順序錯誤、重複 ID 與邀請模式衝突。測試通過只代表核對邏輯符合預期，實際收件名單需另外驗證。

## 備援如何決定是否補送

```mermaid
flowchart TD
    A["排程事件"] --> B{"已啟用且在早報時段內？"}
    B -->|否| X["略過"]
    B -->|是| C["讀取直接登記者的最新偏好"]
    C --> D{"已暫停或已完成？"}
    D -->|是| X
    D -->|否| E{"模式、額度與內容都允許？"}
    E -->|否| X
    E -->|是| F{"發送前再查偏好，仍可投遞？"}
    F -->|否| X
    F -->|是| G["以日期和收件角色的重試識別碼投遞"]
```

主程式與備援使用相同的重試規則。若要追查某次略過，先檢查台北時間、排程模式和暫停狀態，再看[免費額度](#免費額度)。邀請配對的第二人由主程式管理，不在備援的直接登記名單內。

## 設定

- Actions 變數 PUSH_MODE 可設 daily、holidays 或留空。holidays 只寄給主收件人，適用於假日、校務活動起始日，以及已設定的小雲生日和相遇紀念日。留空停用。改模式、改名單或停用後，都要手動執行 validate 同步到 Worker。
- Secrets 放 LINE_CHANNEL_ACCESS_TOKEN、YOUR_LINE_USER_ID、MORNING_ORIGIN、MORNING_KEY。根網址限自己的 Worker HTTPS 網址，不加結尾斜線。密鑰需與 Worker 相同。選填 KNOWN_DATE、CAT_BIRTHDAY，使用 YYYY-MM-DD。
- ROSTER_CHECK 依主、次順序每行填入一個已核對的 LINE 顯示名稱。第二人選用 SECOND_LINE_USER_ID 或六位數 GUEST_INVITE，兩者擇一。邀請內容只在確認過的一對一聊天室傳遞。邀請配對限 daily 模式，需通過顯示名稱、簽章與配對碼核對，邀請效期 30 天。
- 以相同設定驗證會保留已完成的配對與個別暫停狀態。更換配對碼會撤銷舊配對。要移除第二人，清空次要 ID、邀請與第二行名稱，再手動驗證。

## 如何驗證

- `weather` 讓正式 Worker 取得台北預報並產生卡片，再交由 LINE 驗證格式。無預報時檢查失敗。此模式不讀取或更新名單。
- `validate` 檢查官方帳號、名單、天氣及日曆卡片，再同步並讀回排程。
- `webhook` 執行上述兩項，也讓 LINE 測試空事件。

三種手動檢查都不會發訊息。失敗時只列出卡住的步驟與可用的 HTTP 狀態碼，方便分辨名單、LINE 格式、排程同步或投遞問題。只有排程事件能走備援投遞。

[程式入口](pusher.mjs)和[核對名單](roster.mjs)共用[固定版本的核心](https://github.com/turtlelalala/XiaoYun-Line-bot/tree/61d81798f0e04626d33ddc97a3ed55b766ae41bb)。排版與天氣邏輯只改主程式。升級時同步更新工作流程的 ref 與上方連結，若需重現工作流程的目錄結構，將固定版本放入 `core/`，以 Node.js 24 跑 `node --test test/*.test.mjs`。

## 免費額度

只接受 LINE 回報有限額且上限在 200 內或正好 500 的已確認方案。當月總用量達 95 則或額度較低只剩五則時停止，無法讀取用量也停止。Worker 和備援共用每人每日的 LINE 重試識別碼。不要把私人設定、收件代號或驗證回應寫入日誌。
