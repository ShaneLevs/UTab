# Lobe UI 组件库文档摘要

> 来源: https://ui.lobehub.com
> 抓取时间: 2026-06-19

---

## 1. 基本信息与安装

**包名**: `@lobehub/ui` (npm, v5.15.17)
**描述**: 开源 UI 组件库，专为构建 AIGC Web 应用设计。基于 Ant Design 构建，完全兼容 Antd 组件。
**协议**: MIT
**文档站点**: https://ui.lobehub.com

### 安装

```bash
bun add @lobehub/ui
# 或
npm install @lobehub/ui
```

### Peer 依赖

- `react` ^19.0.0
- `react-dom` ^19.0.0
- `antd` ^6.1.1
- `motion` ^12.0.0
- `@lobehub/icons` ^5.0.0
- `@lobehub/fluent-emoji` ^4.0.0

### 引入方式

```tsx
import { ThemeProvider, Button } from '@lobehub/ui';

export default () => (
  <ThemeProvider>
    <Button>Hello AIGC</Button>
  </ThemeProvider>
);
```

### 全局 Provider

```tsx
import { ConfigProvider } from '@lobehub/ui';
import { motion } from 'motion/react';

export default () => (
  <ConfigProvider motion={motion}>
    <App />
  </ConfigProvider>
);
```

### 国际化

```tsx
import { I18nProvider } from '@lobehub/ui';
import formMessages from '@lobehub/ui/i18n/resources/form';
import hotkeyMessages from '@lobehub/ui/i18n/resources/hotkey';

<I18nProvider resources={[formMessages, hotkeyMessages]}>
  <App />
</I18nProvider>;
```

---

## 2. 各组件 API 详解

### 2.1 ActionIcon (操作图标按钮)

**文件**: `src/ActionIcon/ActionIcon.tsx`
**用途**: 图标按钮，支持 tooltip、loading、glass 效果、shadow 等，内部基于 Center 布局 + Icon + Tooltip 组合。

**Props (`ActionIconProps`)**:

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `icon` | `IconProps['icon'] \| ReactNode` | - | 图标，支持 lucide-react 图标 |
| `size` | `number \| IconSizeType \| ActionIconSizeConfig` | `'middle'` | 尺寸，可选 `'small'` / `'middle'` / `'large'` |
| `variant` | `'borderless' \| 'filled' \| 'outlined'` | `'borderless'` | 样式变体 |
| `active` | `boolean` | - | 激活状态 |
| `danger` | `boolean` | - | 危险状态 |
| `disabled` | `boolean` | - | 禁用 |
| `loading` | `boolean` | - | 加载中，自动替换为 Loader2 图标并旋转 |
| `glass` | `boolean` | - | 毛玻璃效果 |
| `shadow` | `boolean` | - | 阴影效果 |
| `title` | `TooltipProps['title']` | - | tooltip 文本 |
| `tooltipProps` | `Omit<TooltipProps, 'children' \| 'title'>` | - | 自定义 tooltip 属性 |
| `spin` | `boolean` | - | 图标旋转 |
| `color` | lucide color prop | - | 图标颜色 |
| `fill` | lucide fill prop | - | 图标填充色 |

**用法示例**:

```tsx
import { ActionIcon } from '@lobehub/ui';
import { Settings, Trash } from 'lucide-react';

// 基础用法
<ActionIcon icon={Settings} />

// 不同变体
<ActionIcon icon={Settings} variant="filled" />
<ActionIcon icon={Settings} variant="outlined" />
<ActionIcon icon={Settings} variant="outlined" shadow />

// 状态控制
<ActionIcon icon={Settings} active title="Settings" />
<ActionIcon icon={Trash} danger />
<ActionIcon icon={Settings} loading />
<ActionIcon icon={Settings} disabled />

// 尺寸
<ActionIcon icon={Settings} size="small" />
<ActionIcon icon={Settings} size="large" />

// 自定义尺寸对象
<ActionIcon icon={Settings} size={{ blockSize: 40, borderRadius: 8, size: 20 }} />
```

---

### 2.2 Grid (网格布局)

**文件**: `src/Grid/Grid.tsx`
**用途**: 响应式网格布局，基于 CSS 变量的自动流式布局，内部使用 Flexbox。

**Props (`GridProps`)**:

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `gap` | `string \| number` | `'1em'` | 网格间距 |
| `rows` | `number` | `3` | 每行最大列数 |
| `maxItemWidth` | `string \| number` | `240` | 每个子元素的最大宽度 |

**用法示例**:

```tsx
import { Grid } from '@lobehub/ui';

<Grid width="100%" gap={16} rows={3} maxItemWidth={100}>
  <div style={{ background: 'gray', height: 100 }} />
  <div style={{ background: 'gray', height: 100 }} />
  <div style={{ background: 'gray', height: 100 }} />
  <div style={{ background: 'gray', height: 100 }} />
</Grid>
```

---

### 2.3 Modal (弹窗)

**文件**: `src/Modal/Modal.tsx`
**用途**: 弹窗组件，**自动响应式** -- 在桌面端显示为 Antd Modal，在移动端自动切换为底部 Drawer。支持全屏功能。

**Props (`ModalProps`)**:

继承 Antd `ModalProps`，额外增加：

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `allowFullscreen` | `boolean` | - | 允许全屏切换 |
| `enableResponsive` | `boolean` | `true` | 自动响应式（移动端切换为 Drawer） |
| `height` | `string` | `'75dvh'` | 弹窗高度 |
| `width` | `number` | `700` | 弹窗宽度 |
| `paddings` | `{ desktop?: number; mobile?: number }` | - | 自定义内边距 |

**用法示例**:

```tsx
import { Modal } from '@lobehub/ui';

<Modal
  open={open}
  title="Settings"
  onCancel={() => setOpen(false)}
  onOk={() => { /* confirm */ }}
  width={700}
  height="75dvh"
  allowFullscreen
  enableResponsive
  footer={null}
>
  <div>Modal content</div>
</Modal>
```

---

### 2.4 Drawer (抽屉)

**文件**: `src/Drawer/Drawer.tsx`
**用途**: 抽屉组件，支持侧边栏布局（sidebar + content 分栏），支持 `containerMaxWidth` 限制内容最大宽度。

**Props (`DrawerProps`)**:

继承 Antd `DrawerProps`，额外增加：

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `sidebar` | `ReactNode` | - | 侧边栏内容，启用后自动分栏 |
| `sidebarWidth` | `number` | `280` | 侧边栏宽度 |
| `containerMaxWidth` | `number \| string` | `1024` | 内容区最大宽度 |
| `noHeader` | `boolean` | - | 隐藏头部 |
| `extra` | `ReactNode` | - | 头部额外操作区 |

**用法示例**:

```tsx
import { Drawer } from '@lobehub/ui';

// 基础抽屉
<Drawer open={open} onClose={() => setOpen(false)} title="Settings">
  <div>Content</div>
</Drawer>

// 带侧边栏
<Drawer
  open={open}
  onClose={() => setOpen(false)}
  title="Configuration"
  sidebar={<div>Sidebar Navigation</div>}
  sidebarWidth={280}
  containerMaxWidth={1024}
>
  <div>Main Content</div>
</Drawer>
```

---

### 2.5 SliderWithInput (滑块 + 数字输入)

**文件**: `src/SliderWithInput/SliderWithInput.tsx`
**用途**: 将 Antd Slider 和 InputNumber 组合在一起的复合组件。

**Props (`SliderWithInputProps`)**:

继承 Antd `SliderSingleProps`，额外增加：

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `changeOnWheel` | `boolean` | - | 滚轮改变值 |
| `controls` | `boolean` | - | 显示输入框加减按钮 |
| `gap` | `FlexboxProps['gap']` | `16` | 滑块与输入框的间距 |
| `size` | `InputNumberProps['size']` | - | 尺寸 |
| `unlimitedInput` | `boolean` | `false` | 输入框不限制最大值 |

**用法示例**:

```tsx
import { SliderWithInput } from '@lobehub/ui';

const [value, setValue] = useState(50);

<SliderWithInput
  min={0}
  max={100}
  step={1}
  value={value}
  onChange={setValue}
  size="middle"
  gap={16}
/>
```

---

### 2.6 Input 系列

**导出组件**: `Input`, `InputNumber`, `InputPassword`, `TextArea`, `InputOPT`

**Props**: 继承 Antd InputProps，额外增加 `shadow` 属性。

```tsx
import { Input, InputNumber, InputPassword, TextArea, InputOPT } from '@lobehub/ui';

<Input placeholder="Enter text" />
<InputNumber min={0} max={100} step={1} />
<InputPassword placeholder="Password" />
<TextArea rows={4} placeholder="Multi-line" resize />
<InputOPT length={6} />
```

---

### 2.7 Form (表单)

**文件**: `src/Form/Form.tsx`
**用途**: 基于 Antd Form 的增强表单，支持分组（Group/Flat 两种模式）、折叠、自动响应式布局、提交 footer。

**Props (`FormProps`)**:

继承 Antd `FormProps`，额外增加：

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `items` | `FormGroupItemType[] \| FormItemProps[]` | `[]` | 表单项配置 |
| `itemsType` | `'group' \| 'flat'` | `'group'` | 分组模式 |
| `variant` | `'filled' \| 'outlined' \| 'borderless'` | `'borderless'` | 样式变体 |
| `collapsible` | `boolean` | - | 是否可折叠分组 |
| `footer` | `ReactNode` | - | 表单底部内容 |
| `gap` | `number \| string` | - | 表单项间距 |

**子组件**: `Form.FormItem`, `Form.FormGroup`, `Form.FormSubmitFooter`, `Form.FormTitle`

**用法示例**:

```tsx
import { Form, InputNumber, Select, Switch } from '@lobehub/ui';

const items = [
  {
    children: [
      {
        children: <Select options={[{ label: 'English', value: 'en' }]} />,
        desc: 'Editor language',
        label: 'Language',
        name: 'i18n',
      },
      {
        children: <Switch />,
        desc: 'Reduce animation',
        label: 'Reduce Animation',
        name: 'liteAnimation',
        valuePropName: 'checked',
      },
    ],
    icon: Palette,
    key: 'theme',
    title: 'Theme Settings',
  },
];

<Form
  form={form}
  initialValues={data}
  items={items}
  itemMinWidth="max(30%,240px)"
  collapsible
  onFinish={handleSubmit}
  footer={<Form.FormSubmitFooter onReset={handleReset} />}
/>
```

---

### 2.8 Image (图片)

**文件**: `src/Image/Image.tsx`
**用途**: 包装 Antd Image，增加 loading skeleton、actions overlay、variant 样式、暗色模式 fallback。

**Props (`ImageProps`)**:

继承 Antd `ImageProps`，额外增加：

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `isLoading` | `boolean` | - | 显示加载骨架屏 |
| `variant` | `'borderless' \| 'filled' \| 'outlined'` | `'filled'` | 样式变体 |
| `objectFit` | `'cover' \| 'contain'` | `'cover'` | 图片适配方式 |
| `actions` | `ReactNode` | - | 操作按钮覆盖层 |
| `alwaysShowActions` | `boolean` | - | 始终显示操作按钮 |

**用法示例**:

```tsx
import { Image, PreviewGroup } from '@lobehub/ui';

// 基础用法
<Image src="/avatar.png" width={200} height={200} />

// 带操作按钮
<Image src="/photo.jpg" actions={<button>Edit</button>} alwaysShowActions variant="outlined" />

// 图片预览组
<PreviewGroup items={['/img1.jpg', '/img2.jpg', '/img3.jpg']}>
  <Image src="/img1.jpg" width={100} />
</PreviewGroup>
```

---

### 2.9 ColorSwatches (颜色选择器)

**文件**: `src/ColorSwatches/ColorSwatches.tsx`
**用途**: 颜色色板选择器，支持预设颜色列表和自定义 ColorPicker。

**Props (`ColorSwatchesProps`)**:

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `colors` | `ColorSwatchesItemType[]` | - | 颜色选项列表 `{ color, key?, title? }` |
| `value` | `string` | - | 受控选中颜色 |
| `defaultValue` | `string` | - | 默认选中颜色 |
| `onChange` | `(color?: string) => void` | - | 颜色改变回调 |
| `size` | `number` | `24` | 色块尺寸(px) |
| `shape` | `'circle' \| 'square'` | `'circle'` | 色块形状 |
| `enableColorPicker` | `boolean` | - | 启用自定义取色器 |
| `enableColorSwatches` | `boolean` | `true` | 启用预设色板 |

**用法示例**:

```tsx
import { ColorSwatches } from '@lobehub/ui';

<ColorSwatches
  colors={[
    { color: '#ff4d4f', title: 'Red' },
    { color: '#1677ff', title: 'Blue' },
    { color: '#52c41a', title: 'Green' },
  ]}
  value={selectedColor}
  onChange={setSelectedColor}
  size={24}
  shape="circle"
  enableColorPicker
/>
```

---

### 2.10 Tabs (标签页)

**文件**: `src/Tabs/Tabs.tsx`
**用途**: 包装 Antd Tabs，增加 `compact` 紧凑模式、`variant` 变体（square/rounded/point）。

```tsx
import { Tabs } from '@lobehub/ui';

<Tabs
  variant="rounded"
  compact
  items={[
    { key: '1', label: 'Tab 1', children: <div>Content 1</div> },
    { key: '2', label: 'Tab 2', children: <div>Content 2</div> },
  ]}
/>
```

---

### 2.11 DropdownMenu (下拉菜单)

**文件**: `src/base-ui/DropdownMenu/`

基于 `@base-ui/react/menu` 构建，支持复合菜单结构。

```tsx
import { DropdownMenu } from '@lobehub/ui';

<DropdownMenu
  items={[
    { key: 'edit', label: 'Edit', icon: Edit },
    { key: 'copy', label: 'Copy', icon: Copy },
    { key: 'delete', label: 'Delete', icon: Trash, danger: true },
    { type: 'divider' },
    { key: 'settings', label: 'Settings', icon: Settings },
  ]}
  trigger="click"
  placement="bottomLeft"
>
  <button>Open Menu</button>
</DropdownMenu>
```

---

## 3. 主题定制与暗色模式

### ThemeProvider

**文件**: `src/ThemeProvider/ThemeProvider.tsx`

`ThemeProvider` 是核心主题组件，基于 `antd-style` 的 `ThemeProvider` 扩展。

**Props (`ThemeProviderProps`)**:

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `customTheme` | `{ primaryColor?: PrimaryColors; neutralColor?: NeutralColors }` | - | 自定义主色和中性色 |
| `customFonts` | `string[]` | - | 自定义字体 URL 列表 |
| `enableCustomFonts` | `boolean` | `true` | 是否加载自定义字体 |
| `enableGlobalStyle` | `boolean` | `true` | 是否注入全局样式 |
| `customStylish` | `(theme) => object` | - | 自定义 CSS-in-JS 样式 |
| `customToken` | `(theme) => object` | - | 自定义 Antd token |
| `theme` | Antd theme | - | Antd 主题配置 |

### 主色与中性色

```tsx
// 预定义主色 (12种)
type PrimaryColors = 'blue' | 'cyan' | 'geekblue' | 'gold' | 'green' | 'lime'
  | 'magenta' | 'orange' | 'purple' | 'red' | 'volcano' | 'yellow';

// 预定义中性色 (5种)
type NeutralColors = 'mauve' | 'olive' | 'sage' | 'sand' | 'slate';

<ThemeProvider
  customTheme={{
    primaryColor: 'blue',
    neutralColor: 'slate',
  }}
>
  <App />
</ThemeProvider>
```

### 暗色模式

**完全支持暗色模式**。通过 `ThemeProvider` 自动处理，基于 `antd-style` 的 `useThemeMode()` hook。

- `Input` 组件在暗色模式下自动切换为 `filled` 变体
- `Image` 组件在暗色模式下使用不同的 fallback 图片
- 颜色系统内置 `dark` / `darkA` / `light` / `lightA` 四套色阶

### ThemeSwitch

内置的主题切换组件，支持三种模式：`auto` (跟随系统)、`light`、`dark`。

```tsx
import { ThemeSwitch } from '@lobehub/ui';

<ThemeSwitch themeMode={themeMode} onThemeSwitch={setThemeMode} />

// 下拉选择模式
<ThemeSwitch themeMode={themeMode} onThemeSwitch={setThemeMode} type="select" />

// 自定义标签
<ThemeSwitch
  themeMode={themeMode}
  onThemeSwitch={setThemeMode}
  labels={{ auto: '跟随系统', light: '浅色', dark: '深色' }}
/>
```

---

## 4. 拖拽相关组件

Lobe UI **完全支持拖拽功能**，基于 `@dnd-kit` 系列库构建：

### 4.1 SortableList (可排序列表)

**文件**: `src/SortableList/SortableList.tsx`
**依赖**: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/modifiers`

**Props (`SortableListProps`)**:

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `items` | `T[]` (必须有 `id`) | - | 列表数据 |
| `onChange` | `(items: T[]) => void` | - | 排序改变回调 |
| `renderItem` | `(item: T) => ReactNode` | - | 渲染列表项 |
| `renderOverlay` | `(item: T) => ReactNode` | - | 自定义拖拽遮罩渲染 |
| `gap` | number | `8` | 列表项间距 |

**子组件**:
- `SortableList.Item` -- 可排序项包装
- `SortableList.DragHandle` -- 拖拽手柄

**用法示例**:

```tsx
import { SortableList } from '@lobehub/ui';

const [items, setItems] = useState([
  { id: '1', name: 'Item 1' },
  { id: '2', name: 'Item 2' },
  { id: '3', name: 'Item 3' },
]);

<SortableList
  items={items}
  onChange={setItems}
  gap={4}
  renderItem={(item) => (
    <SortableList.Item id={item.id} variant="borderless">
      <SortableList.DragHandle />
      {item.name}
    </SortableList.Item>
  )}
  renderOverlay={(item) => (
    <div style={{
      background: 'rgba(0, 100, 255, 0.1)',
      border: '2px dashed #0064ff',
      borderRadius: 8,
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      padding: '8px 12px',
    }}>
      {item.name}
    </div>
  )}
/>
```

### 4.2 DraggablePanel (可拖拽面板)

**文件**: `src/DraggablePanel/DraggablePanel.tsx`
**依赖**: `re-resizable`

**Props (`DraggablePanelProps`)**:

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `placement` | `'right' \| 'left' \| 'top' \| 'bottom'` | - | 面板位置 |
| `mode` | `'fixed' \| 'float'` | `'fixed'` | 显示模式 |
| `expand` | `boolean` | - | 受控展开状态 |
| `defaultExpand` | `boolean` | `true` | 默认展开 |
| `pin` | `boolean` | `true` | 固定模式（非固定时 hover 自动展开） |
| `fullscreen` | `boolean` | - | 全屏模式 |
| `size` | `Partial<Size>` | - | 受控尺寸 |
| `minWidth/minHeight/maxWidth/maxHeight` | `number` | - | 尺寸限制 |

---

## 5. 完整组件导出列表 (部分)

从 `src/index.ts` 可以看到，Lobe UI 导出了 100+ 组件，主要包括：

**布局**: `Flexbox`, `Center`, `Grid`, `Layout`, `ScrollArea`, `ScrollShadow`, `Block`
**表单**: `Input`, `InputNumber`, `InputPassword`, `TextArea`, `InputOPT`, `Form`, `FormModal`, `Checkbox`, `Select`, `AutoComplete`, `DatePicker`, `EditableText`
**按钮**: `Button`, `ActionIcon`, `ActionIconGroup`, `CopyButton`, `DownloadButton`
**导航**: `Menu`, `Tabs`, `DropdownMenu`, `ContextMenu`, `SideNav`, `Breadcrumb`
**弹出**: `Modal`, `Drawer`, `Popover`, `Tooltip`, `Toast`
**展示**: `Image`, `Avatar`, `Tag`, `Alert`, `Collapse`, `Accordion`, `CodeDiff`, `CodeEditor`, `Markdown`, `Mermaid`, `Highlighter`
**颜色**: `ColorSwatches`
**拖拽**: `SortableList`, `DraggablePanel`, `DraggableSideNav`
**主题**: `ThemeProvider`, `ThemeSwitch`, `ConfigProvider`
**工具**: `Icon`, `Hotkey`, `HotkeyInput`, `SearchBar`, `Segmented`, `Skeleton`, `Empty`, `EmojiPicker`
**移动端**: `Burger`
