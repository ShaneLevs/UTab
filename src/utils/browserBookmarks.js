function flattenBookmarks (items, path = '') {
  const result = []
  for (const item of items) {
    if (item.type === 'bookmark') {
      result.push({ name: item.name, url: item.url, path })
    } else if (item.type === 'folder' && item.children) {
      const folderPath = path ? `${path} / ${item.name}` : item.name
      result.push(...flattenBookmarks(item.children, folderPath))
    }
  }
  return result
}

export async function detectBrowsers () {
  if (!window.services?.getBrowserBookmarks) return []
  try {
    return await window.services.getBrowserBookmarks()
  } catch {
    return []
  }
}

export { flattenBookmarks }
