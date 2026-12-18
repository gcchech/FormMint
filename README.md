# FormMint

为开发、测试与演示场景快速生成并填入**合成表单数据**的浏览器扩展（Manifest V3）——纯本地运行、开源可审计，并优先保证 **Vue 3 / Element Plus** 表单的 `v-model` 状态同步。

目前已适配 **Chrome / Edge / Brave / Opera 等 Chromium 内核浏览器**，并从同一份源码生成 **Firefox** 与 **Safari** 构建产物（详见[安装](#安装)与[浏览器兼容性](#浏览器兼容性)）。

![FormMint 面板](docs/screenshots/palette.png)

> **仅用于开发、测试与演示。** 所有数据均为本地生成的合成值，不联网、不上传、不保存填入历史，请勿用于真实身份核验、金融业务或生产签约。

## 功能

- **字段旁数据面板**：在输入框按 `Alt+S` 打开，根据字段标签、占位符、`name`、`id`、`autocomplete` 等线索自动识别类型并推荐，其余已启用类型仍可直接选择；面板顶部提供搜索框，可按类型中文名（如「学号」「邮箱」）筛选，输入时不会误触发填入或数字键快捷键。
- **日期格式自动识别**：`日期` 默认填充当天日期（面板中按 `R` 可换一个随机日期），`日期` 与 `出生日期` 会根据输入框格式提示（占位符、标签示例、`pattern`、`data-format`、已有值等）自动格式化，支持 `YYYY-MM-DD`、`YYYY/MM/DD`、`YYYY.MM.DD`、`YYYYMMDD`、`MM/DD/YYYY`、`DD/MM/YYYY`、`YYYY年MM月DD日`、`YY-MM-DD`、`YYYY-MM` 等；同时支持原生 `<input type="date">`、`type="month"`、`type="datetime-local"` 日期控件（测试模式下原生控件自动回退为合法的 `1900-01-01` 类日期）。
- **整页扫描面板**：点击扩展图标或按 `Alt+Shift+S` 扫描当前标签页的表单控件（主文档、同源 iframe 与 open Shadow DOM 中的文本输入框、文本域、下拉框、单选/复选），生成 CSS 选择器 / XPath 与稳定性标记，并按枚举规则（性别、是否、学历、婚姻、政治面貌、民族）自动推荐下拉、单选与复选项；检测到可见弹窗 / 抽屉（原生 `<dialog>`、`aria-modal`、`role="dialog"` 及 Element Plus / Ant Design 等常见组件库弹层）时仅扫描当前最上层弹窗内的控件，且不会识别扫描面板自身控件；支持按类型中文名搜索、按填入状态 / 来源页面 / 控件类型筛选、拖动面板、勾选填入或一键填入全部、整批撤销、点击条目定位与悬浮高亮、隐藏高亮以及重新扫描，页面 DOM 变化后也会自动增量重扫。
- **63 种数据类型**（身份、职业、企业、电商、车辆出行、医疗、技术、长文本等，完整清单与开关见设置页）：
  - 身份与联系：姓名、性别、出生日期、年龄、民族、政治面貌、婚姻状况、手机号、座机、传真、邮箱、详细地址、邮政编码、身份证号、护照号、港澳通行证
  - 教育与职业：公司名称、所属行业、职位、工号、学历、学校名称、专业、学号、准考证号、用户名、QQ号、微信号、网址
  - 金融与商务：统一社会信用代码、开户行、金额、订单号、快递单号、合同编号、发票号码、保单号、会员号、商品名称、商品 SKU、优惠码、邀请码
  - 车辆出行与医疗：车牌号、车架号（VIN）、航班号、车次、房间号、就诊卡号、社保号
  - 通用与技术：日期（默认填充当天日期，自动适配常见日期格式）、UUID、IP 地址、MAC 地址
  - 长文本：通用长文本、新闻标题、新闻正文、通知公告、项目简介、个人简介、公司简介、商品描述、岗位职责、活动介绍（面板内带「长文本」标签与 3 行预览；在 `<textarea>` 中优先推荐并按段落填入，单行 `<input>` 自动压平为一行）
- **键盘优先**：
  - `↑` / `↓` 选择，`Enter` 填入，`1`–`9` 选择并填入
  - `R` 换一个，`Tab` 切换拟真 / 测试模式，`Esc` 关闭
  - 面板操作不会抢占输入框焦点，填入后仍停留在原字段；扫描面板内 `Esc` 关闭、点击条目定位到对应控件、悬浮行可在页面上高亮对应控件
- **直填快捷键**：无需打开面板，直接在当前输入框填入指定类型；预置 `Alt+Shift+S` 整页扫描、`Alt+S` 数据面板、`Alt+1` 手机号、`Alt+2` 邮箱（Linux 上数字键改用 `Alt+Shift+1` / `Alt+Shift+2`，避免与浏览器切换标签页快捷键冲突）。Chrome 仅允许预置最多 4 个建议快捷键，身份证号等其他直填命令可在 `chrome://extensions/shortcuts` 自行分配。
- **两种数据风格**：
  - **拟真模式**：格式合法、校验位正确的合成数据（身份证 18 位校验位、统一社会信用代码 18 位校验位、车架号 ISO 3779 校验位、保留示例域名 `example.com/.net/.org` 与文档保留网段 IP 等），适合开发联调与自动化测试。
  - **显式测试模式**：肉眼可识别的测试标记（`TEST-ID-xxxxxx`、`TEST-USCC-xxxxxx`、`TEST-ORDER-xxxxxx`、`00000000000`、`测试省测试市…`、`【测试新闻正文】TEST-NEWS-xxxxxx` 等），适合演示、截图与共享测试环境；可能无法通过严格校验。
- **撤销**：每次填入后提示条提供“撤销”，仅在字段内容未被再次修改时恢复原值；整页扫描的「填入勾选」/「一键填入全部」支持整批撤销（含文本框、下拉框、单选与复选）。
- **敏感字段保护**：密码、验证码、银行卡/信用卡等敏感字段不会被读取或填充（单字段面板与整页扫描均遵守；会员卡号、就诊卡号、医保卡号、社保卡号等非金融卡号仍可正常填充）。
- **设置页**：默认数据风格、启用/停用数据类型（支持按类型中文名搜索）、禁用域名、快捷键总览，修改自动保存；旧版本设置升级时会自动启用对应版本新增的类型（v1 升级启用全部新增类型，v2 升级仅启用长文本类型），并始终保留您已停用的类型。
- **最小权限**：不申请全站访问权限（无 `host_permissions`），只在您主动触发时通过 `activeTab` + `scripting` 临时注入当前标签页。

![设置页](docs/screenshots/options.png)

## 安装

### 从源码构建（推荐开发者）

需要 Node.js 20+。

```bash
npm install
npm run build:all   # 生成 dist/、dist-firefox/、dist-safari/
npm run package     # 额外生成 release/formmint-v0.3.1-{chromium,firefox,safari}.zip
```

也可以只构建单个平台：`npm run build`（等同 `build:chromium`）、`npm run build:firefox`、`npm run build:safari`。

### 浏览器兼容性

| 平台 | 构建产物 | 加载方式 | 说明 |
| --- | --- | --- | --- |
| Chromium 内核（Chrome 116+ / Edge / Brave / Opera / 360 等） | `dist/` | 打开 `chrome://extensions` 或 `edge://extensions` → 开启「开发者模式」→「加载已解压的扩展程序」→ 选择 `dist/`（或解压后的 zip） | 主发布目标，CI 中通过真实 Chromium 扩展加载与 E2E 验证 |
| Firefox 140+ | `dist-firefox/` | 打开 `about:debugging#/runtime/this-firefox` →「临时载入附加组件」→ 选择 `dist-firefox/manifest.json` | 使用事件页（`background.scripts`）与 Gecko 扩展配置；临时载入在重启后失效，长期安装需通过 [web-ext](https://extensionworkshop.com/documentation/develop/web-ext-command-reference/) 签名或上传 AMO 审核 |
| Safari 16.4+（macOS） | `dist-safari/` | 在 macOS 上运行 `xcrun safari-web-extension-converter dist-safari` 生成 Xcode 工程，再从 Xcode 构建运行 | 转换、签名与分发依赖 macOS / Xcode，无法在 Windows 或 Linux 上完成；本地开发可在 Safari「开发」菜单中开启「允许未签名的扩展」，发布需 Apple 开发者签名 |

同一份构建产物也适用于其他 Chromium 内核浏览器：在扩展管理页（如 `edge://extensions`、`brave://extensions`、`chrome://extensions`）开启开发者模式后加载 `dist/` 即可。

安装后即可使用：内容脚本按需注入，无需刷新已打开的标签页。点击扩展图标会扫描当前页并打开整页扫描面板；在扩展图标右键菜单或扩展详情页可进入「选项」打开设置页。

### 使用流程

1. **单字段填入**：点击任意表单输入框，把光标放进去。
2. 按 `Alt+S` 打开数据面板；可在搜索框输入中文类型名筛选，再选择推荐类型或任意类型，按 `Enter`（或数字键 / 鼠标点击）填入。
3. 也可以直接按 `Alt+1` / `Alt+2`（Linux 上为 `Alt+Shift+1` / `Alt+Shift+2`）直填手机号、邮箱；身份证号等其余类型可在快捷键管理页分配后使用。
4. **整页扫描**：点击扩展图标或按 `Alt+Shift+S`，扫描面板会列出当前页表单控件及其推荐值/枚举推荐，可勾选后「填入勾选」或直接「一键填入全部」，填入结果可通过提示条「撤销」整批恢复。

> 面板默认使用 `Alt+S`：实测部分 Chrome 版本会直接拦截 `Alt+G`，导致扩展收不到命令。若快捷键无效或与其他扩展/系统快捷键冲突，请到浏览器的快捷键管理页重新分配（Chrome 为 `chrome://extensions/shortcuts`，Firefox 为 `about:addons` 齿轮菜单中的「管理扩展快捷键」，Safari 在 Safari 设置的「扩展」中管理；设置页的「管理快捷键」按钮会自动跳转到对应入口）。macOS 上 `Alt` 对应 `Option` 键，可按需改成其他组合。

## Vue 表单兼容性

填入实现不依赖任何框架私有 API，位于 [`src/content/filler.ts`](src/content/filler.ts)：

1. 通过 `HTMLInputElement.prototype` / `HTMLTextAreaElement.prototype` 上的原生 `value` setter 写入值；
2. 依次派发冒泡且可穿透 Shadow DOM 的 `InputEvent('input')` 与 `Event('change')`；
3. 写入后校验 `element.value === value`，不匹配则恢复原值并提示（例如 `type="number"` 拒绝非数字内容）；
4. 字段上下文识别专门适配 Element Plus 的 `.el-form-item` / `.el-form-item__label`、Ant Design 的 `.ant-form-item` 以及常见 `label` 包裹结构。

因此可正常驱动 Vue 3 `v-model`、Element Plus `el-input`（含 textarea）、Vue 2 以及普通原生表单。仓库内置了 Vue 3 + Element Plus 验证台：

```bash
npm run demo   # 打开 http://127.0.0.1:5173，加载扩展后即可手动验证
```

验证台会把每个字段的 `v-model` 绑定值实时展示在右侧「响应式状态」中；E2E 测试会断言填入后的 DOM 值与 Vue 响应式状态完全一致。

## 权限与隐私

| 权限 | 用途 |
| --- | --- |
| `storage` | 仅保存设置（默认风格、启用类型、禁用域名），不保存填入历史 |
| `activeTab` | 仅在您触发快捷键或点击扩展图标时访问当前标签页 |
| `scripting` | 按需向当前标签页注入 `content.js`；整页扫描时同时注入 `scanner.js` 到可访问的帧 |

- 无后端、无账号、无统计埋点、无远程代码、无网络请求。
- 面板挂载在独立的 Shadow DOM 中，只读取当前聚焦输入框及其就近标签文本用于字段推断。
- 整页扫描仅在您主动触发时读取当前标签页内表单控件的类型、标签、占位符、`name` / `id` / `autocomplete`、选项列表等元数据用于识别与展示；不读取页面其他正文，敏感字段的现有内容不会被读取或填充，扫描结果只在本地用于面板展示、不会上传或持久化。
- 不自动提交表单；批量填入仅在您点击扫描面板中的「填入勾选」或「一键填入全部」时执行，并支持撤销。
- 禁用域名支持根域名匹配子域（如填入 `example.com` 会覆盖 `a.example.com`），命中后不弹面板、不扫描、不填入任何内容。
- 详见 [`PRIVACY.md`](PRIVACY.md)。

## 开发

```bash
npm run dev        # 监听构建 dist/（改动后需在扩展管理页点击刷新）
npm run dev:firefox # 监听构建 dist-firefox/
npm run demo       # 启动 Vue 验证台 http://127.0.0.1:5173
npm run typecheck  # TypeScript 类型检查
npm test           # Vitest 单元测试（字段推断 / 生成器 / 设置 / 多平台 manifest）
npm run test:e2e   # 构建 dist/ 并运行 Playwright E2E（需先 npx playwright install chromium）
npm run icons      # 重新生成 public/icons/*.png
npm run build:all  # 生成 Chromium / Firefox / Safari 三套产物
npm run package    # 构建全部平台并打包 release/formmint-vX.Y.Z-{chromium,firefox,safari}.zip
```

### 测试覆盖

- **单元测试**（`tests/unit`）：字段推断评分与来源权重（含长文本标签、冲突消解、`textarea` 优先与日期类型/格式提示）、日期格式识别与格式化（常见模板、示例值、`pattern` 与原生日期控件、测试模式回退、日期默认当天与换一个随机日期）、63 类生成器格式与校验位（身份证 / 统一社会信用代码 / VIN）、长文本拟真/测试模式、多行与单行压平、设置规范化与旧版本迁移、域名匹配、三平台 manifest 生成（Chromium `service_worker` / Firefox `gecko` 配置 / Safari 事件页）。
- **E2E — Vue 表单**（`tests/e2e/vue-form.spec.ts`）：真实 Chromium 中运行 Vite + Vue 3 + Element Plus 验证台，加载构建产物 `dist/content.js`，验证：
  - 字段识别推荐、面板定位（右侧展示 / 右侧空间不足时翻转左侧 / 视口约束）、焦点保持；
  - `Enter` 填入后 Element Plus 字段值与 Vue 状态同步、撤销；
  - `Tab` 切换模式、`R` 重新生成、数字键快速选择；
  - 按类型中文名搜索：输入与退格在搜索框内正常生效、不误触发快捷键、数字键只映射可见项、`Esc` 仅关闭面板；
  - 全部 7 类直填快捷键在 Element Plus 表单中的 `v-model` 同步，以及原生 Vue `input` 的状态同步；
  - 扩展类型（公司名称、开户行、VIN、会员卡号等）的面板识别与填入，以及银行卡号保护；
  - 长文本类型（新闻正文、项目简介、个人简介等）的多段文案填入、空文本域优先展示长文本、单行输入自动压平；
  - 仅暴露 `browser` 命名空间（Firefox / Safari 风格）的宿主环境下同样可正常填充；
  - 测试模式、停用类型、禁用域名、敏感字段保护与未聚焦提示。
- **E2E — 日期格式**（`tests/e2e/date.spec.ts`）：验证默认填充当天日期、按 `R` 换一个随机日期、原生 `date` / `month` / `datetime-local` 控件与带格式提示的文本日期字段按识别格式生成预览并填入（含已有值、`pattern` 推断），以及测试模式下文本保留 `0000` 标记、原生控件回退合法日期与撤销。
- **E2E — 整页扫描**（`tests/e2e/scanner.spec.ts`）：加载 `dist/content.js` 与 `dist/scanner.js`，验证扫描面板（标题、统计、编号徽标与高亮浮层）、枚举规则推荐（学历下拉、性别单选、是否复选）、单选组去重、日期字段格式适配（原生日期与中文格式出生日期）、敏感字段（银行卡号）不可填入、非金融卡号（会员卡号）可正常推荐、中文类型搜索与清除、一键填入全部（同步非受控 DOM 值）以及整批撤销、关闭按钮清理面板与浮层、弹窗打开时仅扫描当前弹窗（Element Plus 风格 `.el-dialog`、原生 `<dialog>`、自定义 `aria-modal`）并在关闭后恢复整页、增量重扫不识别扫描面板自身控件。
- **E2E — 扩展加载**（`tests/e2e/extension.spec.ts`）：以持久化上下文加载 `dist/`，检查 service worker、manifest 快捷键注册（9 个命令、≤4 个预置快捷键）、设置页渲染、类型中文搜索（含空结果提示）与自动保存。

### 目录结构

```text
public/                 manifest.json 与图标（manifest 源模板）
src/
  background/           后台脚本：监听图标点击与快捷键，按需注入内容脚本；整页扫描时跨帧汇总结果、分配全局编号并转发动作消息（Chromium 为 service worker，Firefox / Safari 为事件页）
  content/              内容脚本：Shadow DOM 面板、中文类型搜索、键盘交互、模板/Toast UI、Vue 兼容填值，以及供扫描面板复用的 `__formMintApi` 桥接
  scanner/              整页扫描内容脚本：表单控件收集与选择器生成、枚举规则推荐、高亮浮层与扫描面板、批量填入与撤销
  core/                 字段推断规则、日期格式识别与格式化、可复现 RNG、合成数据生成器与数据池
  options/              设置页
  shared/               类型元数据、消息定义、扫描协议与桥接类型、设置规范化与存储封装、浏览器 API 适配（browser.ts）
demo/                   Vue 3 + Element Plus 表单验证台（Vite）
tests/                  unit / e2e 测试
docs/screenshots/       README 截图
scripts/                构建、图标生成、打包脚本，以及按平台生成 manifest 的 manifest.mjs
```

## 已知限制

- 单字段面板仅作用于当前标签页的主文档；整页扫描面板支持主文档、同源 iframe 与 open Shadow DOM 中的表单控件，跨域 iframe 受浏览器注入权限限制可能无法访问。
- 单字段面板仅支持原生文本类 `<input>`（`text` / `search` / `tel` / `email` / `url` / `number`）、日期类 `<input>`（`date` / `month` / `datetime-local`）与 `<textarea>`；整页扫描面板额外支持 `<select>`（单选）、单选按钮组与复选框，并通过枚举规则或字段推断给出推荐。`contenteditable` 富文本、自定义下拉选择器与自定义日期选择器组件弹层（`readonly` 输入框 + 弹层）等仍不在支持范围内。
- 单字段面板与直填快捷键每次只填充一个字段；整页扫描仅在您主动点击「填入勾选」或「一键填入全部」时批量填入已识别的表单控件，均不会自动提交表单。
- 字段类型识别与枚举推荐为启发式规则，仅影响推荐排序；面板始终展示所有已启用类型，可手动选择。
- 敏感字段保护基于 `type`、标签、`name`/`id`、`autocomplete` 等元数据的启发式判断，不能作为安全边界。
- 拟真模式只保证本地格式与校验位合法，生成的是**虚构合成数据**，不代表真实主体存在，也不保证通过任何真实业务系统的风控或实名核验。
- 快捷键行为受浏览器与操作系统限制；`Tab` 在面板内被用于切换模式并会阻止焦点移出当前字段，如遇页面快捷键冲突请关闭面板后再操作。
- 自动化测试（单元测试与 Playwright E2E）仅在 Chromium 中运行；Firefox 与 Safari 共用同一份源码并通过 `browser`/`chrome` API 适配层与平台化 manifest 生成，但尚未纳入真实浏览器自动化测试，不同版本的浏览器行为可能存在差异。
- Safari 产物需要自行在 macOS 上用 Xcode 转换、签名与分发；Firefox 长期安装需要 AMO 签名。仓库不包含这些平台特定的签名证书与工程文件。

## 参与贡献

欢迎提交 Issue 与 Pull Request。提交前请确保 `npm run typecheck`、`npm test`、`npm run test:e2e` 全部通过，并描述清楚复现场景（如涉及的 Vue / Element Plus / 浏览器版本）。新增数据类型或推断规则时，请同步补充单元测试与 E2E 断言。

## 许可

[MIT](LICENSE)
