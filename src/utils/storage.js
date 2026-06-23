/**
 * 存储结构
 *
 * 站点配置 key: 'utab/config'
 *   { items: [
 *       { id, type:'site', name, url, icon?, logoRef?, order },
 *       { id, type:'folder', name, children: [{ ...site }], order },
 *   ] }
 *
 * 设置 key: 'utab/settings/{deviceId}'（区分设备）
 *   { background: {...}, layout: {...} }
 *
 * icon 字段:
 *   - 自动获取的 favicon: 直接存 URL
 *   - 手动选择的 iconfont 图标: icon 留空，用 logoRef 引用单独文件
 *
 * 手动 logo 文件 key: 'utab/logo/{siteId}'
 *   存储原始 SVG 字符串（仅 iconfont 手动选择的）
 */

const CONFIG_KEY = 'utab/config'
const SETTINGS_KEY = 'utab/settings/' + (window.utools.getNativeId() || 'default')
const COLLECTED_KEY = 'utab/collected-wallpapers'
const SEARCH_ENGINE_KEY = 'utab/search-engine'

export function generateId (prefix) {
  return `${prefix}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

// ==================== 站点配置 ====================

export function loadConfig () {
  const doc = window.utools.db.get(CONFIG_KEY)
  return doc?.items || []
}

export function saveConfig (items) {
  const existing = window.utools.db.get(CONFIG_KEY)
  const doc = { _id: CONFIG_KEY, items }
  if (existing) doc._rev = existing._rev
  const result = window.utools.db.put(doc)
  return result.ok
}

// ==================== 设置 ====================

export function loadSettings () {
  const doc = window.utools.db.get(SETTINGS_KEY)
  return doc?.settings || null
}

export function saveSettings (settings) {
  const existing = window.utools.db.get(SETTINGS_KEY)
  const doc = { _id: SETTINGS_KEY, settings }
  if (existing) doc._rev = existing._rev
  const result = window.utools.db.put(doc)
  return result.ok
}

// ==================== 手动 logo ====================

export function saveLogo (siteId, svgData) {
  const key = `utab/logo/${siteId}`
  const existing = window.utools.db.get(key)
  const doc = { _id: key, data: svgData }
  if (existing) doc._rev = existing._rev
  const result = window.utools.db.put(doc)
  return result.ok
}

export function loadLogo (siteId) {
  const doc = window.utools.db.get(`utab/logo/${siteId}`)
  return doc?.data || null
}

export function removeLogo (siteId) {
  const key = `utab/logo/${siteId}`
  const doc = window.utools.db.get(key)
  if (doc) window.utools.db.remove(doc)
}

// ==================== 收藏壁纸 ====================

export function loadCollectedWallpapers () {
  const doc = window.utools.db.get(COLLECTED_KEY)
  return doc?.list || []
}

export function saveCollectedWallpapers (list) {
  const existing = window.utools.db.get(COLLECTED_KEY)
  const doc = { _id: COLLECTED_KEY, list }
  if (existing) doc._rev = existing._rev
  const result = window.utools.db.put(doc)
  return result.ok
}

// ==================== 搜索引擎偏好 ====================

export function loadSearchEngine () {
  const doc = window.utools.db.get(SEARCH_ENGINE_KEY)
  return doc?.engine || 'bing'
}

export function saveSearchEngine (engine) {
  const existing = window.utools.db.get(SEARCH_ENGINE_KEY)
  const doc = { _id: SEARCH_ENGINE_KEY, engine }
  if (existing) doc._rev = existing._rev
  const result = window.utools.db.put(doc)
  return result.ok
}

// ==================== 导入导出 ====================

/**
 * 导出书签数据（配置 + 手动 logo）
 * 返回 JSON 字符串，可保存为 .json 文件
 */
export function exportBookmarks () {
  const items = loadConfig()
  // 获取所有手动 logo
  const logoDocs = window.utools.db.allDocs('utab/logo/') || []
  const logos = {}
  for (const doc of logoDocs) {
    if (doc.data) logos[doc._id] = doc.data
  }
  return JSON.stringify({ version: 1, items, logos }, null, 2)
}

/**
 * 导入书签数据
 * @param {string} jsonStr - JSON 字符串
 * @param {boolean} merge - true 为合并到现有数据，false 为替换
 * @returns {{ success: boolean, count: number, error?: string }}
 */
export function importBookmarks (jsonStr, merge = true) {
  try {
    const data = JSON.parse(jsonStr)
    if (!data.items || !Array.isArray(data.items)) {
      return { success: false, count: 0, error: '无效的文件格式' }
    }

    const importedItems = data.items
    const importedLogos = data.logos || {}

    if (merge) {
      // 合并：追加到现有数据（跳过重复 URL）
      const existing = loadConfig()
      const existingUrls = new Set(existing.map(s => s.url))
      const newItems = []
      for (const item of importedItems) {
        if (item.type === 'site' && existingUrls.has(item.url)) continue
        // 文件夹内的站点也检查
        if (item.type === 'folder') {
          const validChildren = (item.children || []).filter(c => !existingUrls.has(c.url))
          if (validChildren.length > 0) {
            newItems.push({ ...item, children: validChildren })
            validChildren.forEach(c => existingUrls.add(c.url))
          }
          continue
        }
        newItems.push(item)
        existingUrls.add(item.url)
      }
      const merged = [...existing, ...newItems]
      saveConfig(merged)
      // 导入 logo
      for (const [key, data] of Object.entries(importedLogos)) {
        const siteId = key.replace('utab/logo/', '')
        saveLogo(siteId, data)
      }
      return { success: true, count: newItems.length }
    } else {
      // 替换：直接覆盖
      saveConfig(importedItems)
      // 清除旧 logo 再导入新的
      const oldLogos = window.utools.db.allDocs('utab/logo/') || []
      for (const doc of oldLogos) window.utools.db.remove(doc)
      for (const [key, data] of Object.entries(importedLogos)) {
        const siteId = key.replace('utab/logo/', '')
        saveLogo(siteId, data)
      }
      return { success: true, count: importedItems.length }
    }
  } catch (e) {
    return { success: false, count: 0, error: '文件解析失败: ' + e.message }
  }
}
