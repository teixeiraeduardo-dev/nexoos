const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nexoDesktop', {
  exportBackup: () => ipcRenderer.invoke('nexo:export-backup'),
  restoreBackup: () => ipcRenderer.invoke('nexo:restore-backup'),
  openDataFolder: () => ipcRenderer.invoke('nexo:open-data'),
  retry: () => ipcRenderer.invoke('nexo:retry'),
  onStatus: listener => { ipcRenderer.on('nexo:status', (_event, status) => listener(status)); },
});
