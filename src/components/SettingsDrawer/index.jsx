import { useCallback } from 'react'
import { Drawer, SliderWithInput, Tabs } from '@lobehub/ui'
import { Palette, LayoutGrid } from 'lucide-react'
import { PRESET_GRADIENTS, PRESET_SOLID_COLORS } from '../../utils/constants'
import GradientDial from '../GradientDial'
import './style.css'

export default function SettingsDrawer ({
  open,
  settings,
  onClose,
  updateBackground,
  updateLayout,
}) {
  const { background, layout } = settings

  const bgSourceTabs = [
    { key: 'gradient', label: '渐变色' },
    { key: 'solid', label: '纯色' },
    { key: 'bing', label: '必应壁纸' },
    { key: 'local', label: '本地图片' },
  ]

  const handleBgTypeChange = useCallback((type) => {
    let value = background.value
    if (type === 'gradient' && !value.includes('rgb')) {
      value = PRESET_GRADIENTS[0].value
    } else if (type === 'solid' && !value.startsWith('#')) {
      value = PRESET_SOLID_COLORS[0]
    } else if (type === 'bing') {
      value = ''
    }
    updateBackground({ type, value })
  }, [background.value, updateBackground])

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="设置"
      placement="right"
      size={360}
    >
      <div className="settings-content">
        {/* 背景设置 */}
        <div className="settings-section">
          <div className="settings-section-header">
            <Palette size={16} />
            <span>背景设置</span>
          </div>

          <div className="settings-field">
            <label className="settings-label">背景来源</label>
            <Tabs
              items={bgSourceTabs}
              activeKey={background.type}
              onChange={handleBgTypeChange}
              compact
            />
          </div>

          {background.type === 'gradient' && (
            <>
              <div className="settings-field">
                <label className="settings-label">选择渐变</label>
                <div className="settings-swatches">
                  {PRESET_GRADIENTS.map(g => (
                    <div
                      key={g.key}
                      className={`settings-swatch ${background.value === g.value ? 'active' : ''}`}
                      style={{ background: `linear-gradient(90deg, ${g.value})` }}
                      onClick={() => updateBackground({ value: g.value })}
                      title={g.title}
                    />
                  ))}
                </div>
              </div>

              <div className="settings-field">
                <label className="settings-label">渐变方向</label>
                <GradientDial
                  value={background.direction ?? 90}
                  onChange={dir => updateBackground({ direction: dir })}
                  colors={background.value}
                />
              </div>
            </>
          )}

          {background.type === 'solid' && (
            <div className="settings-field">
              <label className="settings-label">选择颜色</label>
              <div className="settings-swatches">
                {PRESET_SOLID_COLORS.map(c => (
                  <div
                    key={c}
                    className={`settings-swatch-sm ${background.value === c ? 'active' : ''}`}
                    style={{ backgroundColor: c }}
                    onClick={() => updateBackground({ value: c })}
                  />
                ))}
              </div>
              <input
                className="settings-input"
                type="text"
                value={background.value}
                onChange={e => updateBackground({ value: e.target.value })}
                placeholder="#000000"
              />
            </div>
          )}

          {background.type === 'local' && (
            <div className="settings-field">
              <label className="settings-label">选择图片</label>
              <input
                type="file"
                accept="image/*"
                className="settings-file"
                onChange={e => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const reader = new FileReader()
                  reader.onload = (ev) => updateBackground({ value: ev.target.result })
                  reader.readAsDataURL(file)
                }}
              />
              {background.value && (
                <img
                  src={background.value}
                  alt="preview"
                  className="settings-preview"
                />
              )}
            </div>
          )}

          {background.type === 'bing' && (
            <div className="settings-field">
              <p className="settings-desc">每次打开插件时自动获取必应每日壁纸作为背景。</p>
            </div>
          )}

          <div className="settings-field">
            <label className="settings-label">模糊程度</label>
            <p className="settings-desc">背景高斯模糊，0 为不模糊</p>
            <SliderWithInput
              min={0}
              max={20}
              step={1}
              value={background.blur}
              onChange={v => updateBackground({ blur: v })}
            />
          </div>

          <div className="settings-field">
            <label className="settings-label">暗度</label>
            <p className="settings-desc">背景暗色遮罩，让图标更清晰</p>
            <SliderWithInput
              min={0}
              max={100}
              step={1}
              value={background.darkness}
              onChange={v => updateBackground({ darkness: v })}
            />
          </div>
        </div>

        {/* 布局设置 */}
        <div className="settings-section">
          <div className="settings-section-header">
            <LayoutGrid size={16} />
            <span>布局设置</span>
          </div>

          <div className="settings-field">
            <label className="settings-label">图标大小</label>
            <p className="settings-desc">调整桌面图标的尺寸</p>
            <SliderWithInput
              min={40}
              max={120}
              step={4}
              value={layout.iconSize}
              onChange={v => updateLayout({ iconSize: v })}
            />
          </div>

          <div className="settings-field">
            <label className="settings-label">最大列数</label>
            <p className="settings-desc">桌面图标最多显示几列</p>
            <SliderWithInput
              min={3}
              max={12}
              step={1}
              value={layout.maxColumns}
              onChange={v => updateLayout({ maxColumns: v })}
            />
          </div>
        </div>
      </div>
    </Drawer>
  )
}
