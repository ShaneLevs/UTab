import { useState, useEffect, useMemo, useRef } from 'react'

const BING_API = 'https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=zh-CN'
const BING_RANDOM_PROXY = 'https://bingw.jasonzeng.dev/?index=random'

// 获取每日最新壁纸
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

// 随机壁纸
async function fetchRandomUrl () {
  try {
    const url = await window.services?.fetchRandomBingUrl?.()
    if (url) return url
  } catch {}
  return BING_RANDOM_PROXY + '&_=' + Date.now()
}

export default function Background ({ settings, bingRefreshKey, updateBackground }) {
  const { background } = settings
  const mode = background.bingMode || 'daily'
  const [bingUrl, setBingUrl] = useState(background.bingUrl || '')
  const [localDataUri, setLocalDataUri] = useState('')
  const saveTimerRef = useRef(null)

  // 保存 bingUrl 到 DB（防抖）
  const saveBingUrl = (url) => {
    setBingUrl(url)
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      updateBackground?.({ bingUrl: url })
    }, 500)
  }

  // 本地图片：从文件路径读取为 data URI
  useEffect(() => {
    if (background.type !== 'local' || !background.value) {
      setLocalDataUri('')
      return
    }
    if (background.value.startsWith('data:')) {
      setLocalDataUri(background.value)
      return
    }
    // HTTP URL 直接使用
    if (background.value.startsWith('http')) {
      setLocalDataUri(background.value)
      return
    }
    // 本地路径通过 preload 读取
    const uri = window.services?.readFileAsDataUri?.(background.value)
    if (uri) setLocalDataUri(uri)
    else setLocalDataUri('')
  }, [background.type, background.value])

  // 必应壁纸逻辑
  useEffect(() => {
    if (background.type !== 'bing') return
    const isManualRefresh = bingRefreshKey > 0

    if (mode === 'random') {
      // 手动随机：有缓存且不是手动刷新 → 直接用
      if (bingUrl && !isManualRefresh) return
      fetchRandomUrl().then(url => {
        if (url) saveBingUrl(url)
      })
      return
    }

    // 每日最新：有缓存且不是手动刷新 → 直接用
    if (bingUrl && !isManualRefresh) return
    fetchDailyUrl().then(url => {
      if (url) saveBingUrl(url)
    })
  }, [background.type, mode, bingRefreshKey])

  // 每日模式：每天自动刷新一次
  useEffect(() => {
    if (background.type !== 'bing' || mode !== 'daily') return
    const timer = setInterval(() => {
      fetchDailyUrl().then(url => {
        if (url) saveBingUrl(url)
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
        if (localDataUri) {
          style.backgroundImage = `url(${localDataUri})`
          style.backgroundSize = 'cover'
          style.backgroundPosition = 'center'
        }
        break
      case 'collected':
        if (background.value) {
          style.backgroundImage = `url(${background.value})`
          style.backgroundSize = 'cover'
          style.backgroundPosition = 'center'
        }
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
  }, [background.type, background.value, background.direction, bingUrl, localDataUri])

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
