import { useState, useEffect, memo } from 'react'

function getGreeting (hour) {
  if (hour < 6) return '夜深了'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  if (hour < 22) return '晚上好'
  return '夜深了'
}

function formatTime (date) {
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
}

function formatDate (date) {
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  const m = date.getMonth() + 1
  const d = date.getDate()
  const w = weekdays[date.getDay()]
  return `${m}月${d}日 周${w}`
}

function ClockHeader () {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const hour = now.getHours()

  return (
    <div
      style={{
        textAlign: 'center',
        padding: '36px 0 24px',
        userSelect: 'none',
      }}
    >
      <div
        style={{
          fontSize: 52,
          fontWeight: 300,
          color: '#fff',
          letterSpacing: '0.02em',
          lineHeight: 1,
          textShadow: '0 2px 16px rgba(0,0,0,0.4)',
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {formatTime(now)}
      </div>
      <div
        style={{
          marginTop: 8,
          fontSize: 14,
          fontWeight: 400,
          color: 'rgba(255,255,255,0.55)',
          letterSpacing: '0.06em',
          textShadow: '0 1px 4px rgba(0,0,0,0.3)',
        }}
      >
        {getGreeting(hour)}，{formatDate(now)}
      </div>
    </div>
  )
}

export default memo(ClockHeader)
