import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { Modal, Input, Button } from '@douyinfe/semi-ui-19'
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
      setTimeout(() => document.querySelector('.icon-picker-input input')?.focus(), 100)
    } else {
      setKeyword('')
      setResults([])
      setPage(1)
      setTotal(0)
      setError('')
    }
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
            border: '2px dashed var(--semi-color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--semi-color-fill-0)',
          }}>
            {value ? (
              <img src={getSvgDataUrl(value)} alt="icon" style={{ width: 32, height: 32 }} />
            ) : (
              <Search size={20} color="var(--semi-color-text-3)" />
            )}
          </div>
        )}
      </div>

      <Modal
        visible={open}
        onCancel={() => setOpen(false)}
        title="搜索图标"
        footer={null}
        width={520}
        bodyStyle={{ padding: 0 }}
        destroyOnClose
      >
        <div style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          borderBottom: '1px solid var(--semi-color-border)',
        }}>
          <Search size={16} color="var(--semi-color-text-2)" style={{ flexShrink: 0 }} />
          <Input
            className="icon-picker-input"
            placeholder="输入关键词搜索图标..."
            value={keyword}
            onChange={v => setKeyword(v)}
            onEnterPress={() => handleSearch(keyword)}
            suffix={loading ? <Loader2 size={14} color="var(--semi-color-text-2)" style={{ animation: 'spin 1s linear infinite' }} /> : null}
            style={{ flex: 1 }}
          />
          <Button
            type="primary"
            onClick={() => handleSearch(keyword)}
            disabled={!keyword.trim() || loading}
          >
            搜索
          </Button>
        </div>

        <div style={{
          height: 400,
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
                border: '1px solid var(--semi-color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s',
                background: 'transparent',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'var(--semi-color-primary-light-default)'
                e.currentTarget.style.borderColor = 'var(--semi-color-primary)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.borderColor = 'var(--semi-color-border)'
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
              color: 'var(--semi-color-text-3)',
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
            gap: 12,
            borderTop: '1px solid var(--semi-color-border)',
            fontSize: 13,
            color: 'var(--semi-color-text-2)',
          }}>
            <Button
              size="small"
              type="tertiary"
              disabled={page <= 1}
              onClick={handlePrev}
            >
              上一页
            </Button>
            <span>{page} / {pageCount}</span>
            <Button
              size="small"
              type="tertiary"
              disabled={page >= pageCount}
              onClick={handleNext}
            >
              下一页
            </Button>
          </div>
        )}
      </Modal>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  )
}
