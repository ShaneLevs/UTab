import { useState, useEffect, memo } from 'react'
import { Tooltip } from '@douyinfe/semi-ui-19'

const HITOKOTO_API = 'https://v1.hitokoto.cn/'

function Hitokoto () {
  const [text, setText] = useState('')
  const [from, setFrom] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchHitokoto = async () => {
    setLoading(true)
    try {
      const res = await fetch(HITOKOTO_API, { signal: AbortSignal.timeout(5000) })
      const data = await res.json()
      setText(data.hitokoto || '')
      setFrom(data.from || '')
    } catch {
      setText('落霞与孤鹜齐飞，秋水共长天一色。')
      setFrom('滕王阁序')
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchHitokoto()
  }, [])

  if (loading) return null

  const tooltipContent = (
    <div style={{ maxWidth: 360, lineHeight: 1.6 }}>
      <div>{text}</div>
      {from && <div style={{ marginTop: 4, opacity: 0.6, fontSize: 12 }}>—— {from}</div>}
    </div>
  )

  return (
    <Tooltip content={tooltipContent}>
      <div
        onClick={fetchHitokoto}
        style={{
          flex: 1,
          minWidth: 0,
          textAlign: 'right',
          cursor: 'pointer',
          userSelect: 'none',
        }}
      >
        <div style={{
          fontSize: 14,
          fontWeight: 400,
          color: 'rgba(255,255,255,0.7)',
          textShadow: '0 1px 4px rgba(0,0,0,0.3)',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          letterSpacing: '0.02em',
          lineHeight: 1.6,
        }}>
          {text}
        </div>
      </div>
    </Tooltip>
  )
}

export default memo(Hitokoto)
