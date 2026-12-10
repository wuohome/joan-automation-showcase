# joan-automation-showcase

窩的家 AI 自動化系統對外架構說明頁。給非技術受眾看整套系統的地圖，不是產品官網、不是即時儀表板。

**對外網址**：https://wuohome.github.io/joan-automation-showcase/

**內容**：單一 `index.html`，零外部連線，內嵌 SVG 總圖，手機優先。JavaScript 只用於計算上線天數，關閉 JavaScript 頁面仍完整可讀。

**規格書**：`對外架構說明頁_規格書.md`（vault 內部文件，不對外公開）。

**舊版**：`pages/` 底下的舊子頁與 `assets/` 底下的舊 snapshot 機制已於 2026-09-17 併入新版首頁，子頁保留一行轉址。

**測試**：在 repo 根目錄跑 `node --test`（Node 22 起不要寫成 `node --test tests/`，會把資料夾當成單一檔案而失敗）。測試只讀檔、不連外，涵蓋上線天數計算與對外頁發布前檢查（零外部連線、不夾帶個資與金鑰、舊子頁轉址）。這個 repo 推上 main 就會公開，推送前務必跑過。
