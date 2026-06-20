import { memo, useMemo, useCallback, useState, useRef, useEffect } from 'react'
import { FolderInput, Trash2, Pencil } from 'lucide-react'

function fallbackIcon (name) {
  const letter = (name || '?')[0].toUpperCase()
  const colors = ['#58a4f6', '#f5576c', '#38ef7d', '#faad14', '#764ba2', '#f093fb', '#4ecca3', '#ff6b6b']
  const color = colors[letter.charCodeAt(0) % colors.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="${color}"/><text x="64" y="64" text-anchor="middle" dominant-baseline="central" fill="white" font-size="64" font-family="-apple-system,sans-serif" font-weight="500">${letter}</text></svg>`
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`
}

function MenuItem ({ icon: Icon, label, danger, onClick }) {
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

function FolderItem ({ folder, allSites, getSiteIcon, iconSize, onOpen, onEdit, onDelete, onRename, dragHandleProps }) {
  const [hovered, setHovered] = useState(false)
  const [menuPos, setMenuPos] = useState(null)
  const menuRef = useRef(null)

  // 取前 4 个子项的图标
  const thumbnails = useMemo(() => {
    return (folder.children || [])
      .slice(0, 4)
      .map(site => getSiteIcon(site) || fallbackIcon(site.name))
  }, [folder.children, getSiteIcon])

  const handleClick = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setMenuPos(null)
    onOpen?.(folder)
  }, [folder, onOpen])

  const handleContextMenu = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setMenuPos({ x: e.clientX, y: e.clientY })
  }, [])

  useEffect(() => {
    if (!menuPos) return
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuPos(null)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuPos])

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
      onContextMenu={handleContextMenu}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >

      {/* 文件夹图标 — 方框 + 内部 2x2 网格 */}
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
            {thumbnails.map((src, i) => (
              <img
                key={i}
                src={src}
                alt=""
                style={{
                  width: thumbSize,
                  height: thumbSize,
                  objectFit: 'contain',
                  borderRadius: thumbSize * 0.18,
                }}
                onError={e => { e.target.src = fallbackIcon('?') }}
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

      {/* 名称 */}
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
          textShadow: '0 1px 3px rgba(0,0,0,0.7)',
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
          onClick={() => { setMenuPos(null); onDelete?.(folder.id) }}
        />
        <MenuItem
          icon={Pencil}
          label="重命名"
          onClick={() => { setMenuPos(null); onRename?.(folder) }}
        />
        <MenuItem
          icon={Trash2}
          label="删除文件夹"
          danger
          onClick={() => { setMenuPos(null); onDelete?.(folder.id) }}
        />
      </div>
    )}
    </>
  )
}

export default memo(FolderItem)
