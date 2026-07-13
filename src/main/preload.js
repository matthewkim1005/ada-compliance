const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  startAudit: (config) => ipcRenderer.invoke('start-audit', config),
  stopAudit: () => ipcRenderer.invoke('stop-audit'),
  exportReport: (data) => ipcRenderer.invoke('export-report', data),

  onProgress: (callback) => {
    const handler = (_event, message) => callback(message);
    ipcRenderer.on('audit-progress', handler);
    return () => ipcRenderer.removeListener('audit-progress', handler);
  },

  onResult: (callback) => {
    const handler = (_event, result) => callback(result);
    ipcRenderer.on('audit-result', handler);
    return () => ipcRenderer.removeListener('audit-result', handler);
  },

  onComplete: (callback) => {
    const handler = () => callback();
    ipcRenderer.on('audit-complete', handler);
    return () => ipcRenderer.removeListener('audit-complete', handler);
  },
});
