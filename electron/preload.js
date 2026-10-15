const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("pomoBridge", {
  state: s => ipcRenderer.send("state", s),
  toggle: () => ipcRenderer.send("toggle"),
  showMain: () => ipcRenderer.send("show-main"),
  overlayOpacity: v => ipcRenderer.send("overlay-opacity", v),
  overlayEnabled: v => ipcRenderer.send("overlay-enabled", v),
  onOpacity: cb => ipcRenderer.on("opacity", (_e, v) => cb(v)),
  onToggle: cb => ipcRenderer.on("toggle", cb),
  onState: cb => ipcRenderer.on("state", (_e, s) => cb(s)),
});
