# Semi Design 文档

> 来源: https://semi.design/zh-CN/start/getting-started
> 获取时间: 2026-06-20

## 概述

Semi Design 由抖音前端团队负责维护，提供 React 版本开箱即用的 70+ 组件、Figma Variant UI Kit。

- 支持 React v16、v17、v18、v19
- 新项目推荐通过 Rsbuild、CreateReactApp、Vite 新建
- 若需要使用 prefixCls、主题、CSS Layer 等编译时定制能力，推荐使用 Webpack 或 Rspack/Rsbuild 作为工程化构建方案

> **注意**: 组件包 `@douyinfe/semi-ui` 适用于 React 版本低于 v19 的情况。如果使用 React v19，请使用 `@douyinfe/semi-ui-19`。

---

## 1、安装 Semi

```bash
# 使用 npm
npm i @douyinfe/semi-ui

# 使用 yarn
yarn add @douyinfe/semi-ui

# 使用 pnpm
pnpm add @douyinfe/semi-ui
```

## 2、使用组件

在 Webpack、Rspack、create-react-app 或 Vite 项目中使用时，无需进行任何编译项配置，直接使用即可。构建时所有相关资源均会按需打包。

```jsx
import React, { Component } from 'react';
// 如果为 React v19，需要从 @douyinfe/semi-ui-19 中导出组件
import { Button, Toast } from '@douyinfe/semi-ui';

const SemiApp = () => {
    return (
        <Button onClick={() => Toast.warning({ content: 'welcome' })}>Hello Semi</Button>
    );
};
```

> 推荐在项目中引入 reset.css，它可以重置浏览器自带的默认样式，避免不同 UA 之间的样式差异。

## 3、在 Next.js 中使用

- 如果仅使用默认主题，在 `transpilePackages` 追加 Semi 相关的 package 即可（Next.js 版本要求 >= v13.1）

```js
// next.config.js
const nextConfig = {
+ transpilePackages: ['@douyinfe/semi-ui', '@douyinfe/semi-icons', '@douyinfe/semi-illustrations'],
};
module.exports = nextConfig;
```

- 如果需要使用定制主题包或 Next.js 版本低于 v13.1，则需要配合 Semi 提供的编译插件 `@douyinfe/semi-next` 使用

```js
// next.config.js
const semi = require('@douyinfe/semi-next').default({
    /* the extension options */
});
module.exports = semi({
    // your custom Next.js configuration
});
```

```css
/* styles/globals.css */
@import '~@douyinfe/semi-ui/dist/css/semi.min.css';
```

**如何在 Next.js 中使用主题包：**

更换 globals.css 中 import 语句的路径，将默认主题 CSS 产物更换为你定制的主题包中的 CSS 产物。例如应用 `@semi-bot/semi-theme-doucreator` 主题包时：

```css
/* styles/globals.css */
@import '~@semi-bot/semi-theme-doucreator/semi.min.css';
```

## 4、在 Remix 中使用

> 注意：以下配置适用于 Remix v1。Remix v2 有多种构建模式，Semi 未进行过完整适配性测试，建议优先参考 Issue 2444 处理。

- @remix 相关包版本要求 > 1.11.0
- 配置 `unstable_cssSideEffectImports: true`，并将 Semi 相关包配置在 `serverDependenciesToBundle` 中

```js
// remix.config.js
module.exports = {
  future: {
+    unstable_cssSideEffectImports: true,
  },
  serverDependenciesToBundle: [
+    /^@douyinfe\/semi-ui/,
+    /^@douyinfe\/semi-icons/,
+    /^@douyinfe\/semi-illustrations/,
  ],
};
```

```tsx
// root.tsx
+ import { cssBundleHref } from "@remix-run/css-bundle";

 export const links = () => {
   return [
+     ...(cssBundleHref ? [{ rel: "stylesheet", href: cssBundleHref }] : []),
   ];
 };
```

## 5、UMD 方式使用组件

> 我们并不推荐直接使用已构建文件，这样会全量引入所有组件，无法实现按需加载。但如果确实有非构建场景的需求，可以通过以下方式引用。

在浏览器中使用 script 和 link 标签直接引入文件，并使用全局变量 `SemiUI`、`SemiIcons`、`SemiIllustrations`。

### JS 资源

| 资源 | URL |
|------|-----|
| semi-ui (min) | https://unpkg.com/@douyinfe/semi-ui@2.27.0/dist/umd/semi-ui.min.js |
| semi-icons (min) | https://unpkg.com/@douyinfe/semi-icons@latest/dist/umd/semi-icons.min.js |
| semi-illustrations (min) | https://unpkg.com/@douyinfe/semi-illustrations@latest/dist/umd/semi-illustrations.min.js |
| semi-ui (normal) | https://unpkg.com/@douyinfe/semi-ui@2.27.0/dist/umd/semi-ui.js |
| semi-icons (normal) | https://unpkg.com/@douyinfe/semi-icons@latest/dist/umd/semi-icons.js |
| semi-illustrations (normal) | https://unpkg.com/@douyinfe/semi-illustrations@latest/dist/umd/semi-illustrations.js |

### CSS 资源

| 资源 | URL |
|------|-----|
| semi.css | https://unpkg.com/@douyinfe/semi-ui@2.27.0/dist/css/semi.css |
| semi-icons.css | https://unpkg.com/@douyinfe/semi-icons@latest/dist/css/semi-icons.css |

---

## 组件分类总览

### 基础
- Layout 布局、Grid 栅格、Resizable 伸缩框
- Button 按钮、FloatButton 悬浮按钮
- Typography 版式、Divider 分割线、Icon 图标、Space 间距

### Plus 组件
- Chat 对话、CodeHighlight 代码高亮、Markdown 渲染器
- DragMove 拖拽移动、JsonViewer JSON 编辑器、HotKeys 快捷键
- Lottie 动画、AudioPlayer 音频播放器、VideoPlayer 视频播放器

### 输入类
- AutoComplete 自动完成、Cascader 级联选择、Checkbox 复选框
- ColorPicker 颜色选择器、DatePicker 日期选择器、Form 表单
- Input 输入框、InputNumber 数字输入框、PinCode 验证码输入
- Radio 单选框、Rating 评分、Select 选择器
- Slider 滑动选择器、Switch 开关、TagInput 标签输入框
- TimePicker 时间选择器、Transfer 穿梭框、TreeSelect 树选择器、Upload 上传

### 导航类
- Anchor 锚点、BackTop 回到顶部、Breadcrumb 面包屑
- Navigation 导航、Pagination 翻页器、Steps 步骤
- Tabs 标签栏、Tree 树形控件

### 展示类
- Avatar 头像、Badge 徽章、Calendar 日历、Card 卡片
- Carousel 轮播图、Collapse 折叠面板、Collapsible 折叠
- Descriptions 描述列表、Dropdown 下拉框、Empty 空状态
- Highlight 高亮文本、Image 图片、Cropper 图片裁切
- List 列表、Modal 模态对话框、OverflowList 折叠列表
- Popover 气泡卡片、ScrollList 滚动列表、SideSheet 滑动侧边栏
- Table 表格、Tag 标签、Timeline 时间轴
- Tooltip 工具提示、UserGuide 用户引导

### 反馈类
- Banner 通知横幅、Notification 通知、Feedback 反馈
- Popconfirm 气泡确认框、Progress 进度条
- Skeleton 骨架屏、Spin 加载器、Toast 提示

### 其他
- ConfigProvider 全局配置、LocaleProvider 多语言

### AI 组件 (New)
- AIComponent 能力介绍、AIChatInput 聊天输入框
- AIChatDialogue AI 对话、Sidebar 侧边信息栏
