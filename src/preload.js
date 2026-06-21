// Preload: expose a small, safe API surface to the renderer via contextBridge.
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('refly', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (patch) => ipcRenderer.invoke('settings:set', patch),
  setOutputMode: (enabled) => ipcRenderer.invoke('window:setOutputMode', enabled),
});
