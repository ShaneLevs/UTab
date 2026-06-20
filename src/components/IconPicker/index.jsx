import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { ActionIcon } from '@lobehub/ui'
import { Search, Loader2, X } from 'lucide-react'

function getSvgDataUrl (svgStr) {
  if (!svgStr) return ''
  if (svgStr.startsWith('data:') || svgStr.startsWith('http')) return svgStr
  const sanitized = svgStr
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/javascript:/gi, '')
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(sanitized)))}`
}

export default function IconPicker ({ value, onChange, children }) {
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [results, setResults] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  const pageSize = 42
  const pageCount = useMemo(() => Math.ceil(total / pageSize) || 1, [total])

  const handleSearch = useCallback(async (searchKeyword, searchPage = 1) => {
    if (!searchKeyword.trim()) return
    setLoading(true)
    setError('')
    try {
      if (!window.services?.searchIcons) {
        setError('preload 未加载，请在 uTools 中运行插件')
        setLoading(false)
        return
      }
      const data = await window.services.searchIcons(searchKeyword.trim(), searchPage, pageSize)
      const icons = (data.icons || []).map(icon => ({
        ...icon,
        show_svg: icon.show_svg?.replace(/width:\s*[^;]+;height:\s*[^;]+;/g, '') || '',
      }))
      setResults(icons)
      setTotal(data.count || 0)
      setPage(searchPage)
      if (!icons.length) setError('未找到相关图标')
    } catch (e) {
      console.error('[UTab] handleSearch error:', e)
      setResults([])
      setTotal(0)
      setError('搜索出错：' + e.message)
    }
    setLoading(false)
  }, [pageSize])

  useEffect(() => {
    if (open) {
      document.body.classList.add('icon-picker-open')
      if (inputRef.current) setTimeout(() => inputRef.current?.focus(), 100)
    } else {
      document.body.classList.remove('icon-picker-open')
      setKeyword('')
      setResults([])
      setPage(1)
      setTotal(0)
      setError('')
    }
    return () => document.body.classList.remove('icon-picker-open')
  }, [open])

  const handlePrev = useCallback(() => {
    if (page > 1) handleSearch(keyword, page - 1)
  }, [page, keyword, handleSearch])

  const handleNext = useCallback(() => {
    if (page < pageCount) handleSearch(keyword, page + 1)
  }, [page, pageCount, keyword, handleSearch])

  const handleSelect = useCallback((icon) => {
    onChange?.(icon.show_svg)
    setOpen(false)
  }, [onChange])

  return (
    <>
      <div onClick={() => setOpen(true)} style={{ cursor: 'pointer' }}>
        {children || (
          <div style={{
            width: 56,
            height: 56,
            borderRadius: 12,
            border: '2px dashed rgba(128,128,128,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(128,128,128,0.05)',
          }}>
            {value ? (
              <img src={getSvgDataUrl(value)} alt="icon" style={{ width: 32, height: 32 }} />
            ) : (
              <Search size={20} color="rgba(128,128,128,0.5)" />
            )}
          </div>
        )}
      </div>

      {open && (
        <div
          className="icon-picker-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={e => e.stopPropagation()}
          onMouseDown={e => e.stopPropagation()}
          onMouseOver={e => e.stopPropagation()}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0,0,0,0.4)',
              backdropFilter: 'blur(4px)',
            }}
            onClick={(e) => { e.stopPropagation(); setOpen(false) }}
          />
          <div className="icon-picker-dialog" style={{
            position: 'relative',
            zIndex: 1101,
            width: 500,
            maxHeight: '80vh',
            background: 'var(--lobe-chat-background-elevated, #fff)',
            borderRadius: 16,
            border: '1px solid var(--lobe-chat-border, rgba(0,0,0,0.1))',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}>
            <div style={{
              padding: '16px 16px 8px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              borderBottom: '1px solid var(--lobe-chat-border, rgba(0,0,0,0.08))',
            }}>
              <Search size={18} color="var(--lobe-chat-text-secondary, rgba(0,0,0,0.4))" style={{ flexShrink: 0 }} />
              <input
                ref={inputRef}
                type="text"
                placeholder="搜索图标..."
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSearch(keyword) }}
                style={{
                  flex: 1,
                  background: 'none',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--lobe-chat-text, #000)',
                  fontSize: 15,
                }}
              />
              {loading && <Loader2 size={18} color="var(--lobe-chat-text-secondary, rgba(0,0,0,0.4))" style={{ animation: 'spin 1s linear infinite' }} />}
              <ActionIcon icon={X} size="small" onClick={() => setOpen(false)} />
            </div>

            <div style={{
              flex: 1,
              overflow: 'auto',
              padding: 16,
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 8,
            }}>
              {results.map((icon) => (
                <div
                  key={icon.id}
                  onClick={() => handleSelect(icon)}
                  title={icon.name}
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 10,
                    border: '1px solid var(--lobe-chat-border, rgba(0,0,0,0.08))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    background: 'transparent',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = 'var(--lobe-chat-primary-bg, rgba(88,164,246,0.1))'
                    e.currentTarget.style.borderColor = 'var(--lobe-chat-primary, #58a4f6)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.borderColor = 'var(--lobe-chat-border, rgba(0,0,0,0.08))'
                  }}
                >
                  <img
                    src={getSvgDataUrl(icon.show_svg)}
                    alt={icon.name}
                    style={{ width: 34, height: 34 }}
                    loading="lazy"
                  />
                </div>
              ))}
              {!loading && results.length === 0 && (
                <div style={{
                  gridColumn: '1 / -1',
                  textAlign: 'center',
                  padding: '40px 0',
                  color: 'var(--lobe-chat-text-tertiary, rgba(0,0,0,0.3))',
                }}>
                  {error || (keyword ? '未找到相关图标' : '输入关键词搜索图标')}
                </div>
              )}
            </div>

            {total > 0 && (
              <div style={{
                padding: '8px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 16,
                borderTop: '1px solid var(--lobe-chat-border, rgba(0,0,0,0.08))',
                fontSize: 13,
                color: 'var(--lobe-chat-text-secondary, rgba(0,0,0,0.5))',
              }}>
                <button
                  onClick={handlePrev}
                  disabled={page <= 1}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: page > 1 ? 'var(--lobe-chat-primary, #58a4f6)' : 'var(--lobe-chat-text-tertiary, rgba(0,0,0,0.2))',
                    cursor: page > 1 ? 'pointer' : 'default',
                    fontSize: 13,
                    padding: '4px 12px',
                    borderRadius: 6,
                  }}
                >
                  上一页
                </button>
                <span>{page} / {pageCount}</span>
                <button
                  onClick={handleNext}
                  disabled={page >= pageCount}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: page < pageCount ? 'var(--lobe-chat-primary, #58a4f6)' : 'var(--lobe-chat-text-tertiary, rgba(0,0,0,0.2))',
                    cursor: page < pageCount ? 'pointer' : 'default',
                    fontSize: 13,
                    padding: '4px 12px',
                    borderRadius: 6,
                  }}
                >
                  下一页
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  )
}
