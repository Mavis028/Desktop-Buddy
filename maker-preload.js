const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('maker', {
  save: (character, editId) => ipcRenderer.invoke('maker-save', character, editId),
  getEditing: () => ipcRenderer.invoke('maker-get'),
  mask: (tensor) => ipcRenderer.invoke('bg-mask', tensor),
});
