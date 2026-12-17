const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('rhemaverseDesktop', {
  isDesktop: true,
  getVersion: () => ipcRenderer.invoke('rv-get-version'),
  getUpdateState: () => ipcRenderer.invoke('rv-get-update-state'),
  checkForUpdates: () => ipcRenderer.invoke('rv-check-updates'),
  installUpdate: () => ipcRenderer.invoke('rv-install-update'),
  openMediaFolder: () => ipcRenderer.invoke('rv-open-media-folder'),
  quitApp: () => ipcRenderer.invoke('rv-quit-app'),
  onUpdateState: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('rv-update-state', listener);
    return () => {
      ipcRenderer.removeListener('rv-update-state', listener);
    };
  }
});
