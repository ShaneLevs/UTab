import { useState, useEffect, useMemo } from 'react'

const BING_API = 'https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=zh-CN'
const BING_RANDOM_PROXY = 'https://bingw.jasonzeng.dev/?index=random'
const CACHE_KEY = 'utab_bing_wallpaper'

function loadCache () {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function saveCache (url, permanent = false) {
  try {
    // permanent=true 永不过期（手动随机模式）
    localStorage.setItem(CACHE_KEY, JSON.stringify({ url, permanent }))
  } catch {}
}

// 获取每日最新壁纸（Bing API 返回真实 CDN URL，可缓存）
async function fetchDailyUrl () {
  try {
    const res = await window.services?.httpGet?.(BING_API)
    if (res) {
      const data = typeof res === 'string' ? JSON.parse(res) : res
      const img = data.images?.[0]?.url
      if (img) return 'https://www.bing.com' + img
    }
  } catch {}
  return null
}

// 随机壁纸：获取代理重定向后的真实 CDN URL
async function fetchRandomUrl () {
  try {
    const url = await window.services?.fetchRandomBingUrl?.()
    if (url) return url
  } catch {}
  // fallback
  return BING_RANDOM_PROXY + '&_=' + Date.now()
}

export default function Background ({ settings, bingRefreshKey }) {
  const { background } = settings
  const mode = background.bingMode || 'daily'
  const [bingUrl, setBingUrl] = useState(() => {
    if (background.type !== 'bing') return ''
    return loadCache()?.url || ''
  })

  useEffect(() => {
    if (background.type !== 'bing') return
    const isManualRefresh = bingRefreshKey > 0

    if (mode === 'random') {
      // 手动随机：有缓存且不是手动刷新 → 直接用缓存
      const cache = loadCache()
      if (cache?.url && cache.permanent && !isManualRefresh) {
        setBingUrl(cache.url)
        return
      }
      // 获取随机壁纸的真实 CDN URL（可永久缓存）
      fetchRandomUrl().then(url => {
        setBingUrl(url)
        saveCache(url, true)
      })
      return
    }

    // 每日最新：检查缓存是否是今天的
    const cache = loadCache()
    if (cache?.url && !cache.permanent && !isManualRefresh) {
      setBingUrl(cache.url)
      return
    }
    // 获取今日壁纸
    fetchDailyUrl().then(url => {
      if (url) {
        setBingUrl(url)
        saveCache(url, false)
      }
    })
  }, [background.type, mode, bingRefreshKey])

  // 每日模式：每天自动刷新一次（24 小时检查）
  useEffect(() => {
    if (background.type !== 'bing' || mode !== 'daily') return
    const timer = setInterval(() => {
      fetchDailyUrl().then(url => {
        if (url) {
          setBingUrl(url)
          saveCache(url, false)
        }
      })
    }, 86400000)
    return () => clearInterval(timer)
  }, [background.type, mode])

  const bgStyle = useMemo(() => {
    const style = { position: 'fixed', inset: 0, zIndex: 0 }

    switch (background.type) {
      case 'bing':
        if (bingUrl) {
          style.backgroundImage = `url(${bingUrl})`
          style.backgroundSize = 'cover'
          style.backgroundPosition = 'center'
        }
        break
      case 'local':
        style.backgroundImage = `url(${background.value})`
        style.backgroundSize = 'cover'
        style.backgroundPosition = 'center'
        break
      case 'solid':
        style.backgroundColor = background.value
        break
      case 'gradient': {
        const dir = background.direction ?? 90
        style.background = `linear-gradient(${dir}deg, ${background.value})`
        break
      }
      default: {
        const dir = background.direction ?? 90
        style.background = `linear-gradient(${dir}deg, ${background.value})`
      }
    }
    return style
  }, [background.type, background.value, background.direction, bingUrl])

  const blurStyle = useMemo(() => ({
    position: 'absolute', inset: 0,
    backdropFilter: `blur(${background.blur}px)`,
    WebkitBackdropFilter: `blur(${background.blur}px)`,
  }), [background.blur])

  const darknessStyle = useMemo(() => ({
    position: 'absolute', inset: 0,
    backgroundColor: `rgba(0, 0, 0, ${background.darkness / 100})`,
  }), [background.darkness])

  return (
    <div style={bgStyle}>
      {background.blur > 0 && <div style={blurStyle} />}
      {background.darkness > 0 && <div style={darknessStyle} />}
    </div>
  )
}
