import { useState, useEffect, useCallback } from 'react'
import { DEFAULT_SETTINGS } from '../utils/constants'

// 迁移旧格式渐变值（完整 CSS → 颜色 + 方向）
function migrateBackground (bg) {
  if (!bg || bg.type !== 'gradient') return bg
  // 如果已经有 direction 字段，说明是新格式
  if (bg.direction !== undefined) return bg
  // 旧格式: value = "linear-gradient(135deg, rgb(...), rgb(...))"
  const match = bg.value?.match(/linear-gradient\((\d+)deg,\s*(.+)\)/)
  if (match) {
    return {
      ...bg,
      direction: parseInt(match[1], 10),
      value: match[2],
    }
  }
  return { ...bg, direction: 90 }
}

export function useSettings () {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const doc = window.utools.db.get('settings')
    if (doc) {
      const merged = { ...DEFAULT_SETTINGS, ...doc }
      // 迁移旧格式
      if (merged.background) {
        merged.background = migrateBackground(merged.background)
      }
      // 确保 layout 有默认值
      merged.layout = { ...DEFAULT_SETTINGS.layout, ...merged.layout }
      setSettings(merged)
    }
    setLoading(false)
  }, [])

  const updateSettings = useCallback((newSettings) => {
    const merged = { ...settings, ...newSettings }
    setSettings(merged)
    const result = window.utools.db.put(merged)
    if (result.ok) {
      merged._rev = result.rev
      setSettings({ ...merged })
    }
  }, [settings])

  const updateBackground = useCallback((bgPatch) => {
    updateSettings({
      background: { ...settings.background, ...bgPatch },
    })
  }, [settings, updateSettings])

  const updateLayout = useCallback((layoutPatch) => {
    updateSettings({
      layout: { ...settings.layout, ...layoutPatch },
    })
  }, [settings, updateSettings])

  return { settings, loading, updateSettings, updateBackground, updateLayout }
}
