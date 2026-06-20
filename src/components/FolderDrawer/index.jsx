import { useMemo, useCallback, useState, useEffect, useRef } from 'react'
import { X, Pencil } from 'lucide-react'

function fallbackIcon (name) {
  const letter = (name || '?')[0].toUpperCase()
  const colors = ['#58a4f6', '#f5576c', '#38ef7d', '#faad14', '#764ba2', '#f093fb', '#4ecca3', '#ff6b6b']
  const color = colors[letter.charCodeAt(0) % colors.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="${color}"/><text x="64" y="64" text-anchor="middle" dominant-baseline="central" fill="white" font-size="64" font-family="-apple-system,sans-serif" font-weight="500">${letter}</text></svg>`
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`
}

function isDarkMode () {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true
}

function useTheme () {
  const [dark, setDark] = useState(isDarkMode)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e) => setDark(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])
  return dark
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
  const nameInputRef = useRef(null)
  const dark = useTheme()

  // 颜色 token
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

  if (!open || !folder) return null

  const itemSize = Math.min(iconSize, 52)

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1050,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      {/* 遮罩 */}
      <div
        style={{ position: 'absolute', inset: 0, background: c.overlay, backdropFilter: 'blur(6px)' }}
        onClick={onClose}
      />
      {/* 弹窗 */}
      <div style={{
        position: 'relative',
        zIndex: 1,
        width: 400,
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
            <div style={{
              display: 'grid',
              gridTemplateColumns: `repeat(auto-fill, minmax(${itemSize + 16}px, 1fr))`,
              gap: 8,
              justifyItems: 'center',
            }}>
              {folderSites.map(site => {
                const faviconUrl = getSiteIcon(site) || fallbackIcon(site.name)
                return (
                  <div
                    key={site.id}
                    onClick={() => handleOpenSite(site)}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      onRemoveFromFolder?.(site.id)
                    }}
                    style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                      padding: '6px 2px', cursor: 'pointer', borderRadius: 10,
                      transition: 'background 0.15s', width: itemSize + 16,
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = c.bgHover }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                  >
                    <img
                      src={faviconUrl} alt={site.name}
                      style={{
                        width: itemSize, height: itemSize, objectFit: 'contain',
                        borderRadius: itemSize * 0.2, filter: c.iconFilter,
                      }}
                      onError={e => { e.target.src = fallbackIcon(site.name) }}
                    />
                    <span style={{
                      fontSize: 11, color: c.textSecondary, textAlign: 'center',
                      maxWidth: itemSize + 12, overflow: 'hidden',
                      textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.2,
                    }}>
                      {site.name}
                    </span>
                  </div>
                )
              })}
            </div>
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
          左键打开 · 右键移出 · 点击名称重命名
        </div>
      </div>
      <style>{`
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.95) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  )
}
