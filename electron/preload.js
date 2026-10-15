const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("pomoBridge", {
  state: s => ipcRenderer.send("state", s),
  toggle: () => ipcRenderer.send("toggle"),
  loadData: () => ipcRenderer.sendSync("data-load"),
  saveData: (d, sync) => sync ? ipcRenderer.sendSync("data-save", d) : ipcRenderer.send("data-save", d),
  sessionActive: m => ipcRenderer.send("session-active", m),
  skip: () => ipcRenderer.send("skip"),
  showMain: () => ipcRenderer.send("show-main"),
  overlayOpacity: v => ipcRenderer.send("overlay-opacity", v),
  overlayProtect: v => ipcRenderer.send("overlay-protect", v),
  overlayEnabled: v => ipcRenderer.send("overlay-enabled", v),
  onOpacity: cb => ipcRenderer.on("opacity", (_e, v) => cb(v)),
  onToggle: cb => ipcRenderer.on("toggle", cb),
  onSkip: cb => ipcRenderer.on("skip", cb),
  onState: cb => ipcRenderer.on("state", (_e, s) => cb(s)),
});
