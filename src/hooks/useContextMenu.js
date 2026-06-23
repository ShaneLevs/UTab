import { useState, useRef, useEffect, useCallback } from 'react'

const MENU_WIDTH = 160
const MENU_HEIGHT = 80
const PADDING = 8

/**
 * 右键菜单逻辑：点击外部关闭，自动检测边界
 */
export function useContextMenu () {
  const [menuPos, setMenuPos] = useState(null)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!menuPos) return
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuPos(null)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuPos])

  const openMenu = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    let x = e.clientX
    let y = e.clientY

    // 检测右边界
    if (x + MENU_WIDTH > window.innerWidth - PADDING) {
      x = window.innerWidth - MENU_WIDTH - PADDING
    }
    // 检测下边界
    if (y + MENU_HEIGHT > window.innerHeight - PADDING) {
      y = window.innerHeight - MENU_HEIGHT - PADDING
    }

    setMenuPos({ x, y })
  }, [])

  const closeMenu = useCallback(() => setMenuPos(null), [])

  return { menuPos, menuRef, openMenu, closeMenu }
}
