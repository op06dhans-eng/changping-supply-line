# 無名之戰（二）．糧道 —— 棋盤版（長平之戰）

兩軍隔河築壘對峙，糧食從後方糧倉沿著糧道運進營。部隊像棋子一樣在地圖的點位之間移動；敵軍站上糧道，糧就進不來，斷糧久了全軍潰散。雙方各用一個裝置，同時、秘密下令，只看得到自己部隊附近。揭曉後可播放長平之戰講解動畫（約 4 分鐘）。

- 首頁：https://op06dhans-eng.github.io/changping-supply-line/
- 老師主控：`?role=ref`（自動產生房號；畫面上的 QR 碼給紅藍兩隊掃）
- 一個人對電腦（一律立體地圖，不能切平面）：`?solo=red` 或 `?solo=blue`
- 長平之戰講解動畫：`scene.html?story=1`
- 同一台電腦開三個視窗測試：`?role=ref&room=TEST&local=1`
- 資料存在 Firebase 的 `hong/LD_<房號>/`。
- 檢查規則：`node rules-test.mjs`

原本放在 hong-river-20261117/liangdao/，2026-12-04 搬到這個獨立倉庫。

## 單一檔案版（帶到學校電腦、直接雙擊打開）

`node build-single.mjs <node_modules 路徑> 無名之戰二_糧道_立體單機版.html`（node_modules 要有 esbuild、three@0.128.0、qrcode-generator@1.4.4）。
產生的檔案把立體地圖、three.js、講解動畫都包在裡面：不用網路也能玩「對電腦」立體版。課堂連線對戰仍要網路，條碼指向網路版。
