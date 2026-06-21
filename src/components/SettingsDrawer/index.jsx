import { useState, useCallback } from 'react'
import { SideSheet, Tabs } from '@douyinfe/semi-ui-19'
import { Palette, LayoutGrid, Download } from 'lucide-react'
import { PRESET_GRADIENTS, PRESET_SOLID_COLORS } from '../../utils/constants'
import { detectBrowsers } from '../../utils/browserBookmarks'

function SliderInput ({ min, max, step, value, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <input
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{ flex: 1, accentColor: 'var(--semi-color-primary)', height: 4 }}
      />
      <input
        type="number"
        min={min} max={max} step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{
          width: 56, textAlign: 'center',
          padding: '4px 6px', borderRadius: 6,
          border: '1px solid var(--semi-color-border)',
          background: 'var(--semi-color-fill-1)',
          color: 'var(--semi-color-text-0)',
          fontSize: 13, outline: 'none',
        }}
      />
    </div>
  )
}
import GradientDial from '../GradientDial'
import ImportBookmarksModal from '../ImportBookmarksModal'
import './style.css'

export default function SettingsDrawer ({
  open,
  settings,
  onClose,
  updateBackground,
  updateLayout,
  onImportBookmarks,
}) {
  const { background, layout } = settings
  const [importOpen, setImportOpen] = useState(false)
  const [browsers, setBrowsers] = useState([])

  const handleOpenImport = useCallback(async () => {
    const list = await detectBrowsers()
    setBrowsers(list)
    setImportOpen(true)
  }, [])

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
    <SideSheet
      visible={open}
      onCancel={onClose}
      title="设置"
      placement="right"
      width={360}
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
              activeKey={background.type}
              onChange={handleBgTypeChange}
              size="small"
            >
              {bgSourceTabs.map(t => (
                <Tabs.TabPane tab={t.label} itemKey={t.key} key={t.key} />
              ))}
            </Tabs>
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
              <label className="settings-label">壁纸模式</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 2 }}>
                {[
                  { key: 'daily', label: '每日最新', desc: '自动展示当天的必应壁纸' },
                  { key: 'random', label: '手动随机', desc: '点击刷新按钮切换随机壁纸' },
                ].map(opt => (
                  <label
                    key={opt.key}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      padding: '5px 8px', borderRadius: 6, cursor: 'pointer',
                      background: (background.bingMode || 'daily') === opt.key
                        ? 'var(--semi-color-primary-light-default)' : 'transparent',
                      transition: 'background 0.15s',
                    }}
                  >
                    <input
                      type="radio"
                      name="bing-mode"
                      checked={(background.bingMode || 'daily') === opt.key}
                      onChange={() => updateBackground({ bingMode: opt.key })}
                      style={{ accentColor: 'var(--semi-color-primary)', cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: 13, color: 'var(--semi-color-text-0)' }}>{opt.label}</span>
                    <span style={{ fontSize: 11, color: 'var(--semi-color-text-2)' }}>{opt.desc}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="settings-field">
            <label className="settings-label">模糊程度</label>
            <p className="settings-desc">背景高斯模糊，0 为不模糊</p>
            <SliderInput min={0} max={20} step={1} value={background.blur} onChange={v => updateBackground({ blur: v })} />
          </div>

          <div className="settings-field">
            <label className="settings-label">暗度</label>
            <p className="settings-desc">背景暗色遮罩，让图标更清晰</p>
            <SliderInput min={0} max={100} step={1} value={background.darkness} onChange={v => updateBackground({ darkness: v })} />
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
            <SliderInput min={40} max={120} step={4} value={layout.iconSize} onChange={v => updateLayout({ iconSize: v })} />
          </div>

          <div className="settings-field">
            <label className="settings-label">最大列数</label>
            <p className="settings-desc">桌面图标最多显示几列</p>
            <SliderInput min={3} max={12} step={1} value={layout.maxColumns} onChange={v => updateLayout({ maxColumns: v })} />
          </div>
        </div>

        {/* 导入书签 */}
        <div className="settings-section">
          <div className="settings-section-header">
            <Download size={16} />
            <span>导入书签</span>
          </div>
          <div className="settings-field">
            <button
              onClick={handleOpenImport}
              style={{
                width: '100%', padding: '8px 0', borderRadius: 8,
                border: '1px solid var(--semi-color-border)',
                background: 'var(--semi-color-fill-0)',
                color: 'var(--semi-color-text-1)', fontSize: 13,
                cursor: 'pointer', transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--semi-color-fill-1)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'var(--semi-color-fill-0)' }}
            >
              从浏览器导入
            </button>
            <p className="settings-desc" style={{ marginTop: 8 }}>
              检测 Chrome / Edge 的书签，手动选择导入
            </p>
          </div>
        </div>
      </div>

      <ImportBookmarksModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        browsers={browsers}
        onImport={onImportBookmarks}
      />
    </SideSheet>
  )
}
