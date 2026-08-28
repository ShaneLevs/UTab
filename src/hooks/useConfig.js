import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Toast } from '@douyinfe/semi-ui-19'
import {
  generateId, loadConfig, saveConfig,
  loadSettings, saveSettings,
  saveLogo, loadLogo, removeLogo,
  isOfflineIcon, migrateInlineIcons, validateAndRepairData,
  loadCollectedWallpapers, saveCollectedWallpapers,
} from '../utils/storage'
import { DEFAULT_SETTINGS } from '../utils/constants'

/**
 * 将 icon patch 应用到站点对象，返回新对象。
 * base64/SVG 等离线图标单独存入 utab/logo/{id}（避免撑爆 config 文档），
 * 普通 URL 内联存储并清理旧的离线图标文档。
 */
function applyIconPatch (site, patch) {
  const updated = { ...site, ...patch }
  if (patch.icon !== undefined) {
    if (isOfflineIcon(patch.icon)) {
      saveLogo(site.id, patch.icon)
      updated.icon = undefined
      updated.logoRef = site.id
    } else {
      if (site.logoRef) removeLogo(site.id)
      updated.logoRef = undefined
    }
  }
  delete updated._isManualLogo
  return updated
}

export function useConfig () {
  const [items, setItems] = useState([])
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [collectedList, setCollectedList] = useState([])

  const latestRef = useRef({ items, settings })
  latestRef.current = { items, settings }

  // 从 DB 重新加载数据
  const reload = useCallback(() => {
    setItems(loadConfig())
    setSettings(loadSettings() || DEFAULT_SETTINGS)
    setCollectedList(loadCollectedWallpapers())
  }, [])

  // 初始加载
  useEffect(() => {
    // 启动校验存量数据，发现异常立即修复
    try {
      const { repairs } = validateAndRepairData()
      if (repairs.length) console.info('[UTab] 数据校验修复:', repairs)
    } catch (e) { console.error('[UTab] 数据校验失败:', e) }
    // 把存量内联 base64 图标迁移到单独文档（避免 utab/config 超 1MB 上限）
    try { migrateInlineIcons() } catch {}
    // 迁移旧版 particle 布尔标记 → effect 背景类型
    try {
      const oldSettings = loadSettings()
      if (oldSettings?.background?.particle) {
        const newBg = { ...oldSettings.background, type: 'effect' }
        delete newBg.particle
        saveSettings({ ...oldSettings, background: newBg })
        console.info('[UTab] 已迁移 particle → effect')
      }
    } catch {}
    reload()
    setLoading(false)
  }, [reload])

  // 监听云端数据同步到本地的事件
  useEffect(() => {
    window.utools.onDbPull(() => {
      reload()
    })
  }, [reload])

  // ==================== 保存 ====================

  const saveConfigImmediate = useCallback((newItems) => {
    const itemsToSave = newItems || latestRef.current.items
    const ok = saveConfig(itemsToSave)
    if (!ok) {
      // 写入失败：回滚到 DB 中的实际数据，提示用户
      Toast.error('数据保存失败，已回滚到上次状态')
      setItems(loadConfig())
    }
    return ok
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
      const ok = saveSettings(newSettings)
      if (!ok) {
        Toast.error('设置保存失败，请重试')
        setSettings(loadSettings() || DEFAULT_SETTINGS)
      }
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
    const icon = siteData.icon
    const offline = isOfflineIcon(icon)
    const site = {
      id,
      type: 'site',
      url: siteData.url,
      name: siteData.name,
      icon: offline ? undefined : icon,
      logoRef: offline ? id : undefined,
      order: cur.length,
    }
    if (offline) saveLogo(id, icon)
    const newItems = [...cur, site]
    setItems(newItems)
    saveConfigImmediate(newItems)
    return site
  }, [saveConfigImmediate])

  const updateSite = useCallback((id, patch) => {
    const { items: cur } = latestRef.current
    const newItems = cur.map(item => {
      if (item.type === 'folder') {
        const children = (item.children || []).map(child =>
          child.id !== id ? child : applyIconPatch(child, patch)
        )
        return { ...item, children }
      }
      if (item.id !== id) return item
      return applyIconPatch(item, patch)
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
      const icon = data.icon || ''
      const offline = isOfflineIcon(icon)
      const site = {
        id, type: 'site', url: data.url, name: data.name, order: order++,
        icon: offline ? undefined : icon,
        logoRef: offline ? id : undefined,
      }
      if (offline) saveLogo(id, icon)
      newSites.push(site)
    }
    if (newSites.length === 0) return
    const newItems = [...cur, ...newSites]
    setItems(newItems)
    saveConfigImmediate(newItems)
    // 异步获取缺失的图标（fetchFavicon 返回 base64 data URI，由 updateSite 路由到单独文档）
    for (const site of newSites) {
      if (site.logoRef) continue // 已有离线图标
      if (site.icon) continue // 已有 URL 图标
      try {
        const fetchedIcon = await window.services?.fetchFavicon?.(site.url)
        if (fetchedIcon) {
          updateSite(site.id, { icon: fetchedIcon })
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

  // ==================== 收藏壁纸（单独存储，不分设备）====================

  const collectWallpaper = useCallback((url) => {
    const list = loadCollectedWallpapers()
    if (list.length >= 10) return { success: false, error: 'max' }
    if (list.some(w => w.url === url)) return { success: false, error: 'dup' }
    const newList = [...list, { url }]
    saveCollectedWallpapers(newList)
    setCollectedList(newList)
    // 自动切换到收藏背景
    updateBackground({ type: 'collected', value: url })
    return { success: true }
  }, [updateBackground])

  const removeCollectedWallpaper = useCallback((url) => {
    const list = loadCollectedWallpapers()
    const newList = list.filter(w => w.url !== url)
    saveCollectedWallpapers(newList)
    setCollectedList(newList)
    // 如果当前正在用这个收藏壁纸，切换回第一个收藏或必应
    const { settings: cur } = latestRef.current
    if (cur.background.type === 'collected' && cur.background.value === url) {
      if (newList.length > 0) {
        updateBackground({ type: 'collected', value: newList[0].url })
      } else {
        updateBackground({ type: 'bing', value: '' })
      }
    }
  }, [updateBackground])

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
    reload,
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
    collectWallpaper,
    removeCollectedWallpaper,
    collectedList,
  }
}
