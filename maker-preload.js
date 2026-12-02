const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('maker', {
  save: (character) => ipcRenderer.invoke('maker-save', character),
  mask: (tensor) => ipcRenderer.invoke('bg-mask', tensor),
});
