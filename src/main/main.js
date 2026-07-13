const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { runAudit } = require('./auditor');
const { exportReport } = require('./reportExporter');

let mainWindow = null;
let currentAudit = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: 'Compliance Checker',
    backgroundColor: '#0f172a',
  });

  const rendererPath = path.join(__dirname, '..', '..', 'dist', 'renderer', 'index.html');
  mainWindow.loadFile(rendererPath);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle('start-audit', async (event, config) => {
  if (currentAudit) {
    return { error: 'An audit is already running' };
  }

  const sendProgress = (message) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('audit-progress', message);
    }
  };

  const sendResult = (result) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('audit-result', result);
    }
  };

  const abortController = new AbortController();
  currentAudit = abortController;

  try {
    sendProgress('Starting audit...');
    await runAudit(config, sendProgress, sendResult, abortController.signal);
    sendProgress('Audit complete.');
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('audit-complete');
    }
    return { success: true };
  } catch (err) {
    if (err.name === 'AbortError') {
      sendProgress('Audit stopped by user.');
    } else {
      sendProgress(`Error: ${err.message}`);
    }
    return { error: err.message };
  } finally {
    currentAudit = null;
  }
});

ipcMain.handle('stop-audit', async () => {
  if (currentAudit) {
    currentAudit.abort();
    currentAudit = null;
    return { success: true };
  }
  return { error: 'No audit running' };
});

ipcMain.handle('export-report', async (event, { results, format }) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Report',
    defaultPath: `compliance-report.${format}`,
    filters: format === 'html'
      ? [{ name: 'HTML Files', extensions: ['html'] }]
      : [{ name: 'JSON Files', extensions: ['json'] }],
  });

  if (canceled || !filePath) return { canceled: true };

  try {
    const content = exportReport(results, format);
    fs.writeFileSync(filePath, content, 'utf-8');
    return { success: true, filePath };
  } catch (err) {
    return { error: err.message };
  }
});
