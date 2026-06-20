import { useMemo } from 'react'

const BING_URL = 'https://bingw.jasonzeng.dev/?index=random'

export default function Background ({ settings }) {
  const { background } = settings

  const bgStyle = useMemo(() => {
    const style = {
      position: 'fixed',
      inset: 0,
      zIndex: 0,
    }

    switch (background.type) {
      case 'bing':
        style.backgroundImage = `url(${BING_URL})`
        style.backgroundSize = 'cover'
        style.backgroundPosition = 'center'
        break
      case 'unsplash':
        style.backgroundImage = `url(https://picsum.photos/1920/1080?random=${Date.now()})`
        style.backgroundSize = 'cover'
        style.backgroundPosition = 'center'
        break
      case 'local':
        style.backgroundImage = `url(${background.value})`
        style.backgroundSize = 'cover'
        style.backgroundPosition = 'center'
        break
      case 'solid':
        style.backgroundColor = background.value
        break
      case 'gradient': {
        const dir = background.direction ?? 90
        style.background = `linear-gradient(${dir}deg, ${background.value})`
        break
      }
      default: {
        const dir = background.direction ?? 90
        style.background = `linear-gradient(${dir}deg, ${background.value})`
      }
    }

    return style
  }, [background.type, background.value, background.direction])

  const blurStyle = useMemo(() => ({
    position: 'absolute',
    inset: 0,
    backdropFilter: `blur(${background.blur}px)`,
    WebkitBackdropFilter: `blur(${background.blur}px)`,
  }), [background.blur])

  const darknessStyle = useMemo(() => ({
    position: 'absolute',
    inset: 0,
    backgroundColor: `rgba(0, 0, 0, ${background.darkness / 100})`,
  }), [background.darkness])

  return (
    <div style={bgStyle}>
      {background.blur > 0 && <div style={blurStyle} />}
      {background.darkness > 0 && <div style={darknessStyle} />}
    </div>
  )
}
