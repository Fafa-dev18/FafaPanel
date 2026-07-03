const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  onHardwareData: (callback) => {
    ipcRenderer.removeAllListeners('hardware-update');
    ipcRenderer.on('hardware-update', (_event, value) => callback(value));
  },
  runOptimization: (id, enabled) => ipcRenderer.invoke('run-optimization', id, enabled),
  onLogUpdate: (callback) => {
    ipcRenderer.removeAllListeners('log-update');
    ipcRenderer.on('log-update', (_event, value) => callback(value));
  },
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  closeWindow: () => ipcRenderer.send('window-close'),
});
