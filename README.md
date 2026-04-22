# 火鳳風格自動戰鬥 Web Card Game

這是一個可部署到 **GitHub Pages** 的純前端卡牌遊戲原型。核心流程改為：

1. 玩家先組好卡組（12 張）
2. 對戰開始後雙方自動出牌、自動攻擊
3. 玩家可逐回合觀戰，或一鍵自動打到結束

## 玩法重點

- 每張卡最多可放 4 張，卡組總數固定 12 張。
- 對局開始後，雙方每回合會：
  - 能量上升並補滿（上限 10）
  - 抽 1 張牌
  - 自動打出可負擔的武將
  - 依戰場順序自動戰鬥（優先打對方前排，無前排則直擊主公）
- 任一方主公生命歸零即結束。

## 本機執行

直接打開 `index.html`，或使用：

```bash
python3 -m http.server 8000
```

再訪問 `http://localhost:8000`。

## GitHub Pages 發布

1. Push 到 GitHub。
2. 到 `Settings -> Pages`。
3. Source 選 `Deploy from a branch`。
4. Branch 選主分支（例如 `main`）與 `/root`。
5. 儲存後等待部署完成。
