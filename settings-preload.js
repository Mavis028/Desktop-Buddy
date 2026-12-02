const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('prefs', {
  get: () => ipcRenderer.invoke('prefs-get'),
  save: (p) => ipcRenderer.invoke('prefs-save', p),
  test: () => ipcRenderer.send('prefs-test'),
});
