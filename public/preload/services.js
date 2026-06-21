const https = require('https')
const http = require('http')
const zlib = require('zlib')
const querystring = require('querystring')
const { URL } = require('url')

// 发送 HTTPS 请求，返回 { statusCode, headers, body }
function sendRequest (options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      const chunks = []
      res.on('data', chunk => chunks.push(chunk))
      res.on('end', () => {
        let buffer = Buffer.concat(chunks)
        let data = ''
        const encoding = res.headers['content-encoding']
        try {
          if (encoding === 'gzip') data = zlib.gunzipSync(buffer).toString()
          else if (encoding === 'deflate') data = zlib.inflateSync(buffer).toString()
          else if (encoding === 'br') data = zlib.brotliDecompressSync(buffer).toString()
          else data = buffer.toString()
        } catch {
          data = buffer.toString()
        }
        resolve({ statusCode: res.statusCode, headers: res.headers, body: data, buffer })
      })
    })
    req.on('error', reject)
    req.setTimeout(8000, () => { req.destroy(); reject(new Error('timeout')) })
    if (body) req.write(body)
    req.end()
  })
}

// 通用 HTTP/HTTPS GET，返回 body 字符串
function httpGet (url, timeout = 8000, _depth = 0) {
  if (_depth > 10) return Promise.reject(new Error('too many redirects'))
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http
    const req = client.get(url, { timeout, headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const redirectUrl = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).href
        return httpGet(redirectUrl, timeout, _depth + 1).then(resolve).catch(reject)
      }
      let data = ''
      res.on('data', chunk => { data += chunk.toString() })
      res.on('end', () => resolve(data))
    })
    req.on('error', reject)
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')) })
  })
}

// HTTP/HTTPS GET，返回 Buffer（用于下载图片）
function httpGetBuffer (url, timeout = 10000, _depth = 0) {
  if (_depth > 10) return Promise.reject(new Error('too many redirects'))
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http
    const req = client.get(url, { timeout, headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const redirectUrl = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).href
        return httpGetBuffer(redirectUrl, timeout, _depth + 1).then(resolve).catch(reject)
      }
      const chunks = []
      res.on('data', chunk => chunks.push(chunk))
      res.on('end', () => resolve({ buffer: Buffer.concat(chunks), contentType: res.headers['content-type'] || '' }))
    })
    req.on('error', reject)
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')) })
  })
}

// ICO → PNG 转换：提取内嵌 PNG 或跳过 ICO 头
function convertIco (buf) {
  try {
    // ICO 头: 6 字节 (0,0,1,0, count_lo, count_hi)
    if (buf.length < 6 || buf[0] !== 0 || buf[1] !== 0 || buf[2] !== 1 || buf[3] !== 0) {
      return null
    }
    const count = buf[4] | (buf[5] << 8)
    if (count < 1) return null
    // 找最大的图片条目（按数据大小）
    let bestIdx = 0, bestSize = 0
    for (let i = 0; i < count; i++) {
      const off = 6 + i * 16
      if (off + 16 > buf.length) break
      const size = buf.readUInt32LE(off + 8)
      if (size > bestSize) { bestSize = size; bestIdx = i }
    }
    const entryOff = 6 + bestIdx * 16
    const dataOff = buf.readUInt32LE(entryOff + 12)
    const dataSize = buf.readUInt32LE(entryOff + 8)
    if (dataOff + dataSize > buf.length) return null
    const data = buf.slice(dataOff, dataOff + dataSize)
    // 如果内嵌的是 PNG（PNG 签名: 89 50 4E 47），直接返回
    if (data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4E && data[3] === 0x47) {
      return data
    }
    // BMP 格式的 ICO：跳过 40 字节 BMP 头，把剩余像素数据当 PNG 尝试
    // 实际上浏览器能处理 BMP ICO，但 data URI 不行，所以生成一个简单的 16x16 PNG
    // 最终 fallback：返回 null，让调用方用首字母 SVG
    return null
  } catch {
    return null
  }
}

// 获取随机 Bing 壁纸的真实图片 URL（跟随重定向返回最终地址）
async function fetchRandomBingUrl () {
  return new Promise((resolve, reject) => {
    const proxyUrl = 'https://bingw.jasonzeng.dev/?index=random&t=' + Date.now()
    https.get(proxyUrl, { timeout: 8000 }, (res) => {
      // 301/302 重定向，取 location 头
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        resolve(res.headers.location)
        return
      }
      // 如果直接返回了图片数据，说明没有重定向，用代理 URL
      resolve(proxyUrl)
    }).on('error', reject)
      .on('timeout', function () { this.destroy(); reject(new Error('timeout')) })
  })
}

// 缓存 iconfont cookies
let iconfontCookies = ''
let iconfontCookiesTime = 0
const COOKIE_TTL = 30 * 60 * 1000 // 30 minutes

async function getIconfontCookies () {
  if (iconfontCookies && Date.now() - iconfontCookiesTime < COOKIE_TTL) return iconfontCookies
  iconfontCookies = ''
  try {
    const res = await sendRequest({
      hostname: 'www.iconfont.cn',
      path: '/',
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9',
      },
    })
    const setCookies = res.headers['set-cookie']
    if (setCookies) {
      iconfontCookies = setCookies.map(c => c.split(';')[0]).join('; ')
      iconfontCookiesTime = Date.now()
    }
    return iconfontCookies
  } catch (e) {
    console.error('[UTab] getIconfontCookies error:', e.message)
    return ''
  }
}

window.services = {
  // 通用 HTTP GET
  httpGet,

  // 随机 Bing 壁纸真实 URL
  fetchRandomBingUrl,

  // 获取网站标题
  async fetchTitle (url) {
    try {
      const data = await httpGet(url)
      const match = data.match(/<title[^>]*>([^<]+)<\/title>/i)
      return match ? match[1].trim() : ''
    } catch (e) {
      console.error('[UTab] fetchTitle error:', e.message)
      return ''
    }
  },

  // 获取网站 favicon（返回 data:image/xxx;base64,... 格式）
  async fetchFavicon (siteUrl) {
    try {
      const parsed = new URL(siteUrl)
      const origin = parsed.origin

      // 策略1：从页面 HTML 中提取 <link rel="icon"> 的 href
      let faviconUrl = ''
      try {
        const html = await httpGet(siteUrl, 6000)
        // 匹配 <link rel="icon" href="..."> 或 <link rel="shortcut icon" href="...">
        const match = html.match(/<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["']/i)
          || html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["'](?:shortcut )?icon["']/i)
        if (match && match[1]) {
          faviconUrl = match[1]
          // 处理相对路径
          if (faviconUrl.startsWith('//')) {
            faviconUrl = parsed.protocol + faviconUrl
          } else if (faviconUrl.startsWith('/')) {
            faviconUrl = origin + faviconUrl
          } else if (!faviconUrl.startsWith('http')) {
            faviconUrl = origin + '/' + faviconUrl
          }
        }
      } catch (e) {
        console.log('[UTab] fetchFavicon from HTML failed:', e.message)
      }

      // 策略2：尝试 /favicon.ico
      if (!faviconUrl) {
        faviconUrl = origin + '/favicon.ico'
      }

      // 下载 favicon 并转 base64
      try {
        const { buffer, contentType } = await httpGetBuffer(faviconUrl)
        if (buffer.length > 0 && buffer.length < 500000) { // 小于 500KB
          const mime = contentType.split(';')[0] || 'image/x-icon'
          // ICO 文件处理：提取内嵌 PNG 或跳过 ICO 头直接作为 PNG
          if (mime === 'image/x-icon' || mime === 'image/vnd.microsoft.icon' || faviconUrl.endsWith('.ico')) {
            const result = convertIco(buffer)
            if (result) {
              console.log('[UTab] fetchFavicon success (ico→png):', faviconUrl, `${result.length} bytes`)
              return `data:image/png;base64,${result.toString('base64')}`
            }
            // ICO 转换失败，跳过，走 fallback
          } else {
            console.log('[UTab] fetchFavicon success:', faviconUrl, `${buffer.length} bytes`)
            return `data:${mime};base64,${buffer.toString('base64')}`
          }
        }
      } catch (e) {
        console.log('[UTab] download favicon failed:', faviconUrl, e.message)
      }

      // 策略3：最终兜底 — 生成一个带首字母的 SVG
      const letter = (parsed.hostname.replace(/^www\./, '')[0] || '?').toUpperCase()
      const colors = ['#58a4f6', '#f5576c', '#38ef7d', '#faad14', '#764ba2', '#f093fb', '#4ecca3', '#ff6b6b']
      const color = colors[letter.charCodeAt(0) % colors.length]
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="${color}"/><text x="64" y="64" text-anchor="middle" dominant-baseline="central" fill="white" font-size="64" font-family="-apple-system,sans-serif" font-weight="500">${letter}</text></svg>`
      return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
    } catch (e) {
      console.error('[UTab] fetchFavicon error:', e.message)
      return ''
    }
  },

  // iconfont 图标搜索
  async searchIcons (keyword, page = 1, pageSize = 42) {
    try {
      const cookies = await getIconfontCookies()
      const params = querystring.stringify({
        q: keyword,
        sortType: 'updated_at',
        page: String(page),
        pageSize: String(pageSize),
        sType: '',
        fromCollection: '-1',
        fills: '',
        t: String(Date.now()),
        ctoken: 'null',
      })
      const res = await sendRequest({
        hostname: 'www.iconfont.cn',
        path: '/api/icon/search.json',
        method: 'POST',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36',
          'Accept': 'application/json, text/javascript, */*; q=0.01',
          'Accept-Language': 'zh-CN,zh;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'bx-v': '2.5.36',
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'Content-Length': Buffer.byteLength(params),
          'Origin': 'https://www.iconfont.cn',
          'Referer': `https://www.iconfont.cn/search/index?searchType=icon&q=${encodeURIComponent(keyword)}&page=${page}&fromCollection=-1`,
          'sec-fetch-dest': 'empty',
          'sec-fetch-mode': 'cors',
          'sec-fetch-site': 'same-origin',
          'x-requested-with': 'XMLHttpRequest',
          'Cookie': cookies,
        },
      }, params)
      const result = JSON.parse(res.body)
      if (result.code !== 200) {
        return { icons: [], count: 0 }
      }
      return {
        icons: (result.data?.icons || []).map(icon => ({
          id: icon.id,
          name: icon.name,
          show_svg: icon.show_svg,
        })),
        count: result.data?.count || 0,
      }
    } catch (e) {
      console.error('[UTab] searchIcons error:', e.message)
      return { icons: [], count: 0 }
    }
  },

  // 获取浏览器书签
  async getBrowserBookmarks () {
    const fs = require('fs')
    const path = require('path')
    const os = require('os')
    const home = os.homedir()
    const targets = []

    if (process.platform === 'darwin') {
      targets.push(
        { name: 'Chrome', path: path.join(home, 'Library/Application Support/Google/Chrome/Default/Bookmarks') },
        { name: 'Edge', path: path.join(home, 'Library/Application Support/Microsoft Edge/Default/Bookmarks') },
      )
    } else if (process.platform === 'win32') {
      const local = process.env.LOCALAPPDATA || ''
      targets.push(
        { name: 'Chrome', path: path.join(local, 'Google/Chrome/User Data/Default/Bookmarks') },
        { name: 'Edge', path: path.join(local, 'Microsoft/Edge/User Data/Default/Bookmarks') },
      )
    }

    const results = []
    for (const t of targets) {
      try {
        if (!fs.statSync(t.path).isFile()) continue
        const data = JSON.parse(fs.readFileSync(t.path, 'utf-8'))
        const roots = data.roots || {}
        const bookmarks = []
        for (const key of ['bookmark_bar', 'other', 'synced']) {
          const root = roots[key]
          if (root && Array.isArray(root.children)) {
            bookmarks.push(...root.children.map(function walk (node) {
              if (node.type === 'url') return { type: 'bookmark', name: node.name, url: node.url }
              if (node.type === 'folder' && Array.isArray(node.children)) {
                const children = node.children.map(walk).filter(Boolean)
                return children.length ? { type: 'folder', name: node.name, children } : null
              }
              return null
            }).filter(Boolean))
          }
        }
        if (bookmarks.length) results.push({ name: t.name, bookmarks })
      } catch {}
    }
    return results
  },

  // 添加书签（自动获取名称和图标）
  async addBookmark (url) {
    try {
      let normalizedUrl = url.trim()
      if (!/^https?:\/\//i.test(normalizedUrl)) normalizedUrl = 'https://' + normalizedUrl

      // 并行获取名称和图标
      const [title, favicon] = await Promise.allSettled([
        this.fetchTitle(normalizedUrl),
        this.fetchFavicon(normalizedUrl),
      ])

      const name = (title.status === 'fulfilled' && title.value) || new URL(normalizedUrl).hostname.replace(/^www\./, '')
      const icon = (favicon.status === 'fulfilled' && favicon.value) || ''

      // 存入数据库
      const id = `site/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      const existing = window.utools.db.allDocs('site/') || []
      const doc = {
        _id: id,
        type: 'site',
        order: existing.length,
        url: normalizedUrl,
        name,
        icon,
      }
      const result = window.utools.db.put(doc)
      return result.ok ? doc : null
    } catch (e) {
      console.error('[UTab] addBookmark error:', e.message)
      return null
    }
  }
}
