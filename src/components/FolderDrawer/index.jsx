import { useMemo, useCallback, useState, useEffect, useRef } from 'react'
import { X, Pencil, Trash2, FolderOutput } from 'lucide-react'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, useSortable, rectSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { fallbackIcon } from '../../utils/icon'
import { useTheme } from '../../hooks/useTheme'
import MenuItem from '../common/MenuItem'

function SortableSiteItem ({ site, faviconUrl, itemSize, c, onClick, onContextMenu }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: site.id })

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onClick}
      onContextMenu={onContextMenu}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 10 : 'auto',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
        padding: '6px 2px', cursor: 'grab', borderRadius: 10,
        width: itemSize + 16,
      }}
    >
      <img
        src={faviconUrl} alt={site.name}
        style={{
          width: itemSize, height: itemSize, objectFit: 'contain',
          borderRadius: itemSize * 0.2, filter: c.iconFilter,
        }}
        onError={(e) => { e.target.src = fallbackIcon(site.name) }}
      />
      <span style={{
        fontSize: 11, color: '#fff', textAlign: 'center',
        maxWidth: itemSize + 12, overflow: 'hidden',
        textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.2,
        textShadow: '0 1px 4px rgba(0,0,0,0.8), 0 0 8px rgba(0,0,0,0.4)',
      }}>
        {site.name}
      </span>
    </div>
  )
}

export default function FolderModal ({
  open,
  folder,
  allSites,
  getSiteIcon,
  iconSize,
  onClose,
  onUpdateFolder,
  onRemoveFromFolder,
  onEditSite,
  onDeleteSite,
}) {
  const [editingName, setEditingName] = useState(false)
  const [nameValue, setNameValue] = useState('')
  const [contextMenu, setContextMenu] = useState(null) // { x, y, site } | null
  const nameInputRef = useRef(null)
  const contextMenuRef = useRef(null)
  const dark = useTheme()

  // 点击外部关闭右键菜单
  useEffect(() => {
    if (!contextMenu) return
    const handler = (e) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target)) {
        setContextMenu(null)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [contextMenu])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  )

  const c = {
    bg: dark ? 'rgba(28,28,28,0.95)' : 'rgba(255,255,255,0.95)',
    bgHover: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
    border: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
    borderLight: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
    text: dark ? '#fff' : 'rgba(0,0,0,0.88)',
    textSecondary: dark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)',
    textTertiary: dark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)',
    textMuted: dark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.18)',
    btnBg: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
    btnBgHover: dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
    inputBg: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
    inputBorder: 'rgba(88,164,246,0.4)',
    shadow: dark ? '0 24px 80px rgba(0,0,0,0.5)' : '0 24px 80px rgba(0,0,0,0.15)',
    overlay: dark ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.2)',
    iconFilter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))',
  }

  const folderSites = useMemo(() => {
    return folder?.children || []
  }, [folder?.children])

  useEffect(() => {
    if (open && folder) setNameValue(folder.name || '')
    setEditingName(false)
  }, [open, folder])

  useEffect(() => {
    if (editingName && nameInputRef.current) nameInputRef.current.focus()
  }, [editingName])

  const handleSaveName = useCallback(() => {
    if (nameValue.trim() && folder) {
      onUpdateFolder?.(folder.id, { name: nameValue.trim() })
    }
    setEditingName(false)
  }, [nameValue, folder, onUpdateFolder])

  const handleOpenSite = useCallback((site) => {
    window.utools.shellOpenExternal(site.url)
  }, [])

  const handleDragEnd = useCallback((event) => {
    const { active, over } = event
    if (!over || active.id === over.id || !folder) return
    const oldIndex = folderSites.findIndex(s => s.id === active.id)
    const newIndex = folderSites.findIndex(s => s.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    const reordered = arrayMove(folderSites, oldIndex, newIndex)
    onUpdateFolder?.(folder.id, { children: reordered })
  }, [folder, folderSites, onUpdateFolder])

  if (!open || !folder) return null

  const itemSize = Math.min(iconSize, 60)
  const sortableIds = folderSites.map(s => s.id)
  const gridCols = 6

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1050,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div
        style={{ position: 'absolute', inset: 0, background: c.overlay, backdropFilter: 'blur(6px)' }}
        onClick={onClose}
      />
      <div style={{
        position: 'relative',
        zIndex: 1,
        width: (itemSize + 16) * gridCols + 40 + 16,
        maxHeight: '70vh',
        background: c.bg,
        backdropFilter: 'blur(24px)',
        borderRadius: 20,
        border: `1px solid ${c.border}`,
        boxShadow: c.shadow,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        animation: 'modalIn 0.2s ease-out',
      }}>
        {/* 头部 */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 20px 12px',
          borderBottom: `1px solid ${c.borderLight}`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
            {editingName ? (
              <input
                ref={nameInputRef}
                value={nameValue}
                onChange={e => setNameValue(e.target.value)}
                onBlur={handleSaveName}
                onKeyDown={e => { if (e.key === 'Enter') handleSaveName() }}
                style={{
                  flex: 1,
                  background: c.inputBg,
                  border: `1px solid ${c.inputBorder}`,
                  borderRadius: 6,
                  padding: '4px 8px',
                  color: c.text,
                  fontSize: 15,
                  fontWeight: 600,
                  outline: 'none',
                }}
              />
            ) : (
              <span
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: c.text,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
                onClick={() => setEditingName(true)}
                title="点击重命名"
              >
                {folder.name}
              </span>
            )}
            {!editingName && (
              <Pencil
                size={13}
                color={c.textTertiary}
                style={{ cursor: 'pointer', flexShrink: 0 }}
                onClick={() => setEditingName(true)}
              />
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              width: 28, height: 28, borderRadius: 8, border: 'none',
              background: c.btnBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', flexShrink: 0, marginLeft: 8, transition: 'background 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = c.btnBgHover }}
            onMouseLeave={e => { e.currentTarget.style.background = c.btnBg }}
          >
            <X size={14} color={c.textSecondary} />
          </button>
        </div>

        {/* 内容 */}
        <div style={{ flex: 1, overflow: 'auto', padding: '16px 20px 20px' }}>
          {folderSites.length > 0 ? (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={sortableIds} strategy={rectSortingStrategy}>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${gridCols}, ${itemSize + 16}px)`,
                  gap: 8,
                  justifyContent: 'center',
                }}>
                  {folderSites.map(site => {
                    const iconSrc = getSiteIcon(site)
                    const faviconUrl = iconSrc || fallbackIcon(site.name)
                    return (
                      <SortableSiteItem
                        key={site.id}
                        site={site}
                        faviconUrl={faviconUrl}
                        itemSize={itemSize}
                        c={c}
                        onClick={() => handleOpenSite(site)}
                        onContextMenu={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          let x = e.clientX
                          let y = e.clientY
                          if (x + 160 > window.innerWidth) x = window.innerWidth - 168
                          if (y + 100 > window.innerHeight) y = window.innerHeight - 108
                          setContextMenu({ x, y, site })
                        }}
                      />
                    )
                  })}
                </div>
              </SortableContext>
            </DndContext>
          ) : (
            <div style={{
              textAlign: 'center', padding: '32px 0',
              color: c.textTertiary, fontSize: 13,
            }}>
              空文件夹 — 拖拽图标到此处添加
            </div>
          )}
        </div>

        {/* 底部提示 */}
        <div style={{
          padding: '8px 20px 12px',
          borderTop: `1px solid ${c.borderLight}`,
          fontSize: 11, color: c.textMuted, textAlign: 'center',
        }}>
          左键打开 · 右键菜单 · 拖拽排序
        </div>
      </div>

      {/* 右键菜单 */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          style={{
            position: 'fixed',
            left: contextMenu.x,
            top: contextMenu.y,
            zIndex: 1100,
            background: 'rgba(30,30,30,0.95)',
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
          <MenuItem icon={Pencil} label="编辑" onClick={() => {
            setContextMenu(null)
            onEditSite?.(contextMenu.site)
          }} />
          <MenuItem icon={FolderOutput} label="移出文件夹" onClick={() => {
            onRemoveFromFolder?.(contextMenu.site.id)
            setContextMenu(null)
          }} />
          <MenuItem icon={Trash2} label="删除" danger onClick={() => {
            onDeleteSite?.(contextMenu.site.id)
            setContextMenu(null)
          }} />
        </div>
      )}
    </div>
  )
}
