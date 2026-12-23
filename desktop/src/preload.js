const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nexoDesktop', {
  exportBackup: () => ipcRenderer.invoke('nexo:export-backup'),
  restoreBackup: () => ipcRenderer.invoke('nexo:restore-backup'),
  openDataFolder: () => ipcRenderer.invoke('nexo:open-data'),
  retry: () => ipcRenderer.invoke('nexo:retry'),
  updates: {
    state: () => ipcRenderer.invoke('nexo:updates'),
    check: () => ipcRenderer.invoke('nexo:updates-check'),
    setAutomatic: on => ipcRenderer.invoke('nexo:updates-automatic', on),
    install: () => ipcRenderer.invoke('nexo:updates-install'),
    onChange: listener => {
      const forward = (_event, state) => listener(state);
      ipcRenderer.on('nexo:updates', forward);
      return () => ipcRenderer.removeListener('nexo:updates', forward);
    },
  },
  onStatus: listener => { ipcRenderer.on('nexo:status', (_event, status) => listener(status)); },
});
