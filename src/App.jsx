import { useEffect, useState, useCallback } from 'react'
import { ThemeProvider } from '@lobehub/ui'
import Desktop from './components/Desktop'
import { useConfig } from './hooks/useConfig'
import { getDomainFromUrl } from './utils/favicon'

function extractUrl (text) {
  if (!text) return ''
  const m = text.match(/https?:\/\/[^\s]+/)
  return m ? m[0] : ''
}

export default function App () {
  const config = useConfig()
  const [pluginAction, setPluginAction] = useState(null)

  useEffect(() => {
    window.utools.onPluginEnter(({ code, payload, type }) => {
      if (code === 'add-bookmark') {
        let url = ''
        if (type === 'over') url = payload
        else if (type === 'regex' && payload) url = payload
        else if (payload?.text) url = extractUrl(payload.text)
        if (url) setPluginAction({ url, name: getDomainFromUrl(url) })
      }
      if (code === 'add-browser-tab') {
        try {
          const url = window.utools.readCurrentBrowserUrl()
          if (url) setPluginAction({ url, name: getDomainFromUrl(url) })
        } catch (e) {
          console.error('获取浏览器 URL 失败:', e)
        }
      }
    })
  }, [])

  const handlePluginActionDone = useCallback(() => setPluginAction(null), [])

  if (config.loading || !config.settings) return null

  return (
    <ThemeProvider>
      <Desktop
        desktopItems={config.desktopItems}
        allSites={config.allSites}
        settings={config.settings}
        addSite={config.addSite}
        updateSite={config.updateSite}
        deleteSite={config.deleteSite}
        addFolder={config.addFolder}
        updateFolder={config.updateFolder}
        deleteFolder={config.deleteFolder}
        moveSiteToFolder={config.moveSiteToFolder}
        removeSiteFromFolder={config.removeSiteFromFolder}
        createFolderFromSites={config.createFolderFromSites}
        updateBackground={config.updateBackground}
        updateLayout={config.updateLayout}
        updateOrder={config.updateOrder}
        pluginAction={pluginAction}
        onPluginActionDone={handlePluginActionDone}
      />
    </ThemeProvider>
  )
}
