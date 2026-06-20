import { memo, useState } from 'react'
import { Plus } from 'lucide-react'

function AddButton ({ iconSize, onClick }) {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
        cursor: 'pointer',
        userSelect: 'none',
        width: iconSize + 8,
        padding: '6px 2px 4px',
        borderRadius: 12,
        transition: 'all 0.15s ease',
      }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        style={{
          width: iconSize,
          height: iconSize,
          borderRadius: iconSize * 0.2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: `1.5px dashed ${hovered ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.15)'}`,
          background: hovered ? 'rgba(255,255,255,0.06)' : 'transparent',
          transition: 'all 0.2s ease',
          filter: hovered ? 'drop-shadow(0 2px 8px rgba(0,0,0,0.2))' : 'none',
        }}
      >
        <Plus
          size={iconSize * 0.4}
          color={hovered ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.3)'}
          strokeWidth={1.5}
          style={{ transition: 'color 0.15s ease' }}
        />
      </div>
      <span
        style={{
          color: hovered ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.3)',
          fontSize: Math.max(10, iconSize / 6),
          fontWeight: 400,
          textShadow: '0 1px 3px rgba(0,0,0,0.7)',
          transition: 'color 0.2s',
        }}
      >
        添加
      </span>
    </div>
  )
}

export default memo(AddButton)
