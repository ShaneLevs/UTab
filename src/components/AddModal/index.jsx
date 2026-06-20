import { useState, useEffect, useCallback } from 'react'
import { Modal, Input } from '@lobehub/ui'
import { getDomainFromUrl, getSiteInfo } from '../../utils/favicon'
import { loadLogo } from '../../utils/storage'
import IconPicker from '../IconPicker'

function isSvgCode (str) {
  return str && str.trim().startsWith('<svg')
}

function svgToDataUri (svg) {
  if (!svg) return ''
  if (svg.startsWith('data:') || svg.startsWith('http')) return svg
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`
}

export default function AddModal ({ open, editSite, defaultValues, onClose, onAdd, onUpdate }) {
  const [url, setUrl] = useState('')
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('')
  const [isManualIcon, setIsManualIcon] = useState(false)
  const [fetching, setFetching] = useState(false)

  useEffect(() => {
    if (open) {
      if (editSite) {
        setUrl(editSite.url || '')
        setName(editSite.name || '')
        if (editSite.logoRef) {
          const logoData = loadLogo(editSite.logoRef)
          setIcon(logoData || '')
          setIsManualIcon(true)
        } else {
          setIcon(editSite.icon || '')
          setIsManualIcon(false)
        }
      } else if (defaultValues) {
        // uTools 指令触发，预填 URL 并自动获取
        setUrl(defaultValues.url || '')
        setName(defaultValues.name || '')
        setIcon(defaultValues.icon || '')
        setIsManualIcon(false)
      } else {
        setUrl('')
        setName('')
        setIcon('')
        setIsManualIcon(false)
      }
    }
  }, [open, editSite, defaultValues])

  // uTools 指令触发时自动获取标题和图标
  useEffect(() => {
    if (open && defaultValues?.autoFetch && defaultValues.url && !editSite) {
      const controller = new AbortController()
      const doFetch = async () => {
        setFetching(true)
        try {
          const info = await getSiteInfo(defaultValues.url, controller.signal)
          if (!controller.signal.aborted) {
            if (info.title) setName(info.title)
            else setName(defaultValues.name || getDomainFromUrl(defaultValues.url))
            if (info.icon) {
              setIcon(info.icon)
              setIsManualIcon(false)
            }
          }
        } catch {
          if (!controller.signal.aborted) {
            setName(defaultValues.name || getDomainFromUrl(defaultValues.url))
          }
        }
        if (!controller.signal.aborted) setFetching(false)
      }
      doFetch()
      return () => controller.abort()
    }
  }, [open, defaultValues, editSite])

  // 标准化 URL
  const normalizeUrl = useCallback((input) => {
    let u = input.trim()
    if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u
    return u
  }, [])

  // 手动点击"获取"按钮
  const handleFetch = useCallback(async () => {
    const normalizedUrl = normalizeUrl(url)
    if (!normalizedUrl) return
    setUrl(normalizedUrl)
    setFetching(true)
    try {
      const info = await getSiteInfo(normalizedUrl)
      if (info.title) setName(info.title)
      else setName(getDomainFromUrl(normalizedUrl))
      if (info.icon) {
        setIcon(info.icon)
        setIsManualIcon(false)
      }
    } catch {
      setName(getDomainFromUrl(normalizedUrl))
    }
    setFetching(false)
  }, [url, normalizeUrl])

  // 点确定时，如果名称或图标为空，先获取再保存
  const handleOk = useCallback(async () => {
    const finalUrl = normalizeUrl(url)
    if (!finalUrl) return
    setUrl(finalUrl)

    let finalName = name.trim()
    let finalIcon = icon.trim()

    // 缺名称或图标，自动获取
    if (!finalName || !finalIcon) {
      setFetching(true)
      try {
        const info = await getSiteInfo(finalUrl)
        if (!finalName) finalName = info.title || getDomainFromUrl(finalUrl)
        if (!finalIcon) finalIcon = info.icon || ''
      } catch {
        if (!finalName) finalName = getDomainFromUrl(finalUrl)
      }
      setFetching(false)
    }

    if (editSite) {
      onUpdate?.(editSite.id, {
        url: finalUrl,
        name: finalName,
        icon: finalIcon,
        ...(isManualIcon ? { _isManualLogo: true } : {}),
      })
    } else {
      onAdd?.({
        url: finalUrl,
        name: finalName,
        icon: finalIcon,
        ...(isManualIcon ? { _isManualLogo: true } : {}),
      })
    }
    onClose()
  }, [url, name, icon, isManualIcon, editSite, onAdd, onUpdate, onClose, normalizeUrl])

  const getPreviewSrc = () => {
    if (!icon) return ''
    if (isSvgCode(icon)) return svgToDataUri(icon)
    return icon
  }

  return (
    <Modal
      open={open}
      title={editSite ? '编辑网站' : '添加网站'}
      onCancel={onClose}
      onOk={handleOk}
      okText={fetching ? '获取中...' : (editSite ? '保存' : '添加')}
      okButtonProps={{ loading: fetching }}
      cancelText="取消"
      width={480}
      destroyOnHidden
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* 网址 */}
        <div>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>网址</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <Input
              placeholder="输入网站链接，如 github.com"
              value={url}
              onChange={e => setUrl(e.target.value)}
              onPressEnter={handleFetch}
              style={{ flex: 1 }}
            />
            <button
              onClick={handleFetch}
              disabled={!url.trim() || fetching}
              style={{
                padding: '0 14px',
                height: 32,
                borderRadius: 6,
                border: '1px solid var(--lobe-chat-border, rgba(0,0,0,0.12))',
                background: 'var(--lobe-chat-background, #fff)',
                color: 'var(--lobe-chat-text, #000)',
                cursor: url.trim() && !fetching ? 'pointer' : 'default',
                opacity: url.trim() && !fetching ? 1 : 0.5,
                fontSize: 13,
                whiteSpace: 'nowrap',
              }}
            >
              {fetching ? '获取中...' : '获取'}
            </button>
          </div>
        </div>

        {/* 名称 */}
        <div>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>名称</label>
          <Input
            placeholder="网站名称（留空自动获取）"
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </div>

        {/* 图标 */}
        <div>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>图标</label>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <IconPicker value={icon} onChange={(v) => { setIcon(v); setIsManualIcon(true) }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 12,
                  border: '2px dashed rgba(0,0,0,0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgba(0,0,0,0.02)',
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'border-color 0.2s',
                  overflow: 'hidden',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#58a4f6' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(0,0,0,0.15)' }}
              >
                {getPreviewSrc() ? (
                  <img src={getPreviewSrc()} alt="icon" style={{ width: 36, height: 36, objectFit: 'contain' }} />
                ) : (
                  <span style={{ color: 'rgba(0,0,0,0.25)', fontSize: 12 }}>选择</span>
                )}
              </div>
            </IconPicker>
            <div style={{ flex: 1 }}>
              <Input
                placeholder="留空自动获取网站图标"
                value={icon.startsWith('data:') ? '(已获取图标)' : icon}
                onChange={e => setIcon(e.target.value)}
              />
              <div style={{ marginTop: 4, fontSize: 11, color: 'rgba(0,0,0,0.35)' }}>
                点击左侧图标可从 iconfont 搜索
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}
