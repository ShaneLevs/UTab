import { useState, useEffect, useMemo, useCallback } from 'react'
import { Modal } from '@douyinfe/semi-ui-19'
import { Bookmark, Folder, ChevronRight, ChevronDown, Monitor } from 'lucide-react'

function collectUrls (items) {
  const urls = []
  for (const item of items) {
    if (item.type === 'bookmark') urls.push(item.url)
    else if (item.type === 'folder') urls.push(...collectUrls(item.children))
  }
  return urls
}

function getFolderState (items, selected) {
  const urls = collectUrls(items)
  if (urls.length === 0) return 'none'
  const selectedCount = urls.filter(u => selected.has(u)).length
  if (selectedCount === 0) return 'none'
  if (selectedCount === urls.length) return 'all'
  return 'partial'
}

function BookmarkNode ({ item, selected, onToggle, depth = 0 }) {
  const [expanded, setExpanded] = useState(depth < 1)

  if (item.type === 'bookmark') {
    const checked = selected.has(item.url)
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '4px 8px', borderRadius: 6, cursor: 'pointer',
        marginLeft: depth * 16,
        background: checked ? 'var(--semi-color-primary-light-default)' : 'transparent',
        transition: 'background 0.12s',
      }} onClick={() => onToggle(item.url)}>
        <input
          type="checkbox"
          checked={checked}
          readOnly
          style={{ accentColor: 'var(--semi-color-primary)', cursor: 'pointer', flexShrink: 0 }}
        />
        <Bookmark size={13} style={{ color: 'var(--semi-color-text-3)', flexShrink: 0 }} />
        <span style={{
          fontSize: 13, color: 'var(--semi-color-text-0)', overflow: 'hidden',
          textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, minWidth: 0,
        }} title={item.url}>
          {item.name || item.url}
        </span>
      </div>
    )
  }

  if (item.type === 'folder') {
    const state = getFolderState(item.children, selected)
    return (
      <div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '5px 8px', borderRadius: 6, cursor: 'pointer',
          marginLeft: depth * 16,
        }} onClick={() => setExpanded(v => !v)}>
          {expanded
            ? <ChevronDown size={14} style={{ color: 'var(--semi-color-text-3)', flexShrink: 0 }} />
            : <ChevronRight size={14} style={{ color: 'var(--semi-color-text-3)', flexShrink: 0 }} />
          }
          <input
            type="checkbox"
            checked={state === 'all'}
            ref={el => { if (el) el.indeterminate = state === 'partial' }}
            readOnly
            style={{ accentColor: 'var(--semi-color-primary)', cursor: 'pointer', flexShrink: 0 }}
            onClick={e => {
              e.stopPropagation()
              const urls = collectUrls(item.children)
              const allSelected = state === 'all'
              for (const url of urls) onToggle(url, allSelected)
            }}
          />
          <Folder size={14} style={{ color: 'var(--semi-color-text-2)', flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: 'var(--semi-color-text-0)', fontWeight: 500 }}>
            {item.name}
          </span>
        </div>
        {expanded && item.children.map((child, i) => (
          <BookmarkNode
            key={child.type === 'bookmark' ? child.url : `${child.name}-${i}`}
            item={child}
            selected={selected}
            onToggle={onToggle}
            depth={depth + 1}
          />
        ))}
      </div>
    )
  }

  return null
}

export default function ImportBookmarksModal ({ open, onClose, browsers, onImport }) {
  const [selected, setSelected] = useState(new Set())

  useEffect(() => {
    if (open) setSelected(new Set())
  }, [open])

  const allUrls = useMemo(() => {
    const urls = []
    for (const b of browsers) urls.push(...collectUrls(b.bookmarks))
    return urls
  }, [browsers])

  const totalCount = allUrls.length
  const selectedCount = selected.size

  const handleToggle = useCallback((url, forceRemove) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (forceRemove === true) next.delete(url)
      else if (next.has(url)) next.delete(url)
      else next.add(url)
      return next
    })
  }, [])

  const handleSelectAll = useCallback(() => {
    setSelected(new Set(allUrls))
  }, [allUrls])

  const handleDeselectAll = useCallback(() => {
    setSelected(new Set())
  }, [])

  const handleImport = useCallback(() => {
    const items = []
    for (const b of browsers) {
      for (const bm of flattenSelected(b.bookmarks, selected)) {
        items.push(bm)
      }
    }
    onImport(items)
    onClose()
  }, [browsers, selected, onImport, onClose])

  return (
    <Modal
      visible={open}
      title="导入浏览器书签"
      onCancel={onClose}
      width={520}
      destroyOnClose
      footer={null}
    >
      {browsers.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--semi-color-text-2)' }}>
          未检测到 Chrome 或 Edge 的书签数据
        </div>
      ) : (
        <>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginBottom: 12, fontSize: 12, color: 'var(--semi-color-text-2)',
          }}>
            <span>已选 {selectedCount} / {totalCount}</span>
            <div style={{ display: 'flex', gap: 12 }}>
              <span style={{ cursor: 'pointer', color: 'var(--semi-color-primary)' }} onClick={handleSelectAll}>全选</span>
              <span style={{ cursor: 'pointer', color: 'var(--semi-color-primary)' }} onClick={handleDeselectAll}>取消全选</span>
            </div>
          </div>

          <div style={{
            maxHeight: 400, overflowY: 'auto', borderRadius: 8,
            background: 'var(--semi-color-fill-0)', padding: '8px 4px',
          }}>
            {browsers.map(browser => (
              <div key={browser.name} style={{ marginBottom: 8 }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 8px', fontSize: 12, fontWeight: 600,
                  color: 'var(--semi-color-text-2)', letterSpacing: '0.04em',
                }}>
                  <Monitor size={13} />
                  {browser.name}
                </div>
                {browser.bookmarks.map((item, i) => (
                  <BookmarkNode
                    key={item.type === 'bookmark' ? item.url : `${item.name}-${i}`}
                    item={item}
                    selected={selected}
                    onToggle={handleToggle}
                    depth={1}
                  />
                ))}
              </div>
            ))}
          </div>

          <div style={{ marginTop: 16, textAlign: 'right' }}>
            <button
              onClick={onClose}
              style={{
                padding: '6px 16px', borderRadius: 6,
                border: '1px solid var(--semi-color-border)',
                background: 'transparent', color: 'var(--semi-color-text-1)', fontSize: 13,
                cursor: 'pointer', marginRight: 8,
              }}
            >
              取消
            </button>
            <button
              onClick={handleImport}
              disabled={selectedCount === 0}
              style={{
                padding: '6px 16px', borderRadius: 6, border: 'none',
                background: selectedCount > 0 ? 'var(--semi-color-primary)' : 'var(--semi-color-fill-1)',
                color: selectedCount > 0 ? '#fff' : 'var(--semi-color-text-3)',
                fontSize: 13, cursor: selectedCount > 0 ? 'pointer' : 'default',
              }}
            >
              导入 {selectedCount > 0 ? `(${selectedCount})` : ''}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}

function flattenSelected (items, selected) {
  const result = []
  for (const item of items) {
    if (item.type === 'bookmark' && selected.has(item.url)) {
      result.push({ name: item.name, url: item.url })
    } else if (item.type === 'folder') {
      result.push(...flattenSelected(item.children, selected))
    }
  }
  return result
}
