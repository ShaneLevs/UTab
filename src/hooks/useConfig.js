import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import {
  generateId, loadConfig, saveConfig,
  loadSettings, saveSettings,
  saveLogo, loadLogo, removeLogo,
} from '../utils/storage'
import { DEFAULT_SETTINGS } from '../utils/constants'

function ensureDataUri (icon) {
  if (!icon) return icon
  // 原始 SVG 代码 → data URI
  if (icon.trim().startsWith('<svg')) {
    return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(icon)))}`
  }
  return icon
}

export function useConfig () {
  const [items, setItems] = useState([])
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  const latestRef = useRef({ items, settings })
  latestRef.current = { items, settings }

  // 加载
  useEffect(() => {
    setItems(loadConfig())
    setSettings(loadSettings() || DEFAULT_SETTINGS)
    setLoading(false)
  }, [])

  // ==================== 保存 ====================

  // Note: return value of saveConfig is ignored here for optimistic updates;
  // if persistence fails the UI state will be out of sync with storage.
  const saveConfigImmediate = useCallback((newItems) => {
    saveConfig(newItems || latestRef.current.items)
  }, [])

  const settingsTimerRef = useRef(null)
  useEffect(() => {
    return () => {
      if (settingsTimerRef.current) clearTimeout(settingsTimerRef.current)
    }
  }, [])
  const saveSettingsDebounced = useCallback((newSettings) => {
    if (settingsTimerRef.current) clearTimeout(settingsTimerRef.current)
    settingsTimerRef.current = setTimeout(() => {
      saveSettings(newSettings)
    }, 300)
  }, [])

  // ==================== 派生数据 ====================

  // 桌面显示的项目（type=site 且不在任何 folder 内 + type=folder）
  const desktopItems = useMemo(() => {
    return items
      .filter(item => item.type === 'folder' || item.type === 'site')
      .sort((a, b) => (a.order || 0) - (b.order || 0))
  }, [items])

  // 所有站点（桌面 + 文件夹内），用于 FolderDrawer 等查找
  const allSites = useMemo(() => {
    const sites = []
    for (const item of items) {
      if (item.type === 'site') {
        sites.push(item)
      } else if (item.type === 'folder') {
        sites.push(...(item.children || []))
      }
    }
    return sites
  }, [items])

  // ==================== 站点 CRUD ====================

  const addSite = useCallback((siteData) => {
    const { items: cur } = latestRef.current
    const id = generateId('site')
    const isManualLogo = siteData._isManualLogo
    const site = {
      id,
      type: 'site',
      url: siteData.url,
      name: siteData.name,
      icon: isManualLogo ? undefined : siteData.icon,
      logoRef: isManualLogo ? id : undefined,
      order: cur.length,
    }

    if (isManualLogo && siteData.icon) {
      saveLogo(id, ensureDataUri(siteData.icon))
    }

    const newItems = [...cur, site]
    setItems(newItems)
    saveConfigImmediate(newItems)
    return site
  }, [saveConfigImmediate])

  const updateSite = useCallback((id, patch) => {
    const { items: cur } = latestRef.current
    const newItems = cur.map(item => {
      if (item.type === 'folder') {
        // 搜索文件夹内
        const children = (item.children || []).map(child => {
          if (child.id !== id) return child
          const updated = { ...child, ...patch }
          if (patch._isManualLogo) {
            saveLogo(id, patch.icon)
            updated.icon = undefined
            updated.logoRef = id
            delete updated._isManualLogo
          } else if (patch.icon !== undefined && !patch._isManualLogo) {
            // Switching to auto icon - clear stale logoRef
            updated.logoRef = undefined
          }
          return updated
        })
        return { ...item, children }
      }
      if (item.id !== id) return item
      const updated = { ...item, ...patch }
      if (patch._isManualLogo) {
        saveLogo(id, ensureDataUri(patch.icon))
        updated.icon = undefined
        updated.logoRef = id
        delete updated._isManualLogo
      } else if (patch.icon !== undefined && !patch._isManualLogo) {
        // Switching to auto icon - clear stale logoRef
        updated.logoRef = undefined
      }
      return updated
    })
    setItems(newItems)
    saveConfigImmediate(newItems)
  }, [saveConfigImmediate])

  const addSites = useCallback(async (importItems) => {
    const { items: cur } = latestRef.current
    const existingUrls = new Set(cur.map(s => s.url))
    const newSites = []
    let order = cur.length
    for (const data of importItems) {
      if (existingUrls.has(data.url)) continue
      existingUrls.add(data.url)
      const id = generateId('site')
      newSites.push({ id, type: 'site', url: data.url, name: data.name, order: order++ })
    }
    if (newSites.length === 0) return
    const newItems = [...cur, ...newSites]
    setItems(newItems)
    saveConfigImmediate(newItems)
    // 异步获取图标
    for (const site of newSites) {
      try {
        const icon = await window.services?.fetchFavicon?.(site.url)
        if (icon) {
          updateSite(site.id, { icon: ensureDataUri(icon) })
        }
      } catch {}
    }
  }, [saveConfigImmediate, updateSite])

  const deleteSite = useCallback((id) => {
    removeLogo(id)
    const { items: cur } = latestRef.current
    const newItems = cur
      .filter(item => item.id !== id)  // 桌面站点直接移除
      .map(item => {
        if (item.type !== 'folder') return item
        return {
          ...item,
          children: (item.children || []).filter(c => c.id !== id),
        }
      })
    setItems(newItems)
    saveConfigImmediate(newItems)
  }, [saveConfigImmediate])

  // ==================== 文件夹 CRUD ====================

  const addFolder = useCallback((name = '新建文件夹', children = []) => {
    const { items: cur } = latestRef.current
    const id = generateId('folder')
    const folder = { id, type: 'folder', name, children, order: cur.length }
    const newItems = [...cur, folder]
    setItems(newItems)
    saveConfigImmediate(newItems)
    return folder
  }, [saveConfigImmediate])

  const updateFolder = useCallback((id, patch) => {
    const { items: cur } = latestRef.current
    const newItems = cur.map(item =>
      item.id === id && item.type === 'folder' ? { ...item, ...patch } : item
    )
    setItems(newItems)
    saveConfigImmediate(newItems)
  }, [saveConfigImmediate])

  const deleteFolder = useCallback((id) => {
    const { items: cur } = latestRef.current
    const folder = cur.find(i => i.id === id && i.type === 'folder')
    if (!folder) return
    // 释放子站点到桌面
    const releasedSites = (folder.children || []).map((child, i) => ({
      ...child,
      order: cur.length + i,
    }))
    const newItems = [
      ...cur.filter(i => i.id !== id),
      ...releasedSites,
    ]
    setItems(newItems)
    saveConfigImmediate(newItems)
  }, [saveConfigImmediate])

  // ==================== 文件夹操作 ====================

  const moveSiteToFolder = useCallback((siteId, folderId) => {
    const { items: cur } = latestRef.current
    const site = cur.find(i => i.id === siteId && i.type === 'site')
    if (!site) return
    const newItems = cur
      .filter(i => i.id !== siteId)  // 从桌面移除
      .map(item => {
        if (item.id !== folderId || item.type !== 'folder') return item
        if (item.children?.some(c => c.id === siteId)) return item
        return { ...item, children: [...(item.children || []), site] }
      })
    setItems(newItems)
    saveConfigImmediate(newItems)
  }, [saveConfigImmediate])

  const removeSiteFromFolder = useCallback((siteId, folderId) => {
    const { items: cur } = latestRef.current
    let site = null
    const newItems = cur.map(item => {
      if (item.id !== folderId || item.type !== 'folder') return item
      const child = item.children?.find(c => c.id === siteId)
      if (child) site = child
      return {
        ...item,
        children: (item.children || []).filter(c => c.id !== siteId),
      }
    })
    if (site) {
      newItems.push({ ...site, order: newItems.length })
    }
    setItems(newItems)
    saveConfigImmediate(newItems)
  }, [saveConfigImmediate])

  const createFolderFromSites = useCallback((siteId1, siteId2) => {
    const { items: cur } = latestRef.current
    const site1 = cur.find(i => i.id === siteId1 && i.type === 'site')
    const site2 = cur.find(i => i.id === siteId2 && i.type === 'site')
    if (!site1 || !site2) return null

    const id = generateId('folder')
    const folder = {
      id,
      type: 'folder',
      name: '新建文件夹',
      children: [site1, site2],
      order: site1.order,
    }
    const newItems = [
      ...cur.filter(i => i.id !== siteId1 && i.id !== siteId2),
      folder,
    ]
    setItems(newItems)
    saveConfigImmediate(newItems)
    return folder
  }, [saveConfigImmediate])

  // ==================== 设置 ====================

  const updateSettings = useCallback((patch) => {
    const { settings: cur } = latestRef.current
    const newSettings = { ...cur, ...patch }
    setSettings(newSettings)
    saveSettingsDebounced(newSettings)
  }, [saveSettingsDebounced])

  const updateBackground = useCallback((bgPatch) => {
    const { settings: cur } = latestRef.current
    const newSettings = { ...cur, background: { ...cur.background, ...bgPatch } }
    setSettings(newSettings)
    saveSettingsDebounced(newSettings)
  }, [saveSettingsDebounced])

  const updateLayout = useCallback((layoutPatch) => {
    const { settings: cur } = latestRef.current
    const newSettings = { ...cur, layout: { ...cur.layout, ...layoutPatch } }
    setSettings(newSettings)
    saveSettingsDebounced(newSettings)
  }, [saveSettingsDebounced])

  // ==================== 排序 ====================

  const updateOrder = useCallback((newItems) => {
    setItems(newItems)
    saveConfigImmediate(newItems)
  }, [saveConfigImmediate])

  return {
    items,
    sites: desktopItems.filter(i => i.type === 'site'),
    allSites,
    folders: desktopItems.filter(i => i.type === 'folder'),
    desktopItems,
    settings,
    loading,
    addSite,
    addSites,
    updateSite,
    deleteSite,
    addFolder,
    updateFolder,
    deleteFolder,
    moveSiteToFolder,
    removeSiteFromFolder,
    createFolderFromSites,
    updateSettings,
    updateBackground,
    updateLayout,
    updateOrder,
  }
}
