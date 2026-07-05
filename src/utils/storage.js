import { DEFAULT_SETTINGS } from './constants'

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
 *   - 自动获取的 favicon (URL): 直接存 URL（体积小，内联）
 *   - 自动获取的 favicon (base64 data URI) / 手动 iconfont / SVG: 单独存入
 *     utab/logo/{siteId}，icon 留空，用 logoRef 引用
 *     （base64 体积大，单独存储避免 utab/config 触发 1MB 单文档上限）
 *
 * 离线图标文件 key: 'utab/logo/{siteId}'
 *   存储 data URI（base64 图标）或原始 SVG 字符串（手动 iconfont）
 */

const CONFIG_KEY = 'utab/config'
const SETTINGS_KEY = 'utab/settings/' + (window.utools.getNativeId() || 'default')
const COLLECTED_KEY = 'utab/collected-wallpapers'
const SEARCH_ENGINE_KEY = 'utab/search-engine'

export function generateId (prefix) {
  return `${prefix}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * 判断图标是否为"离线图标"（需单独存储以避免撑爆 config 文档）
 * data: 开头（base64 data URI）或 <svg 开头（SVG 源码）返回 true；普通 URL 返回 false
 */
export function isOfflineIcon (icon) {
  if (!icon) return false
  const s = icon.trim()
  return s.startsWith('<svg') || s.startsWith('data:')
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

/**
 * 一次性迁移：把内联在 utab/config 中的 base64/SVG 图标搬到 utab/logo/{siteId}
 * 幂等——无内联离线图标时为 no-op。处理桌面站点与文件夹子站点。
 * @returns {boolean} 是否发生了迁移
 */
export function migrateInlineIcons () {
  const items = loadConfig()
  let changed = false
  const migrateSite = (site) => {
    if (isOfflineIcon(site.icon)) {
      saveLogo(site.id, site.icon)
      site.logoRef = site.id
      site.icon = undefined
      changed = true
    }
  }
  for (const item of items) {
    if (item.type === 'site') migrateSite(item)
    else if (item.type === 'folder') (item.children || []).forEach(migrateSite)
  }
  if (changed) saveConfig(items)
  return changed
}

/**
 * 启动时校验存量数据并即时修复异常。幂等——数据正常时为 no-op。
 *
 * 覆盖异常类型：
 *  1. config 结构：非数组、非对象 item、未知 type、站点缺 url、文件夹 children 非数组/非法子项
 *  2. 站点字段：缺失/重复 id（重新生成并迁移离线图标）、缺失 name、order 非数字
 *  3. logoRef ↔ 离线图标文档一致性：引用指向已丢失文档→清除引用；无引用的孤儿文档→删除
 *  4. settings：缺失/非对象→重置为默认；background/layout 子对象损坏→补全
 * @returns {{ changed: boolean, repairs: string[] }}
 */
export function validateAndRepairData () {
  const repairs = []
  const hostFromUrl = (url) => {
    try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '未命名' }
  }

  // ============ 1. 校验并修复 config 结构 ============
  const rawItems = loadConfig()
  let structChanged = !Array.isArray(rawItems)
  if (structChanged) repairs.push('config 非数组，已重置为空')
  const items = Array.isArray(rawItems) ? rawItems : []

  const seenIds = new Set()
  const ensureId = (item, prefix) => {
    if (item.id && !seenIds.has(item.id)) { seenIds.add(item.id); return item.id }
    const newId = generateId(prefix)
    seenIds.add(newId)
    repairs.push(`${prefix} id 缺失或重复，已重新生成`)
    // 该站点若有离线图标，复制到新 id 下（不删旧文档，避免误伤同 id 的其他站点）
    if (item.logoRef) {
      const data = loadLogo(item.id)
      if (data) saveLogo(newId, data)
      item.logoRef = newId
    }
    return newId
  }

  const repaired = []
  for (const item of items) {
    if (!item || typeof item !== 'object') { repairs.push('移除非对象 item'); structChanged = true; continue }
    if (item.type === 'site') {
      if (!item.url || typeof item.url !== 'string') { repairs.push('移除无 url 站点'); structChanged = true; continue }
      const id = ensureId(item, 'site')
      const site = { ...item, id }
      if (!site.name) { site.name = hostFromUrl(site.url); structChanged = true; repairs.push('补全缺失名称') }
      if (typeof site.order !== 'number' || !Number.isFinite(site.order)) { site.order = repaired.length; structChanged = true; repairs.push('补全异常 order') }
      repaired.push(site)
    } else if (item.type === 'folder') {
      const id = ensureId(item, 'folder')
      const rawChildren = Array.isArray(item.children) ? item.children : []
      if (!Array.isArray(item.children)) { structChanged = true; repairs.push('folder.children 非数组，已修正') }
      const children = []
      for (const child of rawChildren) {
        if (!child || typeof child !== 'object' || child.type !== 'site' || !child.url || typeof child.url !== 'string') {
          structChanged = true; repairs.push('移除文件夹内非法子项'); continue
        }
        const cid = ensureId(child, 'site')
        const csite = { ...child, id: cid }
        if (!csite.name) { csite.name = hostFromUrl(csite.url); structChanged = true; repairs.push('补全缺失名称') }
        if (typeof csite.order !== 'number' || !Number.isFinite(csite.order)) { csite.order = children.length; structChanged = true; repairs.push('补全异常 order') }
        children.push(csite)
      }
      const folder = { ...item, id, children }
      if (typeof folder.order !== 'number' || !Number.isFinite(folder.order)) { folder.order = repaired.length; structChanged = true; repairs.push('补全异常 order') }
      repaired.push(folder)
    } else {
      structChanged = true; repairs.push(`移除未知 type item: ${item.type || '?'}`); continue
    }
  }
  if (structChanged) saveConfig(repaired)

  // ============ 2. logoRef ↔ 离线图标文档一致性 ============
  const logoDocs = window.utools.db.allDocs('utab/logo/') || []
  const existingLogos = new Set(logoDocs.map(d => d._id.replace('utab/logo/', '')))
  const referencedLogos = new Set()
  for (const item of repaired) {
    if (item.type === 'site' && item.logoRef) referencedLogos.add(item.logoRef)
    else if (item.type === 'folder') for (const c of item.children || []) if (c.logoRef) referencedLogos.add(c.logoRef)
  }

  // 2a. logoRef 指向已丢失的文档 → 清除引用
  let refChanged = false
  const clearStaleRef = (site) => {
    if (site.logoRef && !existingLogos.has(site.logoRef)) {
      site.logoRef = undefined
      refChanged = true
      repairs.push('清除失效 logoRef')
    }
  }
  for (const item of repaired) {
    if (item.type === 'site') clearStaleRef(item)
    else if (item.type === 'folder') for (const c of item.children || []) clearStaleRef(c)
  }
  if (refChanged) saveConfig(repaired)

  // 2b. 无站点引用的孤儿文档 → 删除
  let orphanRemoved = false
  for (const doc of logoDocs) {
    const sid = doc._id.replace('utab/logo/', '')
    if (!referencedLogos.has(sid)) {
      window.utools.db.remove(doc)
      orphanRemoved = true
      repairs.push('删除孤儿 logo 文档')
    }
  }

  // ============ 3. 校验 settings ============
  let settings = loadSettings()
  let settingsChanged = false
  if (!settings || typeof settings !== 'object') {
    settings = { ...DEFAULT_SETTINGS }
    settingsChanged = true
    repairs.push('settings 缺失/损坏，已重置为默认')
  } else {
    if (!settings.background || typeof settings.background !== 'object') {
      settings.background = { ...DEFAULT_SETTINGS.background }
      settingsChanged = true; repairs.push('settings.background 已重置')
    }
    if (!settings.layout || typeof settings.layout !== 'object') {
      settings.layout = { ...DEFAULT_SETTINGS.layout }
      settingsChanged = true; repairs.push('settings.layout 已重置')
    }
  }
  if (settingsChanged) saveSettings(settings)

  const changed = structChanged || refChanged || settingsChanged || orphanRemoved
  return { changed, repairs }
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
      // 旧格式导出文件可能含内联 base64 图标，迁移到单独文档
      migrateInlineIcons()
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
      // 旧格式导出文件可能含内联 base64 图标，迁移到单独文档
      migrateInlineIcons()
      return { success: true, count: importedItems.length }
    }
  } catch (e) {
    return { success: false, count: 0, error: '文件解析失败: ' + e.message }
  }
}
