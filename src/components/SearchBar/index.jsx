import { useState, useCallback, useEffect, useRef, memo, forwardRef, useImperativeHandle } from 'react'
import { Search, ChevronDown } from 'lucide-react'
import { loadSearchEngine, saveSearchEngine } from '../../utils/storage'

const ENGINES = [
  { key: 'bing', name: 'Bing', url: q => `https://www.bing.com/search?q=${encodeURIComponent(q)}` },
  { key: 'baidu', name: '百度', url: q => `https://www.baidu.com/s?wd=${encodeURIComponent(q)}` },
  { key: 'google', name: 'Google', url: q => `https://www.google.com/search?q=${encodeURIComponent(q)}` },
]

const SearchBar = forwardRef(function SearchBar (_, ref) {
  const [query, setQuery] = useState('')
  const [engineKey, setEngineKey] = useState(() => loadSearchEngine())
  const [showEngines, setShowEngines] = useState(false)
  const [focused, setFocused] = useState(false)
  const [dropPos, setDropPos] = useState({ top: 0, left: 0 })
  const btnRef = useRef(null)
  const inputRef = useRef(null)

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
  }))

  const engine = ENGINES.find(e => e.key === engineKey) || ENGINES[0]

  const handleSearch = useCallback(() => {
    if (!query.trim()) return
    window.utools.shellOpenExternal(engine.url(query.trim()))
  }, [query, engine])

  const handleEngineChange = useCallback((key) => {
    setEngineKey(key)
    saveSearchEngine(key)
    setShowEngines(false)
  }, [])

  // 计算下拉位置
  const toggleEngines = useCallback(() => {
    if (!showEngines && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect()
      setDropPos({ top: rect.bottom + 6, left: rect.left })
    }
    setShowEngines(v => !v)
  }, [showEngines])

  // 点击外部关闭下拉
  useEffect(() => {
    if (!showEngines) return
    const handler = (e) => {
      if (!e.target.closest('.search-engine-dropdown') && !e.target.closest('.search-engine-btn')) {
        setShowEngines(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showEngines])

  return (
    <div style={{ width: '100%' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        height: 40,
        borderRadius: 12,
        background: 'rgba(255,255,255,0.08)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: focused ? '1px solid rgba(255,255,255,0.18)' : '1px solid rgba(255,255,255,0.06)',
        boxShadow: focused ? '0 4px 20px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.06)' : 'inset 0 1px 0 rgba(255,255,255,0.04)',
        transition: 'all 0.25s ease',
        overflow: 'hidden',
      }}>
        {/* 搜索引擎按钮 */}
        <button
          ref={btnRef}
          className="search-engine-btn"
          onClick={toggleEngines}
          style={{
            display: 'flex', alignItems: 'center', gap: 4,
            padding: '0 12px 0 14px', height: '100%',
            border: 'none', background: 'transparent',
            color: 'rgba(255,255,255,0.55)', fontSize: 12, fontWeight: 500,
            cursor: 'pointer', whiteSpace: 'nowrap',
            letterSpacing: '0.02em',
            borderRight: '1px solid rgba(255,255,255,0.06)',
            transition: 'color 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = 'rgba(255,255,255,0.8)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'rgba(255,255,255,0.55)' }}
        >
          {engine.name}
          <ChevronDown size={12} style={{ transform: showEngines ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
        </button>
        {/* 输入框 */}
        <input
          type="text"
          ref={inputRef}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleSearch() }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="搜索..."
          style={{
            flex: 1, height: '100%', padding: '0 12px',
            border: 'none', background: 'transparent',
            color: '#fff', fontSize: 13, outline: 'none',
          }}
        />
        {/* 搜索按钮 */}
        <button
          onClick={handleSearch}
          style={{
            width: 40, height: '100%', border: 'none', background: 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', flexShrink: 0, transition: 'background 0.2s',
            borderLeft: '1px solid rgba(255,255,255,0.06)',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
        >
          <Search size={15} color="rgba(255,255,255,0.45)" />
        </button>
      </div>

      {/* 搜索引擎下拉 — fixed 定位，不受 overflow 裁切 */}
      {showEngines && (
        <div
          className="search-engine-dropdown"
          style={{
            position: 'fixed',
            top: dropPos.top,
            left: dropPos.left,
            background: 'rgba(28,28,28,0.95)',
            backdropFilter: 'blur(24px)',
            borderRadius: 10,
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
            padding: 4,
            zIndex: 9999,
            minWidth: 90,
            animation: 'dropIn 0.15s ease-out',
          }}
        >
          {ENGINES.map(e => (
            <div
              key={e.key}
              onClick={() => handleEngineChange(e.key)}
              style={{
                padding: '6px 12px', borderRadius: 6, cursor: 'pointer',
                fontSize: 12, fontWeight: e.key === engineKey ? 600 : 400,
                color: e.key === engineKey ? '#58a4f6' : 'rgba(255,255,255,0.6)',
                background: e.key === engineKey ? 'rgba(88,164,246,0.1)' : 'transparent',
                transition: 'background 0.12s',
              }}
              onMouseEnter={ev => { if (e.key !== engineKey) ev.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
              onMouseLeave={ev => { if (e.key !== engineKey) ev.currentTarget.style.background = 'transparent' }}
            >
              {e.name}
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes dropIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
})

export default memo(SearchBar)
