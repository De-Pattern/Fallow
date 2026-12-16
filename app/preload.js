// the one thing the page may ask of the program: a picture of its own window, written to the downloads folder
const { contextBridge, ipcRenderer } = require('electron'); contextBridge.exposeInMainWorld('fallowApp', { shot: name => ipcRenderer.invoke('shot', String(name || '')) });
