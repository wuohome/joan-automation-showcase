# joan-automation-showcase

窩的家 AI 自動化系統對外架構說明頁。給非技術受眾看整套系統的地圖，不是產品官網、不是即時儀表板。

**對外網址**：https://wuohome.github.io/joan-automation-showcase/

**內容**：單一 `index.html`，零外部連線，內嵌 SVG 總圖，手機優先。JavaScript 只用於計算上線天數，關閉 JavaScript 頁面仍完整可讀。

**規格書**：`對外架構說明頁_規格書.md`（vault 內部文件，不對外公開）。

**舊版**：`pages/` 底下的舊子頁與 `assets/` 底下的舊 snapshot 機制已於 2026-09-17 併入新版首頁，子頁保留一行轉址。

**數字快照**：2026-12-10 實測。來源指令（重測時照做）：
- 分身：主力筆電 `~/.claude/agents/*.md` 檔數（不含 `_disabled/`）→ 11
- 守衛：主力筆電 `~/.claude/settings.json` 的 `hooks` 底下 `type: command` 數 → 55（逐事件加總與字串比對交叉驗證）
- 技能：主力筆電 `~/.claude/skills/` 底下有 `SKILL.md` 的資料夾數 → 75
- 筆記：照 `~/Projects/vault_check.py` 的 `all_md_files()` 規則（排除隱藏資料夾與 node_modules）數 vault 的 `.md` → Mac Mini 4,789，主力筆電 4,788
- 自動流程：Mac Mini n8n 資料庫唯讀查 `workflow_entity` 中 `active=1` 的筆數 → 10
- AI 員工：原 7 個扣掉 2026-10-16 停用的 Hermes → 6

**發布**：`.github/workflows/pages.yml` 先跑 `node --test`，全過才發布。需把 repo 的 Pages 來源切成「GitHub Actions」才生效；退回方法是切回「Deploy from a branch（main / root）」。
