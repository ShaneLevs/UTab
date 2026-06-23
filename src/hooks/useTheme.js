import { useState, useEffect } from 'react'

function isDarkMode () {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true
}

/**
 * 深色模式检测，跟随系统主题变化
 */
export function useTheme () {
  const [dark, setDark] = useState(isDarkMode)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e) => setDark(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])
  return dark
}
