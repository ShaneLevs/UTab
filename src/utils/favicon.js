/**
 * 从 URL 中提取域名作为备用名称
 */
export function getDomainFromUrl (url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/**
 * 生成唯一 ID
 */
export function generateId (prefix = 'site') {
  return `${prefix}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * 自动抓取网站标题和 favicon URL
 * 返回 { title, icon } 其中 icon 是绝对 URL 或空字符串
 */
export async function getSiteInfo (url) {
  const result = { title: '', icon: '' }

  try {
    const resp = await fetch(url, {
      mode: 'cors',
      credentials: 'omit',
      signal: AbortSignal.timeout(5000),
    })
    const contentType = resp.headers.get('content-type') || ''
    if (!contentType.includes('text/html')) return result
    const html = await resp.text()

    // 提取标题
    const ogTitleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
    const titleTagMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
    result.title = (ogTitleMatch?.[1] || titleTagMatch?.[1] || '').trim()

    // 提取 favicon URL
    const iconLinkMatch = html.match(/<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["']/i)
      || html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["'](?:shortcut )?icon["']/i)

    let iconUrl = iconLinkMatch?.[1] || ''
    if (iconUrl) {
      result.icon = resolveUrl(url, iconUrl)
    }

    // 没有 favicon 尝试默认 /favicon.ico
    if (!result.icon) {
      try {
        const u = new URL(url)
        result.icon = u.origin + '/favicon.ico'
      } catch {}
    }

    // 还没有就用 og:image
    if (!result.icon) {
      const ogImageMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
      if (ogImageMatch?.[1]) {
        result.icon = resolveUrl(url, ogImageMatch[1])
      }
    }
  } catch (err) {
    console.warn('getSiteInfo failed:', err.message)
  }

  return result
}

/**
 * 将相对 URL 解析为绝对 URL
 */
function resolveUrl (baseUrl, relativeUrl) {
  try {
    if (relativeUrl.startsWith('http')) return relativeUrl
    if (relativeUrl.startsWith('//')) return 'https:' + relativeUrl
    const u = new URL(baseUrl)
    if (relativeUrl.startsWith('/')) return u.origin + relativeUrl
    return u.origin + '/' + relativeUrl
  } catch {
    return relativeUrl
  }
}
