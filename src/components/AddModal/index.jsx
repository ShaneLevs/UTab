import { useState, useEffect, useCallback } from 'react'
import { Modal, Input, Toast } from '@douyinfe/semi-ui-19'
import { getDomainFromUrl, getSiteInfo } from '../../utils/favicon'
import { loadLogo } from '../../utils/storage'
import { fallbackIcon, svgToDataUri } from '../../utils/icon'
import IconPicker from '../IconPicker'

function isSvgCode (str) {
  return str && str.trim().startsWith('<svg')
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
          const logoData = svgToDataUri(loadLogo(editSite.logoRef))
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
        const fallbackName = defaultValues.name || getDomainFromUrl(defaultValues.url)
        try {
          const info = await getSiteInfo(defaultValues.url, controller.signal)
          if (!controller.signal.aborted) {
            if (info.title) setName(info.title)
            else setName(fallbackName)
            if (info.icon) {
              setIcon(info.icon)
              setIsManualIcon(false)
            } else {
              // 没有获取到图标，用 fallback
              setIcon(fallbackIcon(fallbackName))
            }
          }
        } catch {
          if (!controller.signal.aborted) {
            setName(fallbackName)
            setIcon(fallbackIcon(fallbackName))
          }
        }
        if (!controller.signal.aborted) setFetching(false)
      }
      doFetch()
      return () => controller.abort()
    }
  }, [open, defaultValues, editSite])

  // 标准化 URL（带合法性校验）
  const normalizeUrl = useCallback((input) => {
    let u = input.trim()
    if (!u) return ''
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u
    // 验证 URL 合法性，拒绝非 http/https 协议
    try {
      const parsed = new URL(u)
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''
      return u
    } catch {
      return ''
    }
  }, [])

  // 手动点击"获取"按钮
  const handleFetch = useCallback(async () => {
    const normalizedUrl = normalizeUrl(url)
    if (!normalizedUrl) return
    setUrl(normalizedUrl)
    setFetching(true)
    const domainName = getDomainFromUrl(normalizedUrl)
    try {
      const info = await getSiteInfo(normalizedUrl)
      if (info.title) setName(info.title)
      else setName(domainName)
      if (info.icon) {
        setIcon(info.icon)
        setIsManualIcon(false)
      } else {
        setIcon(fallbackIcon(domainName))
      }
    } catch {
      setName(domainName)
      setIcon(fallbackIcon(domainName))
    }
    setFetching(false)
  }, [url, normalizeUrl])

  // 点确定时立即保存，缺少的信息后台异步获取后更新
  const handleOk = useCallback(() => {
    const finalUrl = normalizeUrl(url)
    if (!finalUrl) {
      Toast.warning('请输入有效的网址')
      return
    }
    setUrl(finalUrl)

    let finalName = name.trim()
    let finalIcon = icon.trim()

    // 缺名称时先用域名占位
    if (!finalName) finalName = getDomainFromUrl(finalUrl)
    // 缺图标时先用 fallback 占位
    if (!finalIcon) finalIcon = fallbackIcon(finalName)

    // 立即保存
    let savedId
    if (editSite) {
      onUpdate?.(editSite.id, {
        url: finalUrl,
        name: finalName,
        icon: finalIcon,
        ...(isManualIcon ? { _isManualLogo: true } : {}),
      })
      savedId = editSite.id
    } else {
      const site = onAdd?.({
        url: finalUrl,
        name: finalName,
        icon: finalIcon,
        ...(isManualIcon ? { _isManualLogo: true } : {}),
      })
      savedId = site?.id
    }
    onClose()

    // 后台异步获取真实标题和图标，获取到后自动更新
    if (savedId && (!name.trim() || !icon.trim())) {
      getSiteInfo(finalUrl).then(info => {
        const patch = {}
        if (!name.trim() && info.title) patch.name = info.title
        if (!icon.trim() && info.icon) patch.icon = info.icon
        if (Object.keys(patch).length > 0) onUpdate?.(savedId, patch)
      }).catch(() => {})
    }
  }, [url, name, icon, isManualIcon, editSite, onAdd, onUpdate, onClose, normalizeUrl])

  const getPreviewSrc = () => {
    if (!icon) return ''
    if (isSvgCode(icon)) return svgToDataUri(icon)
    return icon
  }

  return (
    <Modal
      visible={open}
      title={editSite ? '编辑网站' : '添加网站'}
      onCancel={onClose}
      onOk={handleOk}
      okText={editSite ? '保存' : '添加'}
      cancelText="取消"
      width={480}
      destroyOnClose
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* 网址 */}
        <div>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>网址</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <Input
              placeholder="输入网站链接，如 github.com"
              value={url}
              onChange={v => setUrl(v)}
              onEnterPress={handleFetch}
              style={{ flex: 1 }}
            />
            <button
              onClick={handleFetch}
              disabled={!url.trim() || fetching}
              style={{
                padding: '0 14px',
                height: 32,
                borderRadius: 6,
                border: '1px solid var(--semi-color-border, rgba(0,0,0,0.12))',
                background: 'var(--semi-color-bg-1, #fff)',
                color: 'var(--semi-color-text-0, #000)',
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
            onChange={v => setName(v)}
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
                  border: '2px dashed var(--semi-color-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--semi-color-fill-0)',
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'border-color 0.2s',
                  overflow: 'hidden',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--semi-color-primary)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--semi-color-border)' }}
              >
                {getPreviewSrc() ? (
                  <img src={getPreviewSrc()} alt="icon" style={{ width: 36, height: 36, objectFit: 'contain' }} />
                ) : (
                  <span style={{ color: 'var(--semi-color-text-3)', fontSize: 12 }}>选择</span>
                )}
              </div>
            </IconPicker>
            <div style={{ flex: 1 }}>
              <Input
                placeholder="留空自动获取网站图标"
                value={icon.startsWith('data:') ? '(已获取图标)' : icon}
                onChange={v => setIcon(v)}
              />
              <div style={{ marginTop: 4, fontSize: 11, color: 'var(--semi-color-text-3)' }}>
                点击左侧图标可从 iconfont 搜索
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}
