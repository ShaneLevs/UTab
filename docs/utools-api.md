# uTools 开发者文档 -- 结构化摘要

> 来源: https://www.u-tools.cn/docs/developer/
> 抓取时间: 2026-06-19

---

## 1. 插件基本结构和目录

```
{plugin}/
├── plugin.json       # 必需，核心配置文件
├── preload.js        # 可选，预加载脚本
├── index.html        # 必需，主页面入口
├── index.js
└── index.css
```

**最少文件要求**: `plugin.json` + `logo` 字段 + `main` 或 `preload` 字段。

**框架项目 (Webpack + React 示例)**:
```
public/foo.html          # 独立窗口 HTML
src/foo/
├── index.js             # React 启动入口
├── index.less
└── App.js
bridge/
├── preload.js           # 主窗口 preload
└── foo_preload.js       # 独立窗口 preload
```

---

## 2. plugin.json 完整字段说明

```json
{
  "main": "index.html",
  "logo": "logo.png",
  "preload": "preload.js",
  "pluginSetting": {
    "single": true,
    "height": 544
  },
  "features": [
    {
      "code": "hello",
      "explain": "hello world",
      "icon": "icon.png",
      "mainPush": false,
      "mainHide": false,
      "platform": ["win32", "darwin", "linux"],
      "cmds": ["hello", "你好"]
    }
  ]
}
```

### 基础字段
| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `main` | string | 是 | 相对路径的 .html 入口文件 |
| `logo` | string | 是 | 相对路径的 Logo 文件 |
| `preload` | string | 否 | 预加载脚本 .js 文件，可使用 Node.js 和 Electron API |

### pluginSetting (插件设置)
| 字段 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `single` | boolean | true | 是否单例模式运行 |
| `height` | number | 544 | 插件初始高度(像素)，可用 `setExpendHeight` 动态修改 |

### features (功能指令集合，最少1个)
| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `code` | string | 是 | 功能编码，必须唯一 |
| `explain` | string | 否 | 功能描述 |
| `icon` | string | 否 | 功能图标(.png/.jpg/.svg)，相对路径 |
| `mainPush` | boolean | 否 | 是否向搜索框推送内容 |
| `mainHide` | boolean | 否 | 为 true 时不主动显示主搜索框 |
| `cmds` | Array | 是 | 指令集合(功能指令 + 匹配指令) |

### 匹配指令类型
| type | 用途 | 关键字段 |
|---|---|---|
| `"regex"` | 正则匹配文本 | `match`(正则字符串), `label`, `minLength`, `maxLength` |
| `"over"` | 匹配任意文本 | `exclude`(排除正则), `minLength`, `maxLength`(默认10000) |
| `"img"` | 匹配图像 | `label` |
| `"files"` | 匹配文件(夹) | `fileType`("file"/"directory"), `extensions`, `match`, `minLength`, `maxLength` |
| `"window"` | 匹配系统窗口 | `match.app`(应用名数组), `match.title`(正则), `match.class`(Windows) |

---

## 3. 生命周期和事件 API

### `utools.onPluginEnter(callback)`
进入插件应用时触发。回调参数 `PluginEnterAction`:
```ts
interface PluginEnterAction {
  code: string;           // feature.code
  type: "text" | "img" | "file" | "regex" | "over" | "window";
  payload: string | MatchFile[] | MatchWindow;
  from: "main" | "panel" | "hotkey" | "reirect";
  option?: { mainPush: boolean };
}
```
- `from` 来源: `main`(主面板), `panel`(超级面板), `hotkey`(快捷键), `reirect`(重定向)
- `MatchFile`: `{ isFile, isDirectory, name, path }`
- `MatchWindow`: `{ id, class, title, x, y, width, height, appPath, pid, app }`

```js
utools.onPluginEnter(({ code, type, payload, option, from }) => {
  console.log("进入插件:", code, type, payload, "来源:", from);
});
```

### `utools.onPluginOut(callback)`
插件退出时触发。`isKill` 为 true 表示进程结束，false 表示隐藏后台。
```js
utools.onPluginOut((isKill) => {
  if (isKill) {
    console.log("用户结束运行插件应用");
  } else {
    console.log("插件应用被隐藏后台");
  }
});
```

### `utools.onMainPush(callback, onSelect)`
向搜索框推送内容(需设置 `feature.mainPush: true`)。
```js
utools.onMainPush(
  ({ code, type, payload }) => {
    return [
      { icon: "icon.png", text: "选项1", title: "help text" },
      { text: "选项2", anyField: "xxxx" }
    ];
  },
  ({ code, type, payload, option }) => {
    if (option.xxx) return true; // 返回 true 进入插件
    utools.hideMainWindowPasteText(option.text); // 静默执行
  }
);
```

### `utools.onPluginDetach(callback)`
插件分离为独立窗口时触发。

### `utools.onDbPull(callback)`
多设备数据同步到本地时触发，参数 `docs: DbDoc[]`。

---

## 4. 数据存储 API (utools.db)

基于 NoSQL 设计，数据存储在本地，可开启云端同步。文档内容不超过 **1M**。

### 核心类型
```ts
interface DbDoc {
  _id: string;
  _rev?: string;
  [key: string]: unknown;
}

interface DbResult {
  id: string;
  rev?: string;
  ok?: boolean;
  error?: boolean;
  name?: string;
  message?: string;
}
```

### `utools.db.put(doc)` / `utools.db.promises.put(doc)`
创建或更新文档。`_id` 不存在则新建，已存在则更新。更新时 `_rev` 不可省略。
```js
// 同步版本
const result = utools.db.put({ _id: "test/doc-1", a: "value1", b: "value2" });
if (result.ok) {
  doc._rev = result.rev; // 必须保存 rev
}
```

### `utools.db.get(id)` / `utools.db.promises.get(id)`
根据 ID 获取文档，不存在返回 null。
```js
const doc = await utools.db.promises.get("test/doc-1");
```

### `utools.db.remove(doc|id)` / `utools.db.promises.remove(doc|id)`
删除文档，支持传文档对象或 ID 字符串。
```js
await utools.db.promises.remove("test/doc-1");
// 或
await utools.db.promises.remove(doc);
```

### `utools.db.bulkDocs(docs)` / `utools.db.promises.bulkDocs(docs)`
批量创建或更新文档。
```js
const docs = [
  { _id: "test/doc-2", a: "a2", b: "b2" },
  { _id: "test/doc-3", a: "a3", b: "b3" }
];
const results = await utools.db.promises.bulkDocs(docs);
results.forEach(ret => {
  if (ret.ok) docs.find(x => x._id === ret.id)._rev = ret.rev;
});
```

### `utools.db.allDocs([idStartsWith|ids])` / `utools.db.promises.allDocs(...)`
筛选文档数组。支持: 前缀字符串、ID 数组、无参数(全部)。
```js
const docs1 = await utools.db.promises.allDocs("test/");      // 前缀匹配
const docs2 = await utools.db.promises.allDocs(["id1", "id2"]); // ID 数组
const docs3 = await utools.db.promises.allDocs();               // 全部
```

### `utools.db.postAttachment(id, attachment, type)` / `utools.db.promises.postAttachment(...)`
存储附件到新文档，附件最大 **10M**，只能创建不能更新。
```js
const fileBuffer = fs.readFileSync("/path/to/test.png");
await utools.db.promises.postAttachment("test-image", fileBuffer, "image/png");
```

### `utools.db.getAttachment(id)` / `utools.db.getAttachmentType(id)`
获取附件 Buffer 和类型。

### `utools.db.replicateStateFromCloud()`
判断云端同步状态：`null`(未开启), `0`(已完成), `1`(同步中)。

**注意**: 多设备编辑同一文档会产生冲突，应将内容分散到多个文档。

---

## 5. 窗口和 UI API

### 窗口控制
```js
utools.hideMainWindow(isRestorePreWindow)  // 隐藏主窗口，默认焦点回归前窗口
utools.showMainWindow()                     // 显示主窗口
utools.setExpendHeight(300)                 // 设置插件高度(像素)
utools.outPlugin(isKill?)                   // 退出插件，isKill=true 结束进程
```

### 子输入框
```js
utools.setSubInput(({ text }) => {          // 设置子输入框
  console.log(text);
}, "搜索", true);                           // placeholder, isFocus
utools.removeSubInput();                     // 移除
utools.setSubInputValue("hello");            // 设值
utools.subInputFocus();                      // 聚焦
utools.subInputBlur();                       // 失焦，插件获焦
utools.subInputSelect();                     // 聚焦并全选
```

### 跳转
```js
utools.redirect("翻译", "hello world");
utools.redirect(["聚合翻译", "翻译"], "hello world");
utools.redirect(["OCR 文字识别", "OCR 文字识别"], { type: "img", data: "base64..." });
utools.redirect(["JSON 编辑器", "Json"], { type: "files", data: "/path/to/test.json" });
```

### 文件对话框
```js
const files = utools.showOpenDialog({
  filters: [{ name: "plugin.json", extensions: ["json"] }],
  properties: ["openFile"]
});
const savePath = utools.showSaveDialog({
  title: "保存位置",
  defaultPath: utools.getPath("downloads"),
  buttonLabel: "保存"
});
```

### 页面内查找
```js
utools.findInPage("hello world");
utools.stopFindInPage("clearSelection"); // clearSelection | keepSelection | activateSelection
```

### 拖拽文件
```js
utools.startDrag("/path/to/abc.txt");
utools.startDrag(["/path/to/1.txt", "/path/to/2.txt"]);
```

### `utools.createBrowserWindow(url, options, callback)` -- 创建独立窗口
```js
const win = utools.createBrowserWindow(
  "test.html",
  {
    show: false,
    title: "测试窗口",
    webPreferences: {
      preload: "test_preload.js",
    },
  },
  () => {
    win.show();
    win.setAlwaysOnTop(true);
  }
);
```

**通信机制**:
- 主窗口 -> 独立窗口: `win.webContents.send("channel", data)`
- 独立窗口 -> 主窗口: `utools.sendToParent("channel", data)`
- 接收消息统一: `ipcRenderer.on("channel", callback)`

### 其他窗口 API
```js
utools.getWindowType()   // "main" | "detach" | "browser"
utools.isDarkColors()    // 是否深色主题
utools.sendToParent(channel, ...args)  // 向父窗口发消息
```

---

## 6. 文件和系统 API

### 文件系统
```js
utools.shellOpenPath(fullPath)           // 系统默认方式打开文件
utools.shellTrashItem(fullPath)          // 删除文件到回收站
utools.shellShowItemInFolder(fullPath)   // 在文件管理器中显示
utools.shellOpenExternal(url)            // 系统浏览器打开 URL
utools.shellBeep()                       // 播放系统提示音
```

### 路径获取
```js
utools.getPath("home")        // 用户主目录
utools.getPath("appData")     // 应用程序数据目录
utools.getPath("userData")    // 用户数据目录
utools.getPath("temp")        // 临时目录
utools.getPath("desktop")     // 桌面目录
utools.getPath("documents")   // 文档目录
utools.getPath("downloads")   // 下载目录
```

### 系统信息
```js
utools.getAppName()        // 软件名称
utools.getAppVersion()     // 软件版本
utools.getNativeId()       // 设备 ID
utools.getFileIcon(".txt") // 系统图标 (返回 base64 Data Url)
utools.isDev()             // 是否开发环境
utools.isMacOS()           // 是否 macOS
utools.isWindows()         // 是否 Windows
utools.isLinux()           // 是否 Linux
```

### 读取活动窗口
```js
const folderPath = await utools.readCurrentFolderPath(); // 读取文件管理器路径
const url = await utools.readCurrentBrowserUrl();         // 读取浏览器 URL
```

---

## 7. 复制和输入 API

### 复制
```js
utools.copyText("Hello World!")              // 复制文本
utools.copyFile("/path/to/file.txt")         // 复制文件
utools.copyFile(["/path/to/1.txt", "/2.txt"]) // 复制多个文件
utools.copyImage("data:image/png;base64,...") // 复制图像
utools.getCopyedFiles()                       // 获取剪贴板文件列表
```

### 输入 (粘贴到外部应用)
```js
utools.hideMainWindowPasteText("Hello!")      // 隐藏窗口并粘贴文本
utools.hideMainWindowPasteFile("/path/file")   // 隐藏窗口并粘贴文件
utools.hideMainWindowPasteImage("base64...")  // 隐藏窗口并粘贴图像
utools.hideMainWindowTypeString("文本输入")    // 模拟输入法输入(支持 Emoji)
```

---

## 8. 屏幕 API

```js
// 屏幕取色
utools.screenColorPick(({ hex, rgb }) => { console.log(hex, rgb); });

// 屏幕截图
utools.screenCapture((image) => {
  utools.redirect(['OCR 文字识别', '文字识别+翻译'], image);
});

// 显示器信息
utools.getPrimaryDisplay()     // 主显示器
utools.getAllDisplays()         // 所有显示器
utools.getCursorScreenPoint()   // 鼠标位置 { x, y }
```

---

## 9. 用户和付费 API

```js
const user = utools.getUser();
// user: { avatar, nickname, type: "member"|"user" } | null

const purchased = utools.isPurchasedUser();
// false: 未付费, true: 永久授权, "yyyy-mm-dd hh:mm:ss": 到期时间
```

---

## 10. 动态指令和模拟按键

### 动态指令
```js
utools.setFeature({
  code: Date.now().toString(),
  explain: "测试动态功能",
  cmds: ["测试"]
});
utools.getFeatures()           // 获取所有动态指令
utools.removeFeature("code")   // 删除指令
```

### 模拟按键和鼠标
```js
utools.simulateKeyboardTap("enter");                   // Enter 键
utools.simulateKeyboardTap("v", "ctrl");               // Ctrl+V
utools.simulateKeyboardTap("a", "ctrl", "alt");        // Ctrl+Alt+A
utools.simulateMouseMove(50, 50);                      // 鼠标移动
utools.simulateMouseClick(100, 100);                    // 左键单击
utools.simulateMouseDoubleClick(100, 100);              // 左键双击
utools.simulateMouseRightClick(100, 100);               // 右键单击
```

---

## 11. preload 脚本用法

### 核心概念
- preload.js 在窗口加载前执行，运行在独立的预加载环境
- 可使用 Node.js 原生能力和 Electron 渲染进程 API
- 遵循 **CommonJS 规范**，使用 `require` 引入模块
- **代码不能进行打包/压缩/混淆**，必须清晰可读
- 应与 plugin.json 同目录或子目录

### 前端访问 preload 暴露的 API
```js
// preload.js
const fs = require("fs");
window.customApis = {
  readFile: (path) => fs.readFileSync(path, "utf8"),
};
```
```jsx
// 前端 React 组件
useEffect(() => {
  window.customApis.readFile("/path/to/README.md").then((data) => {
    setFile(data);
  });
}, []);
```

### 引入 Node.js 模块
```js
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execSync } = require("node:child_process");
```

### 引入第三方模块
1. 同级目录下创建 `package.json`: `{ "type": "commonjs" }`
2. 在该目录下 `npm install <package>`
3. preload.js 中 `require("<package>")`

### 引入 Electron API
```js
const { clipboard, nativeImage } = require("electron");
```

---

## 12. 前端开发最佳实践

1. **框架选择**: 可使用 Vue 或 React 等主流前端框架增强界面
2. **uTools API 调用**: 在前端代码中通过 `window.utools.xxx()` 直接调用 (uTools 会注入到 window)
3. **Node.js 能力**: 通过 preload 暴露到 `window` 对象，前端通过 `window.customApis.xxx()` 调用
4. **深色模式**: 推荐使用 Web 原生方式检测而非 `utools.isDarkColors()`:
   ```js
   const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
   window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
     theme = e.matches ? 'dark' : 'light';
   });
   ```
5. **数据存储**: 使用 `utools.db` 做本地持久化，将数据分散到多个文档避免多设备冲突
6. **窗口类型判断**: 使用 `utools.getWindowType()` 区分 `main`/`detach`/`browser` 窗口
7. **独立窗口通信**: 严格遵循 `webContents.send` (主->子) 和 `sendToParent` (子->主) 的单向通信模式
8. **AI Agent 模式**: 无 UI 插件可只配置 `logo`、`preload`、`tools`，不需要 `main` 和 `features`
9. **开发环境**: 使用 uTools 开发者工具接入开发，通过 `utools.isDev()` 判断环境
