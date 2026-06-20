# UTab 技术方案

## 一、技术栈

| 层面 | 选型 |
|------|------|
| 框架 | React 19 + Vite |
| UI 组件库 | @lobehub/ui (基于 Antd 6) |
| 图标 | lucide-react |
| 拖拽 | @dnd-kit/core + @dnd-kit/sortable (Lobe UI SortableList 已封装) |
| 数据存储 | utools.db (本地 NoSQL，支持云端同步) |
| 样式 | antd-style (Lobe UI 内置) |

## 二、数据模型设计

### 2.1 网站/文件夹统一结构

所有桌面项目（网站、文件夹）统一存储，通过 `type` 字段区分。

```ts
// 单个桌面项目
interface DesktopItem {
  _id: string;          // 唯一 ID，格式: "site/{uuid}" 或 "folder/{uuid}"
  _rev?: string;        // utools.db 版本号
  type: 'site' | 'folder';
  order: number;        // 排序序号（拖拽排序后更新）
  
  // 网站字段 (type === 'site')
  url?: string;         // 网站链接
  name?: string;        // 网站名称
  icon?: string;        // 图标 URL 或 base64
  
  // 文件夹字段 (type === 'folder')
  name?: string;        // 文件夹名称
  children?: string[];  // 子项 ID 列表 (引用其他 DesktopItem._id)
}
```

### 2.2 设置数据

```ts
interface Settings {
  _id: 'settings';      // 固定 ID，只有一份
  _rev?: string;
  
  // 背景设置
  background: {
    type: 'bing' | 'unsplash' | 'local' | 'solid' | 'gradient';
    value: string;       // bing: '', unsplash: 'nature'|'city'..., local: base64, solid: '#hex', gradient: 'linear-gradient(...)'
    blur: number;        // 高斯模糊程度 0~20
    darkness: number;    // 暗度 0~100
  };
  
  // 布局设置
  layout: {
    iconSize: number;    // 图标大小 40~120，默认 64
    maxColumns: number;  // 最大列数 3~12，默认 6
  };
}
```

### 2.3 存储策略

- 网站和文件夹各存一个文档，`_id` 前缀区分：`site/xxx`、`folder/xxx`
- 设置单独一个文档 `_id: 'settings'`
- 使用 `utools.db.promises.allDocs('site/')` 批量读取所有网站
- 使用 `utools.db.promises.allDocs('folder/')` 批量读取所有文件夹
- 使用 `utools.db.promises.put()` 增改，`utools.db.promises.remove()` 删除
- utools.db 天然支持多设备云端同步

## 三、组件架构

```
App
├── ThemeProvider (Lobe UI 主题 + 暗色模式)
├── Desktop (主桌面)
│   ├── Background (背景层 - 图片/纯色/渐变 + 模糊 + 暗度)
│   ├── SearchBar (顶部搜索/快捷操作)
│   ├── Grid (Lobe UI Grid - 图标网格)
│   │   ├── SiteItem × N (网站图标)
│   │   │   ├── Image (网站 favicon)
│   │   │   ├── 名称标签
│   │   │   └── 右键菜单 (编辑/删除)
│   │   ├── FolderItem × N (文件夹图标)
│   │   │   ├── 文件夹图标 (内部显示缩略图)
│   │   │   ├── 名称标签
│   │   │   ├── 点击展开 → FolderDrawer
│   │   │   └── 右键菜单 (重命名/删除)
│   │   └── AddButton (+ 号按钮 → 打开添加弹窗)
│   └── SettingsButton (右下角齿轮 → 打开设置)
├── AddModal (添加网站/文件夹弹窗)
│   ├── URL 输入 → 自动抓取名称+图标
│   ├── 名称手动输入
│   └── 图标手动上传/URL
├── FolderDrawer (文件夹展开抽屉)
│   ├── 文件夹内图标网格
│   ├── 拖拽排序
│   └── 拖出文件夹 = 从文件夹移除
├── SettingsDrawer (设置抽屉)
│   ├── 背景设置
│   │   ├── 来源选择 (Tab: 必应/图库/本地/纯色/渐变)
│   │   ├── 模糊度滑块
│   │   └── 暗度滑块
│   ├── 布局设置
│   │   ├── 图标大小滑块
│   │   └── 最大列数滑块
│   └── 导入/导出 (可选)
└── DragOverlay (拖拽时的浮动预览)
```

## 四、核心功能实现方案

### 4.1 拖拽排序 + 合并文件夹

基于 Lobe UI 的 `SortableList` 或直接使用 `@dnd-kit`：

```
拖拽逻辑:
1. 同类排序 → 更新 order 字段
2. 网站拖到文件夹上 → 合并: 创建新文件夹 or 加入已有文件夹
3. 文件夹内的网站拖出 → 移回桌面
4. 使用 DndContext + SortableContext 管理拖拽状态
5. useDroppable 让文件夹成为可放置目标
```

关键点：
- 桌面和文件夹内部是两个独立的 SortableContext
- 文件夹同时是 sortable item 和 droppable zone
- 拖拽到文件夹上方时高亮提示

### 4.2 网站信息自动抓取

通过 preload 脚本实现（前端有 CORS 限制）：

```js
// preload/services.js
const https = require('https');
const http = require('http');

window.siteFetcher = {
  // 获取 favicon
  async fetchFavicon(url) {
    const domain = new URL(url).origin;
    // 方案1: Google favicon API
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
    // 方案2: t3.gstatic.com
    // return `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${domain}&size=128`;
  },
  
  // 获取网站标题
  async fetchTitle(url) {
    return new Promise((resolve, reject) => {
      const client = url.startsWith('https') ? https : http;
      const req = client.get(url, { timeout: 5000 }, (res) => {
        // 处理重定向
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return window.siteFetcher.fetchTitle(res.headers.location).then(resolve).catch(reject);
        }
        let data = '';
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => {
          const match = data.match(/<title[^>]*>([^<]+)<\/title>/i);
          resolve(match ? match[1].trim() : '');
        });
      });
      req.on('error', reject);
      req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
    });
  }
};
```

favicon 直接用 Google API URL（无需 preload），名称抓取需要 preload 的 Node.js 能力。

### 4.3 背景系统

```tsx
// Background 组件逻辑
function Background({ settings }) {
  const bgStyle = {};
  
  switch (settings.background.type) {
    case 'bing':
      // 每日必应壁纸 API
      bgStyle.backgroundImage = `url(https://bingw.jasonzeng.dev/?index=random)`;
      break;
    case 'unsplash':
      // Unsplash 随机图片
      bgStyle.backgroundImage = `url(https://source.unsplash.com/random/1920x1080/?${settings.background.value})`;
      break;
    case 'local':
      bgStyle.backgroundImage = `url(${settings.background.value})`;
      break;
    case 'solid':
      bgStyle.backgroundColor = settings.background.value;
      break;
    case 'gradient':
      bgStyle.background = settings.background.value;
      break;
  }
  
  return (
    <div className="background" style={bgStyle}>
      {/* 模糊层 */}
      <div style={{ backdropFilter: `blur(${settings.background.blur}px)` }} />
      {/* 暗度层 */}
      <div style={{ backgroundColor: `rgba(0,0,0,${settings.background.darkness / 100})` }} />
    </div>
  );
}
```

### 4.4 设置界面

使用 Lobe UI 的 `Form` 组件 + `SliderWithInput`：

```tsx
const settingsItems = [
  {
    title: '背景设置',
    icon: Image,
    key: 'background',
    children: [
      {
        label: '背景来源',
        name: ['background', 'type'],
        children: <Tabs items={bgSourceTabs} />,  // 必应/图库/本地/纯色/渐变
      },
      {
        label: '模糊程度',
        name: ['background', 'blur'],
        children: <SliderWithInput min={0} max={20} step={1} />,
      },
      {
        label: '暗度',
        name: ['background', 'darkness'],
        children: <SliderWithInput min={0} max={100} step={1} />,
      },
    ],
  },
  {
    title: '布局设置',
    icon: LayoutGrid,
    key: 'layout',
    children: [
      {
        label: '图标大小',
        name: ['layout', 'iconSize'],
        children: <SliderWithInput min={40} max={120} step={4} />,
      },
      {
        label: '最大列数',
        name: ['layout', 'maxColumns'],
        children: <SliderWithInput min={3} max={12} step={1} />,
      },
    ],
  },
];
```

## 五、项目目录结构

```
UTab/
├── docs/                           # 文档
│   ├── utools-api.md
│   ├── lobe-ui.md
│   └── technical-plan.md
├── public/
│   ├── plugin.json                 # uTools 插件配置
│   ├── logo.png                    # 插件图标
│   └── preload/
│       ├── services.js             # 预加载脚本（网站信息抓取等）
│       └── package.json            # CommonJS 配置
├── src/
│   ├── main.jsx                    # React 入口
│   ├── main.css                    # 全局样式
│   ├── App.jsx                     # 根组件 + 路由
│   ├── components/
│   │   ├── Desktop/
│   │   │   ├── index.jsx           # 主桌面组件
│   │   │   ├── index.css
│   │   │   ├── Background.jsx      # 背景层
│   │   │   ├── SiteItem.jsx        # 网站图标项
│   │   │   ├── FolderItem.jsx      # 文件夹图标项
│   │   │   └── AddButton.jsx       # 添加按钮
│   │   ├── AddModal/
│   │   │   └── index.jsx           # 添加网站弹窗
│   │   ├── FolderDrawer/
│   │   │   └── index.jsx           # 文件夹展开抽屉
│   │   ├── SettingsDrawer/
│   │   │   └── index.jsx           # 设置抽屉
│   │   └── DragOverlay/
│   │       └── index.jsx           # 拖拽预览
│   ├── hooks/
│   │   ├── useDesktopItems.js      # 桌面数据 CRUD
│   │   ├── useSettings.js          # 设置数据读写
│   │   ├── useDragAndDrop.js       # 拖拽逻辑封装
│   │   └── useSiteFetcher.js       # 网站信息抓取
│   ├── utils/
│   │   ├── favicon.js              # favicon URL 生成
│   │   └── constants.js            # 常量定义
│   └── styles/
│       └── theme.js                # Lobe UI 主题配置
├── index.html                      # Vite 入口 HTML
├── vite.config.js
├── package.json
└── jsconfig.json
```

## 六、开发步骤（建议顺序）

### Phase 1: 基础骨架
1. 安装依赖：@lobehub/ui, antd, lucide-react, @dnd-kit 等
2. 配置 ThemeProvider + 全局样式
3. 实现 Background 组件（先支持纯色）
4. 实现 Grid 布局的桌面骨架
5. 实现 AddButton（+号按钮）

### Phase 2: 网站管理
6. 实现 useDesktopItems hook（utools.db CRUD）
7. 实现 useSettings hook
8. 实现 SiteItem 组件（图标 + 名称 + 右键菜单）
9. 实现 AddModal（添加网站弹窗 + favicon 自动获取）
10. 实现编辑和删除功能

### Phase 3: 拖拽
11. 接入 @dnd-kit 实现拖拽排序
12. 实现文件夹合并（拖到文件夹上自动合并）
13. 实现 FolderItem + FolderDrawer
14. 实现从文件夹拖出

### Phase 4: 设置
15. 实现 SettingsDrawer
16. 背景来源切换（必应/图库/本地/纯色/渐变）
17. 模糊度 + 暗度滑块
18. 图标大小 + 最大列数滑块

### Phase 5: 打磨
19. 深色模式适配
20. 动画和过渡效果
21. 导入/导出功能
22. 错误处理和边界情况
