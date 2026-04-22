# 烈焰三國 Web Card Game

這是一個可直接部署到 **GitHub Pages** 的純前端卡牌對戰小遊戲（HTML/CSS/JavaScript）。

> 說明：本專案為原創實作，採用「三國風格回合制卡牌」機制，未使用任何第三方受版權保護素材。

## 遊玩方式

- 我方與敵方主公初始生命皆為 20。
- 每回合會提升最大能量（上限 10）、補滿能量並抽 1 張牌。
- 打出手牌中的武將卡到戰場（上限 5 位）。
- 武將可在之後回合攻擊敵方武將或主公。
- 法術卡會自動施放到敵方單位（若無單位則打主公）。
- 任一方主公生命歸 0 時結束對局。

## 本機執行

直接開啟 `index.html` 即可遊玩。

## 發佈到 GitHub Pages

1. 將專案推到 GitHub repository。
2. 進入 **Settings → Pages**。
3. 在 **Build and deployment** 選擇：
   - Source: `Deploy from a branch`
   - Branch: `main`（或你的預設分支）
   - Folder: `/ (root)`
4. 儲存後等待部署完成，即可在 Pages 網址遊玩。

