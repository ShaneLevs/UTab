/**
 * 存储结构
 *
 * 站点配置 key: 'utab/config'
 *   { items: [
 *       { id, type:'site', name, url, icon?, logoRef?, order },
 *       { id, type:'folder', name, children: [{ ...site }], order },
 *   ] }
 *
 * 设置 key: 'utab/settings'
 *   { background: {...}, layout: {...} }
 *
 * icon 字段:
 *   - 自动获取的 favicon: 直接存 URL
 *   - 手动选择的 iconfont 图标: icon 留空，用 logoRef 引用单独文件
 *
 * 手动 logo 文件 key: 'utab/logo/{siteId}'
 *   存储 base64 data URI（仅 iconfont 手动选择的）
 */

const CONFIG_KEY = 'utab/config'
const SETTINGS_KEY = 'utab/settings'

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

export function saveLogo (siteId, dataUri) {
  const key = `utab/logo/${siteId}`
  const existing = window.utools.db.get(key)
  const doc = { _id: key, data: dataUri }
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
