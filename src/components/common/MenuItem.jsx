import { useState } from 'react'

export default function MenuItem ({ icon: Icon, label, danger, onClick }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '7px 12px',
        cursor: 'pointer',
        color: danger ? '#ff6b6b' : '#fff',
        fontSize: 13,
        fontWeight: 400,
        borderRadius: 8,
        transition: 'background 0.12s',
        background: hovered
          ? danger ? 'rgba(255,107,107,0.12)' : 'rgba(255,255,255,0.08)'
          : 'transparent',
      }}
    >
      <Icon size={14} strokeWidth={2} />
      <span>{label}</span>
    </div>
  )
}
