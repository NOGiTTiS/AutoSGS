import { createChromeHandoffAdapter, createChromeStorageAdapter } from '../core/configStore'
import { AutoSGSFloatingPanel } from '../ui/floatingPanel'

interface AutoSGSWindow extends Window {
  __AUTOSGS_WEB__?: AutoSGSFloatingPanel
}

const win = window as AutoSGSWindow

if (win.__AUTOSGS_WEB__) {
  win.__AUTOSGS_WEB__.toggle()
} else {
  const panel = new AutoSGSFloatingPanel(
    createChromeStorageAdapter(),
    createChromeHandoffAdapter(),
  )
  win.__AUTOSGS_WEB__ = panel
  void panel.mount()
}
