import { useState, useEffect, useCallback } from 'react'
import { generateId } from '../utils/favicon'

export function useDesktopItems () {
  const [sites, setSites] = useState([])
  const [folders, setFolders] = useState([])
  const [loading, setLoading] = useState(true)

  // 加载所有桌面项目
  // 站点数据结构: { _id, _rev, type:'site', order, url, name, icon, folderId? }
  // 文件夹数据结构: { _id, _rev, type:'folder', order, name, children:[siteId...] }
  // folderId 标记站点属于哪个文件夹，未设置表示在桌面
  const loadItems = useCallback(() => {
    const siteDocs = window.utools.db.allDocs('site/')
    const folderDocs = window.utools.db.allDocs('folder/')
    setSites((siteDocs || []).sort((a, b) => (a.order || 0) - (b.order || 0)))
    setFolders((folderDocs || []).sort((a, b) => (a.order || 0) - (b.order || 0)))
    setLoading(false)
  }, [])

  useEffect(() => {
    loadItems()
  }, [loadItems])

  // 桌面显示的站点（不含已归入文件夹的）
  const desktopSites = sites.filter(s => !s.folderId)

  // 添加网站
  const addSite = useCallback((siteData) => {
    const id = generateId('site')
    const doc = {
      _id: id,
      type: 'site',
      order: desktopSites.length,
      url: siteData.url,
      name: siteData.name,
      icon: siteData.icon,
    }
    const result = window.utools.db.put(doc)
    if (result.ok) {
      doc._rev = result.rev
      setSites(prev => [...prev, doc])
    }
    return doc
  }, [desktopSites.length])

  // 更新网站
  const updateSite = useCallback((id, patch) => {
    const existing = sites.find(s => s._id === id)
    if (!existing) return
    const updated = { ...existing, ...patch }
    const result = window.utools.db.put(updated)
    if (result.ok) {
      updated._rev = result.rev
      setSites(prev => prev.map(s => s._id === id ? updated : s))
    }
  }, [sites])

  // 删除网站
  const removeSite = useCallback((id) => {
    const doc = sites.find(s => s._id === id)
    if (!doc) return
    window.utools.db.remove(doc)
    setSites(prev => prev.filter(s => s._id !== id))
    // 同时从所有文件夹的 children 中移除
    setFolders(prev => prev.map(f => {
      if (f.children?.includes(id)) {
        const updated = { ...f, children: f.children.filter(c => c !== id) }
        window.utools.db.put(updated)
        return updated
      }
      return f
    }))
  }, [sites])

  // 添加文件夹
  const addFolder = useCallback((name = '新建文件夹', children = []) => {
    const id = generateId('folder')
    const doc = {
      _id: id,
      type: 'folder',
      order: folders.length,
      name,
      children,
    }
    const result = window.utools.db.put(doc)
    if (result.ok) {
      doc._rev = result.rev
      setFolders(prev => [...prev, doc])
    }
    return doc
  }, [folders.length])

  // 更新文件夹
  const updateFolder = useCallback((id, patch) => {
    const existing = folders.find(f => f._id === id)
    if (!existing) return
    const updated = { ...existing, ...patch }
    const result = window.utools.db.put(updated)
    if (result.ok) {
      updated._rev = result.rev
      setFolders(prev => prev.map(f => f._id === id ? updated : f))
    }
  }, [folders])

  // 删除文件夹（文件夹内的网站释放回桌面）
  const removeFolder = useCallback((id) => {
    const doc = folders.find(f => f._id === id)
    if (!doc) return
    // 把文件夹内站点的 folderId 清除，回到桌面
    ;(doc.children || []).forEach(siteId => {
      const site = sites.find(s => s._id === siteId)
      if (site) {
        const updated = { ...site, folderId: undefined }
        delete updated.folderId
        window.utools.db.put(updated)
      }
    })
    window.utools.db.remove(doc)
    setFolders(prev => prev.filter(f => f._id !== id))
    // 刷新站点状态
    setSites(prev => prev.map(s => {
      if (doc.children?.includes(s._id)) {
        const copy = { ...s }
        delete copy.folderId
        return copy
      }
      return s
    }))
  }, [folders, sites])

  // 网站拖入文件夹
  const moveSiteToFolder = useCallback((siteId, folderId) => {
    const folder = folders.find(f => f._id === folderId)
    if (!folder) return
    if (folder.children?.includes(siteId)) return
    const site = sites.find(s => s._id === siteId)
    if (!site) return

    // 1. 更新文件夹 children
    const updatedFolder = {
      ...folder,
      children: [...(folder.children || []), siteId],
    }
    const folderResult = window.utools.db.put(updatedFolder)
    if (!folderResult.ok) return

    // 2. 标记站点的 folderId
    const updatedSite = { ...site, folderId }
    const siteResult = window.utools.db.put(updatedSite)
    if (!siteResult.ok) return

    updatedFolder._rev = folderResult.rev
    updatedSite._rev = siteResult.rev
    setFolders(prev => prev.map(f => f._id === folderId ? updatedFolder : f))
    setSites(prev => prev.map(s => s._id === siteId ? updatedSite : s))
  }, [folders, sites])

  // 网站从文件夹移出
  const removeSiteFromFolder = useCallback((siteId, folderId) => {
    const folder = folders.find(f => f._id === folderId)
    if (!folder) return
    const site = sites.find(s => s._id === siteId)
    if (!site) return

    // 1. 更新文件夹 children
    const updatedFolder = {
      ...folder,
      children: (folder.children || []).filter(c => c !== siteId),
    }
    const folderResult = window.utools.db.put(updatedFolder)
    if (!folderResult.ok) return

    // 2. 清除站点的 folderId
    const updatedSite = { ...site }
    delete updatedSite.folderId
    const siteResult = window.utools.db.put(updatedSite)
    if (!siteResult.ok) return

    updatedFolder._rev = folderResult.rev
    updatedSite._rev = siteResult.rev
    setFolders(prev => prev.map(f => f._id === folderId ? updatedFolder : f))
    setSites(prev => prev.map(s => s._id === siteId ? updatedSite : s))
  }, [folders, sites])

  // 更新排序
  const updateOrder = useCallback((type, orderedIds) => {
    const setter = type === 'site' ? setSites : setFolders
    setter(prev => {
      const updated = orderedIds.map((id, index) => {
        const item = prev.find(p => p._id === id)
        if (!item) return null
        const doc = { ...item, order: index }
        window.utools.db.put(doc)
        return doc
      }).filter(Boolean)
      return updated
    })
  }, [])

  return {
    sites: desktopSites,
    allSites: sites,
    folders,
    loading,
    addSite,
    updateSite,
    removeSite,
    addFolder,
    updateFolder,
    removeFolder,
    moveSiteToFolder,
    removeSiteFromFolder,
    updateOrder,
    reload: loadItems,
  }
}
