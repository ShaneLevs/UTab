import { useState, useRef, useCallback, useEffect, memo } from 'react'

// CSS 角度 → 圆盘角度的映射
// CSS: 0deg=→下, 90deg=→右, 180deg=→上, 270deg=→左
// 圆盘: 0°=→上, 90°=→右, 180°=→下, 270°=→左
function cssToDial (cssDeg) {
  return ((cssDeg % 360) + 360) % 360
}

function dialToCss (dialDeg) {
  return ((dialDeg % 360) + 360) % 360
}

function GradientDial ({ value = 90, onChange, onDragStart, onDragEnd, colors = 'rgb(100,150,255), rgb(50,80,180)' }) {
  const dialRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  // 拖动时用本地 state 实时预览，松开时才调 onChange 持久化
  const [localDeg, setLocalDeg] = useState(null)

  const size = 100
  const center = size / 2
  const radius = size / 2 - 8

  // 优先用拖动中的本地值，否则用 props
  const displayDeg = dragging && localDeg !== null ? localDeg : value

  // 圆盘角度对应的箭头位置
  const dialDeg = cssToDial(displayDeg)
  const rad = (dialDeg - 90) * Math.PI / 180
  const arrowX = center + radius * Math.cos(rad)
  const arrowY = center + radius * Math.sin(rad)

  // 渐变预览用 CSS 角度
  const previewGradient = `linear-gradient(${displayDeg}deg, ${colors})`

  const getAngleFromEvent = useCallback((e) => {
    if (!dialRef.current) return value
    const rect = dialRef.current.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const dx = e.clientX - cx
    const dy = e.clientY - cy
    let deg = Math.atan2(dy, dx) * 180 / Math.PI
    deg = deg + 90
    if (deg < 0) deg += 360
    return dialToCss(Math.round(deg))
  }, [value])

  const handleMouseDown = useCallback((e) => {
    e.preventDefault()
    setDragging(true)
    const deg = getAngleFromEvent(e)
    setLocalDeg(deg)
    onDragStart?.()
  }, [getAngleFromEvent, onDragStart])

  useEffect(() => {
    if (!dragging) return

    const handleMouseMove = (e) => {
      const deg = getAngleFromEvent(e)
      setLocalDeg(deg)  // 只更新本地 state，不触发持久化
    }

    const handleMouseUp = () => {
      setDragging(false)
      // 松开时才持久化
      if (localDeg !== null) {
        onChange?.(localDeg)
      }
      onDragEnd?.()
      setLocalDeg(null)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [dragging, localDeg, getAngleFromEvent, onChange, onDragEnd])

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      {/* 圆盘 */}
      <div
        ref={dialRef}
        onMouseDown={handleMouseDown}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: previewGradient,
          position: 'relative',
          cursor: 'grab',
          flexShrink: 0,
          boxShadow: dragging
            ? '0 0 0 3px rgba(88,164,246,0.5), 0 4px 12px rgba(0,0,0,0.2)'
            : '0 2px 8px rgba(0,0,0,0.15)',
          transition: 'box-shadow 0.2s',
        }}
      >
        {/* 中心点 */}
        <div style={{
          position: 'absolute',
          left: center - 3,
          top: center - 3,
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
        }} />
        {/* 方向箭头 */}
        <div style={{
          position: 'absolute',
          left: arrowX - 7,
          top: arrowY - 7,
          width: 14,
          height: 14,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
          border: '2px solid rgba(0,0,0,0.1)',
          transition: dragging ? 'none' : 'all 0.15s ease',
        }} />
      </div>
      {/* 角度显示 */}
      <div style={{ fontSize: 13, color: 'var(--lobe-chat-text-secondary, rgba(0,0,0,0.5))' }}>
        {displayDeg}°
      </div>
    </div>
  )
}

export default memo(GradientDial)
