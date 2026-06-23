import { useState, useCallback } from 'react'
import { X } from 'lucide-react'
import { getDomainFromUrl, getSiteInfo } from '../../utils/favicon'
import { fallbackIcon } from '../../utils/icon'
import { useTheme } from '../../hooks/useTheme'

export default function BatchAddModal ({ open, onClose, onAdd }) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const dark = useTheme()

  const c = {
    bg: dark ? 'rgba(28,28,28,0.95)' : 'rgba(255,255,255,0.95)',
    border: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
    borderLight: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
    text: dark ? '#fff' : 'rgba(0,0,0,0.88)',
    textSecondary: dark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)',
    textTertiary: dark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)',
    btnBg: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
    btnBgHover: dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
    inputBg: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
    inputBorder: dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)',
    shadow: dark ? '0 24px 80px rgba(0,0,0,0.5)' : '0 24px 80px rgba(0,0,0,0.15)',
    overlay: dark ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.2)',
    primary: 'rgb(88,164,246)',
  }

  const handleBatchAdd = useCallback(async () => {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l)
    if (lines.length === 0) return

    setLoading(true)
    const total = lines.length

    for (let i = 0; i < lines.length; i++) {
      let url = lines[i]
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url
      setProgress(`${i + 1} / ${total} — ${getDomainFromUrl(url)}`)

      try {
        const info = await getSiteInfo(url)
        const name = info.title || getDomainFromUrl(url)
        const icon = info.icon || fallbackIcon(name)
        onAdd?.({ url, name, icon })
      } catch {
        const name = getDomainFromUrl(url)
        onAdd?.({ url, name, icon: fallbackIcon(name) })
      }
    }

    setLoading(false)
    setProgress('')
    setText('')
    onClose()
  }, [text, onAdd, onClose])

  if (!open) return null

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1100,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ position: 'absolute', inset: 0, background: c.overlay, backdropFilter: 'blur(6px)' }} onClick={onClose} />
      <div style={{
        position: 'relative', zIndex: 1, width: 460,
        background: c.bg, backdropFilter: 'blur(24px)',
        borderRadius: 20, border: `1px solid ${c.border}`,
        boxShadow: c.shadow, overflow: 'hidden',
        animation: 'modalIn 0.2s ease-out',
      }}>
        {/* 头部 */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px 12px', borderBottom: `1px solid ${c.borderLight}`,
        }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: c.text }}>批量添加</span>
          <button onClick={onClose} style={{
            width: 28, height: 28, borderRadius: 8, border: 'none',
            background: c.btnBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', transition: 'background 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = c.btnBgHover }}
          onMouseLeave={e => { e.currentTarget.style.background = c.btnBg }}
          >
            <X size={14} color={c.textSecondary} />
          </button>
        </div>

        {/* 内容 */}
        <div style={{ padding: '16px 20px' }}>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={'每行一个链接，例如：\ngithub.com\ngoogle.com\nhttps://www.baidu.com'}
            disabled={loading}
            style={{
              width: '100%', height: 200, resize: 'vertical',
              background: c.inputBg, border: `1px solid ${c.inputBorder}`,
              borderRadius: 10, padding: '12px', color: c.text,
              fontSize: 13, lineHeight: 1.6, outline: 'none',
              fontFamily: 'inherit',
            }}
          />
          {progress && (
            <div style={{ marginTop: 8, fontSize: 12, color: c.textSecondary }}>
              {progress}
            </div>
          )}
        </div>

        {/* 底部 */}
        <div style={{
          padding: '12px 20px 16px', display: 'flex', justifyContent: 'flex-end', gap: 8,
        }}>
          <button onClick={onClose} disabled={loading} style={{
            padding: '6px 16px', borderRadius: 8, border: `1px solid ${c.border}`,
            background: 'transparent', color: c.textSecondary,
            fontSize: 13, cursor: 'pointer', transition: 'all 0.15s',
          }}>
            取消
          </button>
          <button onClick={handleBatchAdd} disabled={loading || !text.trim()} style={{
            padding: '6px 16px', borderRadius: 8, border: 'none',
            background: c.primary, color: '#fff',
            fontSize: 13, cursor: loading ? 'default' : 'pointer',
            opacity: loading || !text.trim() ? 0.5 : 1,
            transition: 'all 0.15s',
          }}>
            {loading ? '添加中...' : '开始添加'}
          </button>
        </div>
      </div>
    </div>
  )
}
