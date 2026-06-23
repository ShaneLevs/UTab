import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Modal, Input, Toast } from '@douyinfe/semi-ui-19'
import { Settings, RefreshCw } from 'lucide-react'
import { DndContext, DragOverlay, PointerSensor, MouseSensor, TouchSensor, useDroppable, useDraggable } from '@dnd-kit/core'
import { SortableContext, rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import Background from './Background'
import ClockHeader from './ClockHeader'
import SiteItem from './SiteItem'
import FolderItem from './FolderItem'
import AddButton from './AddButton'
import SearchBar from '../SearchBar'
import Hitokoto from '../Hitokoto'
import AddModal from '../AddModal'
import FolderModal from '../FolderDrawer'
import SettingsDrawer from '../SettingsDrawer'
import BatchAddModal from '../BatchAddModal'
import { loadLogo } from '../../utils/storage'
import { svgToDataUri } from '../../utils/icon'

function SortableItem ({ id, children }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : 'auto',
  }
  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      {typeof children === 'function' ? children({ dragHandleProps: { ...listeners }, isDragging }) : children}
    </div>
  )
}

function DroppableItem ({ id, children }) {
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id })
  const { attributes, listeners, setNodeRef: setDragRef, transform, isDragging } = useDraggable({ id })
  const ref = useCallback(node => { setDropRef(node); setDragRef(node) }, [setDropRef, setDragRef])
  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : 'auto',
  }
  return (
    <div ref={ref} style={style} {...attributes}>
      {typeof children === 'function' ? children({ isOver, dragHandleProps: { ...listeners }, isDragging }) : children}
    </div>
  )
}

function getSiteIcon (site) {
  if (site.logoRef) {
    const raw = loadLogo(site.logoRef)
    return raw ? svgToDataUri(raw) : null
  }
  return site.icon || null
}

export default function Desktop ({
  desktopItems, allSites, settings,
  addSite, addSites, updateSite, deleteSite,
  addFolder, updateFolder, deleteFolder,
  moveSiteToFolder, removeSiteFromFolder, createFolderFromSites,
  updateBackground, updateLayout, updateOrder,
  collectWallpaper, removeCollectedWallpaper, collectedList,
  pluginAction, onPluginActionDone, onRefresh,
}) {
  const [addOpen, setAddOpen] = useState(false)
  const [editSite, setEditSite] = useState(null)
  const [addDefaults, setAddDefaults] = useState(null)
  const [folderOpen, setFolderOpen] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [renameFolder, setRenameFolder] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [activeId, setActiveId] = useState(null)
  const [overId, setOverId] = useState(null)
  const [dragMode, setDragMode] = useState('sort') // 'sort' | 'folder'
  const [contextMenu, setContextMenu] = useState(null) // { x, y } | null
  const [bingRefreshKey, setBingRefreshKey] = useState(0)
  const [batchAddOpen, setBatchAddOpen] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const searchRef = useRef(null)
  const scrollRef = useRef(null)

  const isAnyDialogOpen = addOpen || !!folderOpen || settingsOpen || !!renameFolder

  useEffect(() => {
    if (pluginAction) {
      setEditSite(null)
      setAddDefaults({ url: pluginAction.url, name: pluginAction.name || '', icon: '', autoFetch: true })
      setAddOpen(true)
      onPluginActionDone?.()
    }
  }, [pluginAction, onPluginActionDone])

  // 监听滚动，计算进度（0~1）
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const handler = () => {
      const progress = Math.min(el.scrollTop / 60, 1)
      setScrollProgress(progress)
    }
    el.addEventListener('scroll', handler, { passive: true })
    return () => el.removeEventListener('scroll', handler)
  }, [])

  // Tab 键聚焦搜索框
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== 'Tab') return
      if (isAnyDialogOpen) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      e.preventDefault()
      searchRef.current?.focus()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isAnyDialogOpen])

  const sensors = useMemo(() => [
    { sensor: PointerSensor, options: { activationConstraint: { distance: 8 } } },
    { sensor: MouseSensor, options: { activationConstraint: { distance: 8 } } },
    { sensor: TouchSensor, options: { activationConstraint: { delay: 200, tolerance: 5 } } },
  ], [])

  const sortableIds = useMemo(() => desktopItems.map(i => i.id), [desktopItems])

  // 拖拽
  const handleDragStart = useCallback((event) => {
    setActiveId(event.active.id)
  }, [])

  const handleDragOver = useCallback((event) => {
    const { active, over } = event
    if (!over) { setOverId(null); return }
    if (active.id === over.id) { setOverId(null); return }
    setOverId(over.id)
  }, [])

  const handleDragEnd = useCallback((event) => {
    const { active, over } = event
    setActiveId(null)
    setOverId(null)
    if (!over || active.id === over.id) return

    const activeItem = desktopItems.find(i => i.id === active.id)
    const overItem = desktopItems.find(i => i.id === over.id)
    if (!activeItem || !overItem) return

    // 整理文件夹模式：合并操作
    if (dragMode === 'folder') {
      if (activeItem.type === 'site' && overItem.type === 'site') {
        createFolderFromSites(overItem.id, activeItem.id)
      } else if (activeItem.type === 'site' && overItem.type === 'folder') {
        moveSiteToFolder(activeItem.id, overItem.id)
      }
      return
    }

    // 排序模式：换位
    const oldIndex = desktopItems.findIndex(i => i.id === active.id)
    const newIndex = desktopItems.findIndex(i => i.id === over.id)
    if (oldIndex === newIndex) return

    const newItems = [...desktopItems]
    const [moved] = newItems.splice(oldIndex, 1)
    newItems.splice(newIndex, 0, moved)
    const ordered = newItems.map((item, i) => ({ ...item, order: i }))
    updateOrder(ordered)
  }, [desktopItems, dragMode, createFolderFromSites, moveSiteToFolder, updateOrder])

  const handleAddSite = useCallback((data) => { addSite(data) }, [addSite])
  const handleUpdateSite = useCallback((id, patch) => { updateSite(id, patch) }, [updateSite])
  const handleDeleteSite = useCallback((id) => { deleteSite(id) }, [deleteSite])
  const handleUpdateFolder = useCallback((id, patch) => { updateFolder(id, patch) }, [updateFolder])
  const handleDeleteFolder = useCallback((id) => { deleteFolder(id) }, [deleteFolder])

  const handleRenameFolder = useCallback((folder) => {
    setRenameFolder(folder)
    setRenameValue(folder.name)
  }, [])

  const handleRenameOk = useCallback(() => {
    const name = renameValue.trim()
    if (name && renameFolder && name !== renameFolder.name) {
      updateFolder(renameFolder.id, { name })
    }
    setRenameFolder(null)
    setRenameValue('')
  }, [renameValue, renameFolder, updateFolder])

  const handleRemoveFromFolder = useCallback((siteId) => {
    if (!folderOpen) return
    removeSiteFromFolder(siteId, folderOpen.id)
    setFolderOpen(prev => prev ? {
      ...prev,
      children: (prev.children || []).filter(c => c.id !== siteId),
    } : null)
  }, [folderOpen, removeSiteFromFolder])

  const handleEditSite = useCallback((site) => {
    setEditSite(site)
    setAddOpen(true)
  }, [])

  const handleOpenFolder = useCallback((folder) => { setFolderOpen(folder) }, [])
  const handleEditFolder = useCallback((folder) => { setFolderOpen(folder) }, [])

  const { iconSize, maxColumns } = settings.layout

  const activeItem = useMemo(() => {
    return desktopItems.find(i => i.id === activeId)
  }, [activeId, desktopItems])

  return (
    <div style={{ position: 'relative', height: '100vh', overflow: 'hidden' }}>
      <Background settings={settings} bingRefreshKey={bingRefreshKey} updateBackground={updateBackground} />

      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div ref={scrollRef} style={{
          position: 'relative',
          zIndex: 1,
          padding: '0 20px 20px',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
        }}>
          <div style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            padding: '8px 20px',
            margin: '0 -20px',
          }}>
            {/* 毛玻璃背景层 */}
            <div style={{
              position: 'absolute',
              inset: 0,
              background: `rgba(0,0,0,${scrollProgress * 0.3})`,
              backdropFilter: `blur(${scrollProgress * 24}px) saturate(${1 + scrollProgress * 0.2})`,
              WebkitBackdropFilter: `blur(${scrollProgress * 24}px) saturate(${1 + scrollProgress * 0.2})`,
              maskImage: 'linear-gradient(to bottom, black 60%, transparent)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 60%, transparent)',
              pointerEvents: 'none',
            }} />
            <div style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 16,
            }}>
              <ClockHeader />
              <div style={{ flex: '0 1 380px', minWidth: 180 }}>
                <SearchBar ref={searchRef} />
              </div>
              <Hitokoto />
            </div>
          </div>

          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: `repeat(${maxColumns}, minmax(0, 1fr))`,
              gap: 8,
              justifyItems: 'center',
              alignContent: 'start',
              width: '100%',
            }}
            onContextMenu={(e) => {
              e.preventDefault()
              setContextMenu({ x: e.clientX, y: e.clientY })
            }}
          >
            {dragMode === 'sort' ? (
              <SortableContext items={sortableIds} strategy={rectSortingStrategy}>
                {desktopItems.map(item => (
                  <SortableItem key={item.id} id={item.id}>
                    {({ dragHandleProps }) => {
                      const isOver = overId === item.id && activeId !== item.id
                      return (
                      <div style={{
                        outline: isOver ? '2px solid rgba(88,164,246,0.6)' : 'none',
                        borderRadius: 16,
                        transition: 'outline 0.15s',
                        position: 'relative',
                      }}>
                        {item.type === 'folder' ? (
                          <FolderItem
                            folder={item}
                            allSites={allSites}
                            getSiteIcon={getSiteIcon}
                            iconSize={iconSize}
                            onOpen={handleOpenFolder}
                            onEdit={handleEditFolder}
                            onDissolve={handleDeleteFolder}
                            onRename={handleRenameFolder}
                            dragHandleProps={dragHandleProps}
                          />
                        ) : (
                          <SiteItem
                            site={item}
                            icon={getSiteIcon(item)}
                            iconSize={iconSize}
                            onEdit={handleEditSite}
                            onDelete={handleDeleteSite}
                            dragHandleProps={dragHandleProps}
                          />
                        )}
                      </div>
                      )
                    }}
                  </SortableItem>
                ))}
              </SortableContext>
            ) : (
              desktopItems.map(item => (
                <DroppableItem key={item.id} id={item.id}>
                  {({ isOver, dragHandleProps }) => {
                    const activeIsSite = activeId && desktopItems.find(i => i.id === activeId)?.type === 'site'
                    const canMerge = isOver && activeIsSite && (item.type === 'site' || item.type === 'folder')
                    return (
                    <div style={{
                      outline: canMerge ? '2px solid rgba(88,164,246,0.8)' : 'none',
                      borderRadius: 16,
                      transition: 'outline 0.15s',
                      position: 'relative',
                    }}>
                      {canMerge && (
                        <div style={{
                          position: 'absolute',
                          top: -24,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          background: 'rgba(88,164,246,0.9)',
                          color: '#fff',
                          fontSize: 11,
                          padding: '2px 8px',
                          borderRadius: 6,
                          whiteSpace: 'nowrap',
                          zIndex: 10,
                          pointerEvents: 'none',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                        }}>
                          {item.type === 'folder' ? '加入文件夹' : '合并为文件夹'}
                        </div>
                      )}
                      {item.type === 'folder' ? (
                        <FolderItem
                          folder={item}
                          allSites={allSites}
                          getSiteIcon={getSiteIcon}
                          iconSize={iconSize}
                          onOpen={handleOpenFolder}
                          onEdit={handleEditFolder}
                          onDissolve={handleDeleteFolder}
                          onRename={handleRenameFolder}
                          dragHandleProps={dragHandleProps}
                        />
                      ) : (
                        <SiteItem
                          site={item}
                          icon={getSiteIcon(item)}
                          iconSize={iconSize}
                          onEdit={handleEditSite}
                          onDelete={handleDeleteSite}
                          dragHandleProps={dragHandleProps}
                        />
                      )}
                    </div>
                    )
                  }}
                </DroppableItem>
              ))
            )}
            <AddButton iconSize={iconSize} onClick={() => { setEditSite(null); setAddDefaults(null); setAddOpen(true) }} />
          </div>
        </div>

        <DragOverlay>
          {activeItem && (
            <div style={{ opacity: 0.85, transform: 'scale(1.05)' }}>
              {activeItem.type === 'folder' ? (
                <FolderItem
                  folder={activeItem}
                  allSites={allSites}
                  getSiteIcon={getSiteIcon}
                  iconSize={iconSize}
                  onOpen={() => {}}
                  onEdit={() => {}}
                  onDissolve={() => {}}
                  onRename={() => {}}
                />
              ) : (
                <SiteItem
                  site={activeItem}
                  icon={getSiteIcon(activeItem)}
                  iconSize={iconSize}
                  onEdit={() => {}}
                  onDelete={() => {}}
                />
              )}
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {settings.background.type === 'bing' && (settings.background.bingMode || 'daily') === 'random' && (
          <button
            onClick={() => setBingRefreshKey(k => k + 1)}
            title="换一张壁纸"
            style={{
              width: 42, height: 42, borderRadius: 14,
              border: '1px solid rgba(255,255,255,0.1)',
              background: 'rgba(30,30,30,0.35)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
              color: 'rgba(255,255,255,0.5)',
              transition: 'all 0.2s ease',
              boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(30,30,30,0.7)'
              e.currentTarget.style.color = 'rgba(255,255,255,0.9)'
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
              e.currentTarget.style.transform = 'scale(1.08)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(30,30,30,0.35)'
              e.currentTarget.style.color = 'rgba(255,255,255,0.5)'
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'
              e.currentTarget.style.transform = 'scale(1)'
            }}
          >
            <RefreshCw size={18} />
          </button>
        )}
        <button
          onClick={() => setSettingsOpen(true)}
          title="设置"
          style={{
            width: 42, height: 42, borderRadius: 14,
            border: '1px solid rgba(255,255,255,0.1)',
            background: 'rgba(30,30,30,0.35)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            color: 'rgba(255,255,255,0.5)',
            transition: 'all 0.2s ease',
            boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'rgba(30,30,30,0.7)'
            e.currentTarget.style.color = 'rgba(255,255,255,0.9)'
            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
            e.currentTarget.style.transform = 'scale(1.08)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'rgba(30,30,30,0.35)'
            e.currentTarget.style.color = 'rgba(255,255,255,0.5)'
            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'
            e.currentTarget.style.transform = 'scale(1)'
          }}
        >
          <Settings size={18} />
        </button>
      </div>

      {/* 整理文件夹模式提示条 */}
      {dragMode === 'folder' && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            background: 'rgba(88,164,246,0.95)',
            color: '#fff',
            textAlign: 'center',
            padding: '8px 0',
            fontSize: 14,
            zIndex: 100,
            cursor: 'pointer',
            boxShadow: '0 2px 12px rgba(0,0,0,0.3)',
          }}
          onClick={() => setDragMode('sort')}
        >
          整理文件夹模式 — 拖动合并 · 点击退出
        </div>
      )}

      {/* 右键菜单 */}
      {contextMenu && (
        <>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 99 }}
            onClick={() => setContextMenu(null)}
          />
          <div style={{
            position: 'fixed',
            left: Math.min(contextMenu.x, window.innerWidth - 158),
            top: Math.min(contextMenu.y, window.innerHeight - 100),
            background: 'rgba(30,30,30,0.95)',
            backdropFilter: 'blur(12px)',
            borderRadius: 8,
            padding: '4px 0',
            minWidth: 140,
            zIndex: 100,
            boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
          }}>
            <div
              style={{
                padding: '8px 16px',
                fontSize: 13,
                color: '#fff',
                cursor: 'pointer',
                borderRadius: 6,
                margin: '2px 4px',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(88,164,246,0.3)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              onClick={() => { setAddOpen(true); setContextMenu(null) }}
            >
              添加网站
            </div>
            {settings.background.type === 'bing' && settings.background.bingUrl && (
              <div
                style={{
                  padding: '8px 16px',
                  fontSize: 13,
                  color: '#fff',
                  cursor: 'pointer',
                  borderRadius: 6,
                  margin: '2px 4px',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(88,164,246,0.3)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                onClick={() => {
                  const url = settings.background.bingUrl
                  setContextMenu(null)
                  const result = collectWallpaper(url)
                  if (result.success) Toast.success('已收藏')
                  else if (result.error === 'max') Toast.warning('最多收藏 5 个，请先删除一个')
                  else if (result.error === 'dup') Toast.info('已收藏过这张壁纸')
                }}
              >
                收藏壁纸
              </div>
            )}
            <div
              style={{
                padding: '8px 16px',
                fontSize: 13,
                color: '#fff',
                cursor: 'pointer',
                borderRadius: 6,
                margin: '2px 4px',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(88,164,246,0.3)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              onClick={() => { setDragMode('folder'); setContextMenu(null) }}
            >
              整理文件夹
            </div>
          </div>
        </>
      )}

      <AddModal
        open={addOpen}
        editSite={editSite}
        defaultValues={addDefaults}
        onClose={() => { setAddOpen(false); setEditSite(null); setAddDefaults(null) }}
        onAdd={handleAddSite}
        onUpdate={handleUpdateSite}
      />

      <FolderModal
        open={!!folderOpen}
        folder={folderOpen}
        allSites={allSites}
        getSiteIcon={getSiteIcon}
        iconSize={iconSize}
        onClose={() => setFolderOpen(null)}
        onUpdateFolder={handleUpdateFolder}
        onRemoveFromFolder={handleRemoveFromFolder}
        onEditSite={handleEditSite}
        onDeleteSite={handleDeleteSite}
      />

      <SettingsDrawer
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        updateBackground={updateBackground}
        updateLayout={updateLayout}
        onImportBookmarks={addSites}
        onRefresh={onRefresh}
        onBatchAddOpen={() => setBatchAddOpen(true)}
        removeCollectedWallpaper={removeCollectedWallpaper}
        collectedList={collectedList}
      />

      <BatchAddModal
        open={batchAddOpen}
        onClose={() => setBatchAddOpen(false)}
        onAdd={(siteData) => addSite(siteData)}
      />

      <Modal
        visible={!!renameFolder}
        title="重命名文件夹"
        onCancel={() => setRenameFolder(null)}
        onOk={handleRenameOk}
        okText="确定"
        cancelText="取消"
        width={320}
        destroyOnClose
      >
        <Input
          value={renameValue}
          onChange={v => setRenameValue(v)}
          onEnterPress={handleRenameOk}
          placeholder="文件夹名称"
          autofocus
        />
      </Modal>
    </div>
  )
}
