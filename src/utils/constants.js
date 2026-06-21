// 默认设置
export const DEFAULT_SETTINGS = {
  _id: 'settings',
  background: {
    type: 'gradient',
    value: 'rgb(15, 32, 39), rgb(32, 58, 67), rgb(44, 83, 100)',
    direction: 90,
    blur: 0,
    darkness: 20,
    bingMode: 'daily',
  },
  layout: {
    iconSize: 64,
    maxColumns: 6,
  },
}

// 预设渐变色（只存颜色，方向由用户控制）
export const PRESET_GRADIENTS = [
  { key: 'steel', value: 'rgb(189, 195, 199), rgb(44, 62, 80)', title: '钢铁' },
  { key: 'sakura', value: 'rgb(238, 156, 167), rgb(255, 221, 225)', title: '樱花' },
  { key: 'deep-sea', value: 'rgb(15, 32, 39), rgb(32, 58, 67), rgb(44, 83, 100)', title: '深海' },
  { key: 'sky-blue', value: 'rgb(41, 128, 185), rgb(109, 213, 250), rgb(255, 255, 255)', title: '天蓝' },
  { key: 'indigo', value: 'rgb(55, 59, 68), rgb(66, 134, 244)', title: '靛蓝' },
  { key: 'emerald', value: 'rgb(31, 64, 55), rgb(153, 242, 200)', title: '翡翠' },
  { key: 'sunset', value: 'rgb(241, 39, 17), rgb(245, 175, 25)', title: '日落' },
  { key: 'ocean', value: 'rgb(0, 90, 167), rgb(255, 253, 228)', title: '海洋' },
  { key: 'coral', value: 'rgb(239, 59, 54), rgb(255, 255, 255)', title: '珊瑚' },
  { key: 'neon', value: 'rgb(0, 0, 70), rgb(28, 181, 224)', title: '霓虹' },
  { key: 'mauve', value: 'rgb(232, 203, 192), rgb(99, 111, 164)', title: '淡紫' },
  { key: 'midnight', value: 'rgb(0, 4, 40), rgb(0, 78, 146)', title: '午夜' },
  { key: 'slate', value: 'rgb(20, 30, 48), rgb(36, 59, 85)', title: '石板' },
]

// 预设纯色
export const PRESET_SOLID_COLORS = [
  '#ffee6f', '#99bcac', '#ecb0c1', '#e18a3b',
  '#779649', '#a9be7b', '#ba5b49', '#fac03d',
  '#45465e', '#4c8045', '#f29a76',
]
