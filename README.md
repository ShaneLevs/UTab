# UTab

一个简洁的 [uTools](https://u.tools/) 插件，提供可自定义的新标签页，用于管理你的常用网站和书签。

## 功能

- **网站管理** — 添加、编辑、删除常用网站，支持拖拽排序
- **文件夹分组** — 将网站拖拽到一起自动创建文件夹，支持文件夹内管理
- **图标获取** — 自动获取网站 favicon，也支持手动选择图标
- **自定义背景** — 渐变色（13 种预设 + 自定义方向）、纯色、图片背景
- **布局设置** — 可调节图标大小和每行列数
- **快速添加** — 选中文字/链接或从浏览器标签页一键保存到书签
- **全局搜索** — 按 Tab 键快速聚焦搜索框

## 安装

1. 安装 [uTools](https://u.tools/)
2. 在 uTools 插件市场搜索「UTab」安装，或通过开发者模式加载

### 开发者模式

```bash
npm install
npm run dev
```

在 uTools 中启用开发者模式，将 `plugin.json` 所在目录作为插件加载，开发时会连接到 `http://localhost:5173`。

## 构建

```bash
npm run build
```

产物输出到 `dist/` 目录。

## 技术栈

- React 19 + Vite
- Ant Design 6 + @lobehub/ui
- @dnd-kit（拖拽排序）
- lucide-react（图标）
- uTools DB API（数据持久化）

## 许可

MIT
