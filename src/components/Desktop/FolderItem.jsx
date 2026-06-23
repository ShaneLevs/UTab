import { memo, useMemo, useCallback, useState } from 'react'
import { FolderInput, Pencil } from 'lucide-react'
import { fallbackIcon } from '../../utils/icon'
import { useContextMenu } from '../../hooks/useContextMenu'
import MenuItem from '../common/MenuItem'

function FolderItem ({ folder, allSites, getSiteIcon, iconSize, onOpen, onEdit, onDissolve, onRename, dragHandleProps }) {
  const [hovered, setHovered] = useState(false)
  const { menuPos, menuRef, openMenu, closeMenu } = useContextMenu()

  const thumbnails = useMemo(() => {
    return (folder.children || [])
      .slice(0, 4)
      .map(site => ({
        src: getSiteIcon(site),
        name: site.name,
      }))
  }, [folder.children, getSiteIcon])

  const handleClick = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    closeMenu()
    onOpen?.(folder)
  }, [folder, onOpen])

  const fontSize = Math.max(10, iconSize / 6)
  const thumbSize = iconSize * 0.38
  const gridPadding = iconSize * 0.12
  const gridGap = iconSize * 0.06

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
      <div
        style={{
          width: iconSize,
          height: iconSize,
          borderRadius: iconSize * 0.2,
          background: 'rgba(255,255,255,0.1)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gridTemplateRows: '1fr 1fr',
          alignItems: 'center',
          justifyItems: 'center',
          padding: gridPadding,
          gap: gridGap,
          overflow: 'hidden',
          filter: hovered
            ? 'drop-shadow(0 4px 12px rgba(0,0,0,0.4))'
            : 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))',
          transition: 'filter 0.2s ease',
        }}
      >
        {thumbnails.length > 0 ? (
          <>
            {thumbnails.map((item, i) => (
              <img
                key={i}
                src={item.src || fallbackIcon(item.name)}
                alt=""
                style={{
                  width: thumbSize,
                  height: thumbSize,
                  objectFit: 'contain',
                  borderRadius: thumbSize * 0.18,
                }}
                onError={(e) => { e.target.src = fallbackIcon(item.name) }}
              />
            ))}
            {Array.from({ length: 4 - thumbnails.length }).map((_, i) => (
              <div key={`empty-${i}`} style={{ width: thumbSize, height: thumbSize }} />
            ))}
          </>
        ) : (
          <div style={{
            gridColumn: '1 / -1',
            gridRow: '1 / -1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(255,255,255,0.25)',
            fontSize: 12,
          }}>
            空
          </div>
        )}
      </div>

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
        }}
      >
        {folder.name}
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
          minWidth: 160,
          animation: 'contextMenuIn 0.15s ease-out',
        }}
      >
        <MenuItem
          icon={FolderInput}
          label="解散文件夹"
          onClick={() => { closeMenu(); onDissolve?.(folder.id) }}
        />
        <MenuItem
          icon={Pencil}
          label="重命名"
          onClick={() => { closeMenu(); onRename?.(folder) }}
        />
      </div>
    )}
    </>
  )
}

export default memo(FolderItem)
