import { useState, useCallback, useRef } from 'react'
import { SideSheet, Tabs, Toast } from '@douyinfe/semi-ui-19'
import { Palette, LayoutGrid, Download, Upload, FileDown, ListPlus } from 'lucide-react'
import { PRESET_GRADIENTS, PRESET_SOLID_COLORS } from '../../utils/constants'
import { detectBrowsers } from '../../utils/browserBookmarks'
import { exportBookmarks, importBookmarks } from '../../utils/storage'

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
  onRefresh,
  onBatchAddOpen,
  removeCollectedWallpaper,
  collectedList = [],
}) {
  const { background, layout } = settings
  const [importOpen, setImportOpen] = useState(false)
  const [browsers, setBrowsers] = useState([])
  const fileInputRef = useRef(null)

  const handleExport = useCallback(() => {
    const json = exportBookmarks()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `utab-bookmarks-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    Toast.success('导出成功')
  }, [])

  const handleImportFile = useCallback((e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const result = importBookmarks(ev.target.result, true)
      if (result.success) {
        Toast.success(`导入成功，共 ${result.count} 项`)
        onRefresh?.()
      } else {
        Toast.error(result.error)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }, [onRefresh])

  const handleOpenImport = useCallback(async () => {
    const list = await detectBrowsers()
    setBrowsers(list)
    setImportOpen(true)
  }, [])

  const bgSourceTabs = [
    { key: 'gradient', label: '渐变色' },
    { key: 'effect', label: '特效' },
    { key: 'solid', label: '纯色' },
    { key: 'bing', label: '必应壁纸' },
    { key: 'local', label: '本地图片' },
    ...(collectedList.length > 0 ? [{ key: 'collected', label: '收藏' }] : []),
  ]

  const handleBgTypeChange = useCallback((type) => {
    let value = background.value
    if (type === 'gradient' && !value.includes('rgb')) {
      value = PRESET_GRADIENTS[0].value
    } else if (type === 'solid' && !value.startsWith('#')) {
      value = PRESET_SOLID_COLORS[0]
    } else if (type === 'bing') {
      value = ''
    } else if (type === 'collected') {
      // 自动选中第一个收藏壁纸
      value = collectedList.length > 0 ? collectedList[0].url : ''
    }
    updateBackground({ type, value })
  }, [background.value, updateBackground, collectedList])

  return (
    <SideSheet
      visible={open}
      onCancel={onClose}
      title="设置"
      placement="right"
      width={500}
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

          {background.type === 'effect' && (
            <>
              <div className="settings-field">
                <label className="settings-label">选择特效</label>
                <div className="settings-swatches">
                  <div
                    className={`settings-swatch settings-swatch-particle ${(background.effectType || 'blackhole') === 'blackhole' ? 'active' : ''}`}
                    onClick={() => updateBackground({ effectType: 'blackhole' })}
                    title="粒子黑洞"
                  >
                    <span className="particle-label">粒子黑洞</span>
                  </div>
                  <div
                    className={`settings-swatch settings-swatch-particle ${background.effectType === 'galaxy' ? 'active' : ''}`}
                    onClick={() => updateBackground({ effectType: 'galaxy', effectConfig: background.effectConfig || {} })}
                    title="Galaxy"
                    style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)' }}
                  >
                    <span className="particle-label" style={{ color: '#cce' }}>Galaxy</span>
                  </div>
                </div>
              </div>

              {(background.effectType || 'blackhole') === 'blackhole' && (
                <p className="settings-desc" style={{ marginTop: 4 }}>移动鼠标感受引力场效果</p>
              )}

              {background.effectType === 'galaxy' && (
                <>
                  <p className="settings-desc" style={{ marginTop: 4 }}>移动鼠标与星系交互，感受星空推斥效果</p>

                  <div className="settings-field" style={{ marginTop: 12 }}>
                    <label className="settings-label">密度</label>
                    <SliderInput min={0.1} max={3} step={0.1} value={background.effectConfig?.density ?? 1} onChange={v => updateBackground({ effectConfig: { ...background.effectConfig, density: v } })} />
                  </div>

                  <div className="settings-field">
                    <label className="settings-label">辉光强度</label>
                    <SliderInput min={0} max={2} step={0.05} value={background.effectConfig?.glowIntensity ?? 0.3} onChange={v => updateBackground({ effectConfig: { ...background.effectConfig, glowIntensity: v } })} />
                  </div>

                  <div className="settings-field">
                    <label className="settings-label">饱和度</label>
                    <SliderInput min={0} max={2} step={0.05} value={background.effectConfig?.saturation ?? 0} onChange={v => updateBackground({ effectConfig: { ...background.effectConfig, saturation: v } })} />
                  </div>

                  <div className="settings-field">
                    <label className="settings-label">色相偏移</label>
                    <SliderInput min={0} max={360} step={1} value={background.effectConfig?.hueShift ?? 140} onChange={v => updateBackground({ effectConfig: { ...background.effectConfig, hueShift: v } })} />
                  </div>

                  <div className="settings-field">
                    <label className="settings-label">旋转速度</label>
                    <SliderInput min={0} max={0.5} step={0.01} value={background.effectConfig?.rotationSpeed ?? 0.1} onChange={v => updateBackground({ effectConfig: { ...background.effectConfig, rotationSpeed: v } })} />
                  </div>

                  <div className="settings-field">
                    <label className="settings-label">闪烁强度</label>
                    <SliderInput min={0} max={1} step={0.05} value={background.effectConfig?.twinkleIntensity ?? 0.3} onChange={v => updateBackground({ effectConfig: { ...background.effectConfig, twinkleIntensity: v } })} />
                  </div>

                  <div className="settings-field">
                    <label className="settings-label">推斥力度</label>
                    <SliderInput min={0} max={5} step={0.5} value={background.effectConfig?.repulsionStrength ?? 2} onChange={v => updateBackground({ effectConfig: { ...background.effectConfig, repulsionStrength: v } })} />
                  </div>

                  <div className="settings-field" style={{ marginTop: 8 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--semi-color-text-0)', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={background.effectConfig?.mouseRepulsion !== false}
                        onChange={e => updateBackground({ effectConfig: { ...background.effectConfig, mouseRepulsion: e.target.checked } })}
                        style={{ accentColor: 'var(--semi-color-primary)', cursor: 'pointer' }}
                      />
                      鼠标推斥效果
                    </label>
                  </div>

                  <div className="settings-field">
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--semi-color-text-0)', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={background.effectConfig?.mouseInteraction !== false}
                        onChange={e => updateBackground({ effectConfig: { ...background.effectConfig, mouseInteraction: e.target.checked } })}
                        style={{ accentColor: 'var(--semi-color-primary)', cursor: 'pointer' }}
                      />
                      鼠标交互
                    </label>
                  </div>
                </>
              )}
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
              <label className="settings-label">图片地址</label>
              <input
                className="settings-input"
                type="text"
                value={background.value || ''}
                onChange={e => updateBackground({ value: e.target.value })}
                placeholder="输入图片 URL 或本地路径"
              />
              <button
                onClick={() => {
                  const files = window.utools.showOpenDialog({
                    filters: [{ name: '图片', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'] }],
                    properties: ['openFile'],
                  })
                  if (files?.[0]) {
                    updateBackground({ value: files[0] })
                  }
                }}
                style={{
                  width: '100%', padding: '8px 0', borderRadius: 8, marginTop: 8,
                  border: '1px solid var(--semi-color-border)',
                  background: 'var(--semi-color-fill-0)',
                  color: 'var(--semi-color-text-1)', fontSize: 13,
                  cursor: 'pointer', transition: 'all 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'var(--semi-color-fill-1)' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'var(--semi-color-fill-0)' }}
              >
                选择本地图片
              </button>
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

          {background.type === 'collected' && collectedList.length > 0 && (
            <div className="settings-field">
              <label className="settings-label">收藏的壁纸（{collectedList.length}/10）</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {collectedList.map((wp) => (
                  <div key={wp.url} style={{ position: 'relative', borderRadius: 8, overflow: 'hidden' }}>
                    <img
                      src={wp.url}
                      alt=""
                      style={{
                        width: '100%', height: 60, objectFit: 'cover', display: 'block', cursor: 'pointer',
                        border: background.value === wp.url ? '2px solid var(--semi-color-primary)' : '2px solid transparent',
                        borderRadius: 8,
                      }}
                      onClick={() => updateBackground({ type: 'collected', value: wp.url })}
                    />
                    <button
                      onClick={() => removeCollectedWallpaper?.(wp.url)}
                      style={{
                        position: 'absolute', top: 4, right: 4,
                        width: 20, height: 20, borderRadius: '50%',
                        border: 'none', background: 'rgba(0,0,0,0.6)',
                        color: '#fff', fontSize: 12, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      ×
                    </button>
                  </div>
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
            <SliderInput min={40} max={80} step={4} value={layout.iconSize} onChange={v => updateLayout({ iconSize: v })} />
          </div>

          <div className="settings-field">
            <label className="settings-label">最大列数</label>
            <p className="settings-desc">桌面图标最多显示几列</p>
            <SliderInput min={3} max={12} step={1} value={layout.maxColumns} onChange={v => updateLayout({ maxColumns: v })} />
          </div>
        </div>

        {/* 书签管理 */}
        <div className="settings-section">
          <div className="settings-section-header">
            <Download size={16} />
            <span>书签管理</span>
          </div>
          <div className="settings-field">
            <button
              onClick={() => { onBatchAddOpen?.(); onClose() }}
              style={{
                width: '100%', padding: '8px 0', borderRadius: 8,
                border: '1px solid var(--semi-color-border)',
                background: 'var(--semi-color-fill-0)',
                color: 'var(--semi-color-text-1)', fontSize: 13,
                cursor: 'pointer', transition: 'all 0.15s',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--semi-color-fill-1)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'var(--semi-color-fill-0)' }}
            >
              <ListPlus size={14} />
              批量添加
            </button>
            <p className="settings-desc" style={{ marginTop: 4 }}>
              一次输入多个链接，自动解析名称和图标
            </p>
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

          {/* 导出/导入 JSON */}
          <div className="settings-field" style={{ marginTop: 16, display: 'flex', gap: 8 }}>
            <button
              onClick={handleExport}
              style={{
                flex: 1, padding: '6px 0', borderRadius: 8,
                border: '1px solid var(--semi-color-border)',
                background: 'var(--semi-color-fill-0)',
                color: 'var(--semi-color-text-1)', fontSize: 13,
                cursor: 'pointer', transition: 'all 0.15s',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--semi-color-fill-1)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'var(--semi-color-fill-0)' }}
            >
              <FileDown size={14} />
              导出
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              style={{
                flex: 1, padding: '6px 0', borderRadius: 8,
                border: '1px solid var(--semi-color-border)',
                background: 'var(--semi-color-fill-0)',
                color: 'var(--semi-color-text-1)', fontSize: 13,
                cursor: 'pointer', transition: 'all 0.15s',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--semi-color-fill-1)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'var(--semi-color-fill-0)' }}
            >
              <Upload size={14} />
              导入
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
          </div>
          <p className="settings-desc" style={{ marginTop: 4 }}>
            导出为 JSON 文件，可在其他设备导入恢复
          </p>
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
