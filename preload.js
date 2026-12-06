const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pet', {
  hover: (over) => ipcRenderer.send('hover', over),
  menu: () => ipcRenderer.send('menu'),
  focusState: (f) => ipcRenderer.send('focus-state', f),
  noteFired: (id) => ipcRenderer.send('note-fired', id),
  noteDone: (id) => ipcRenderer.send('note-done', id),
  on: (ch, fn) => ipcRenderer.on(ch, (_e, d) => fn(d)),
});
