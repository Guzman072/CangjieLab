# 專案工具
Node 24.22.1 與 npm 11.19.1。所有頂層套件版本見 package.json、傳遞依賴與完整性雜湊見 package-lock.json。來源為 https://registry.npmjs.org/。npm ci 使用專案 node_modules。React 與 Vite 建立公開介面、TypeScript 6.0.3 配合 typescript-eslint 支援範圍。Prettier 格式化，Playwright Test 與獨立 CLI 操作瀏覽器。Wrangler 提供本機 Worker 與部署演練。設計技能來源與 commit 見 DESIGN.md。

## 實際版本與授權

|直接依賴|鎖定版本|發行套件宣告的授權|
|---|---|---|
| @axe-core/playwright | 4.14.1 | MPL-2.0 |
| @eslint/js | 10.0.1 | MIT |
| @fontsource-variable/noto-sans-tc | 5.3.1 | OFL-1.1 |
| @fontsource-variable/noto-serif-tc | 5.3.2 | OFL-1.1 |
| @playwright/cli | 0.1.25 | Apache-2.0 |
| @playwright/test | 1.65.2 | Apache-2.0 |
| @types/react | 19.3.3 | MIT |
| @types/react-dom | 19.3.0 | MIT |
| eslint | 10.16.0 | MIT |
| globals | 17.15.0 | MIT |
| prettier | 3.10.2 | MIT |
| react | 19.3.1 | MIT |
| react-dom | 19.3.1 | MIT |
| typescript | 6.0.3 | Apache-2.0 |
| typescript-eslint | 8.74.0 | MIT |
| vite | 8.4.1 | MIT |
| wrangler | 4.171.0 | MIT OR Apache-2.0 |

Node.js 24.22.1、npm 11.19.1、Git 2.43.0.windows.1、Google Chrome 157.0.8103.78 使用現有安裝。碼表重建實測 Python 3.13.16。補字維護使用 Python 3.11、FontTools 4.53.1 與 Brotli 1.2.0，放在專案本機快取；其來源與重建程序見 DESIGN.md。四個設計技能版本皆以該文件的 commit 為準。

發布包攜帶 React、React DOM、Scheduler（MIT）、Noto 字型（OFL）及碼表聲明。檢查 package-lock.json 的傳遞依賴，開發工具含 LGPL、MPL、Apache、BSD 等授權，工具原始套件留在本機 node_modules。完整版本、來源網址及完整性雜湊以鎖檔為準。
