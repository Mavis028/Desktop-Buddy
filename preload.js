const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pet', {
  hover: (over) => ipcRenderer.send('hover', over),
  menu: () => ipcRenderer.send('menu'),
  on: (ch, fn) => ipcRenderer.on(ch, (_e, d) => fn(d)),
});
