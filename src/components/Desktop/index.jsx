import { useState, useEffect, useCallback, useMemo } from 'react'
import { ActionIcon, Modal, Input } from '@lobehub/ui'
import { Settings } from 'lucide-react'
import { DndContext, DragOverlay, PointerSensor, MouseSensor, TouchSensor } from '@dnd-kit/core'
import { SortableContext, rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import Background from './Background'
import ClockHeader from './ClockHeader'
import SiteItem from './SiteItem'
import FolderItem from './FolderItem'
import AddButton from './AddButton'
import SearchBar from '../SearchBar'
import AddModal from '../AddModal'
import FolderModal from '../FolderDrawer'
import SettingsDrawer from '../SettingsDrawer'
import { loadLogo } from '../../utils/storage'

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

function getSiteIcon (site) {
  if (site.logoRef) {
    return loadLogo(site.logoRef) || null
  }
  return site.icon || null
}

export default function Desktop ({
  desktopItems, allSites, settings,
  addSite, updateSite, deleteSite,
  addFolder, updateFolder, deleteFolder,
  moveSiteToFolder, removeSiteFromFolder, createFolderFromSites,
  updateBackground, updateLayout, updateOrder,
  pluginAction, onPluginActionDone,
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

  useEffect(() => {
    if (pluginAction) {
      setEditSite(null)
      setAddDefaults({ url: pluginAction.url, name: pluginAction.name || '', icon: '', autoFetch: true })
      setAddOpen(true)
      onPluginActionDone?.()
    }
  }, [pluginAction, onPluginActionDone])

  // Tab 键聚焦搜索框
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== 'Tab') return
      // 有弹窗打开时不拦截
      if (addOpen || folderOpen || settingsOpen || renameFolder) return
      // 已聚焦在输入框时不拦截
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      e.preventDefault()
      const input = document.querySelector('[data-search-input]')
      if (input) input.focus()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [addOpen, folderOpen, settingsOpen, renameFolder])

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

    // site + site → 创建文件夹
    if (activeItem.type === 'site' && overItem.type === 'site') {
      createFolderFromSites(overItem.id, activeItem.id)
      return
    }

    // site + folder → 加入文件夹
    if (activeItem.type === 'site' && overItem.type === 'folder') {
      moveSiteToFolder(activeItem.id, overItem.id)
      return
    }

    // 同类排序
    const oldIndex = desktopItems.findIndex(i => i.id === active.id)
    const newIndex = desktopItems.findIndex(i => i.id === over.id)
    if (oldIndex === newIndex) return

    const newItems = [...desktopItems]
    const [moved] = newItems.splice(oldIndex, 1)
    newItems.splice(newIndex, 0, moved)
    // 更新 order（创建新对象避免修改 state）
    const ordered = newItems.map((item, i) => ({ ...item, order: i }))
    updateOrder(ordered)
  }, [desktopItems, createFolderFromSites, moveSiteToFolder, updateOrder])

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
    <div style={{ position: 'relative', minHeight: '100vh', overflow: 'hidden' }}>
      <Background settings={settings} />

      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div style={{
          position: 'relative',
          zIndex: 1,
          padding: '0 40px 24px',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
        }}>
          <ClockHeader />
          <SearchBar />

          <SortableContext items={sortableIds} strategy={rectSortingStrategy}>
            <div style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: `repeat(${maxColumns}, minmax(0, 1fr))`,
              gap: 8,
              justifyItems: 'center',
              alignContent: 'start',
              width: '100%',
            }}>
              {desktopItems.map(item => (
                <SortableItem key={item.id} id={item.id}>
                  {({ dragHandleProps }) => {
                    const isOver = overId === item.id && activeId !== item.id
                    const activeIsSite = activeId && desktopItems.find(i => i.id === activeId)?.type === 'site'
                    const willCreateFolder = isOver && activeIsSite && item.type === 'site'
                    return (
                    <div style={{
                      outline: isOver ? '2px solid rgba(88,164,246,0.6)' : 'none',
                      borderRadius: 16,
                      transition: 'outline 0.15s',
                      position: 'relative',
                    }}>
                      {willCreateFolder && (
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
                          合并为文件夹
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
                </SortableItem>
              ))}
              <AddButton iconSize={iconSize} onClick={() => { setEditSite(null); setAddDefaults(null); setAddOpen(true) }} />
            </div>
          </SortableContext>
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

      <div style={{ position: 'fixed', bottom: 16, right: 16, zIndex: 10 }}>
        <ActionIcon icon={Settings} size="large" glass onClick={() => setSettingsOpen(true)} title="设置" />
      </div>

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
      />

      <Modal
        open={!!renameFolder}
        title="重命名文件夹"
        onCancel={() => setRenameFolder(null)}
        onOk={handleRenameOk}
        okText="确定"
        cancelText="取消"
        width={320}
        destroyOnHidden
      >
        <Input
          value={renameValue}
          onChange={e => setRenameValue(e.target.value)}
          onPressEnter={handleRenameOk}
          placeholder="文件夹名称"
          autoFocus
        />
      </Modal>
    </div>
  )
}
