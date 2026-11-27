const { contextBridge, ipcRenderer } = require('electron/renderer');

contextBridge.exposeInMainWorld('odometerAPI', {
  getSnapshot: () => ipcRenderer.invoke('odometer:getSnapshot'),
  cleanup: () => ipcRenderer.invoke('odometer:cleanup'),
  setPinned: (pinned) => ipcRenderer.invoke('window:setPinned', pinned),
  setOpacity: (opacity) => ipcRenderer.invoke('window:setOpacity', opacity)
});
