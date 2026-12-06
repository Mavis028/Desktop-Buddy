const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('notes', {
  list: () => ipcRenderer.invoke('notes-list'),
  add: (n) => ipcRenderer.invoke('notes-add', n),
  remove: (id) => ipcRenderer.invoke('notes-remove', id),
  onChange: (fn) => ipcRenderer.on('notes-changed', () => fn()),
});
