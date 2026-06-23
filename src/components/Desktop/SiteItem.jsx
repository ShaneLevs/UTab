import { memo, useCallback, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { fallbackIcon } from '../../utils/icon'
import { useContextMenu } from '../../hooks/useContextMenu'
import MenuItem from '../common/MenuItem'

function SiteItem ({ site, icon, iconSize, onEdit, onDelete, dragHandleProps }) {
  const [hovered, setHovered] = useState(false)
  const { menuPos, menuRef, openMenu, closeMenu } = useContextMenu()

  const faviconUrl = icon || fallbackIcon(site.name)

  const handleClick = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    closeMenu()
    window.utools.shellOpenExternal(site.url)
  }, [site.url])

  const fontSize = Math.max(10, iconSize / 6)

  return (
    <>
      <div
        {...(dragHandleProps || {})}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 4,
          cursor: 'grab',
          userSelect: 'none',
          width: iconSize + 8,
          padding: '6px 2px 4px',
          borderRadius: 12,
          transition: 'filter 0.2s ease',
          position: 'relative',
        }}
        onClick={handleClick}
        onContextMenu={openMenu}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <img
          src={faviconUrl}
          alt={site.name}
          style={{
            width: iconSize,
            height: iconSize,
            objectFit: 'contain',
            borderRadius: iconSize * 0.2,
            filter: hovered ? 'drop-shadow(0 4px 12px rgba(0,0,0,0.4))' : 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))',
            transition: 'filter 0.2s ease',
          }}
          onError={(e) => { e.target.src = fallbackIcon(site.name) }}
        />
        <span
          style={{
            color: 'rgba(255,255,255,0.9)',
            fontSize,
            fontWeight: 400,
            lineHeight: 1.2,
            textAlign: 'center',
            maxWidth: iconSize + 8,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            textShadow: '0 1px 4px rgba(0,0,0,0.8), 0 0 8px rgba(0,0,0,0.4)',
            letterSpacing: '0.01em',
          }}
        >
          {site.name}
        </span>
      </div>

      {menuPos && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            left: menuPos.x,
            top: menuPos.y,
            zIndex: 9999,
            background: 'rgba(30,30,30,0.92)',
            backdropFilter: 'blur(24px) saturate(1.5)',
            WebkitBackdropFilter: 'blur(24px) saturate(1.5)',
            borderRadius: 12,
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
            padding: '4px',
            minWidth: 150,
            animation: 'contextMenuIn 0.15s ease-out',
          }}
        >
          <MenuItem icon={Pencil} label="编辑" onClick={() => { closeMenu(); onEdit?.(site) }} />
          <MenuItem icon={Trash2} label="删除" danger onClick={() => { closeMenu(); onDelete?.(site.id) }} />
        </div>
      )}
    </>
  )
}

export default memo(SiteItem)
