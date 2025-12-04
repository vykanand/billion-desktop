const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const ModuleManager = require('./modules/ModuleManager');
const OnlineService = require('./services/OnlineService');
const OfflineService = require('./services/OfflineService');
const SyncService = require('./services/SyncService');
const WebServerService = require('./services/WebServerService');

let mainWindow;
let moduleManager;
let onlineService;
let offlineService;
let syncService;
let webServerService;

const DATA_DIR = path.join(app.getPath('userData'), 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

// Ensure data directory exists
if (!fsSync.existsSync(DATA_DIR)) {
  fsSync.mkdirSync(DATA_DIR, { recursive: true });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  
  // Open DevTools in development
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(() => {
  // Initialize services
  moduleManager = new ModuleManager(DATA_DIR);
  onlineService = new OnlineService();
  offlineService = new OfflineService(DATA_DIR);
  syncService = new SyncService(onlineService, offlineService);
  webServerService = new WebServerService(moduleManager, onlineService, offlineService, syncService);

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers

// Module Management
ipcMain.handle('get-modules', async () => {
  return await moduleManager.getAllModules();
});

ipcMain.handle('create-module', async (event, moduleData) => {
  return await moduleManager.createModule(moduleData);
});

ipcMain.handle('update-module', async (event, moduleId, moduleData) => {
  return await moduleManager.updateModule(moduleId, moduleData);
});

ipcMain.handle('delete-module', async (event, moduleId) => {
  return await moduleManager.deleteModule(moduleId);
});

ipcMain.handle('get-module', async (event, moduleId) => {
  return await moduleManager.getModule(moduleId);
});

// Online Operations
ipcMain.handle('fetch-api-metadata', async (event, apiUrl, headers) => {
  return await onlineService.fetchMetadata(apiUrl, headers);
});

ipcMain.handle('online-fetch-data', async (event, moduleId) => {
  const module = await moduleManager.getModule(moduleId);
  return await onlineService.fetchData(module);
});

// Paginated fetch for online data (fetch all then slice as a fallback)
ipcMain.handle('online-fetch-records', async (event, moduleId, offset = 0, limit = 100) => {
  const module = await moduleManager.getModule(moduleId);
  const result = await onlineService.fetchData(module);
  if (!result || !result.success) return result;
  const all = result.data || [];
  const total = all.length;
  const page = all.slice(offset, offset + limit);
  return { success: true, data: page, total };
});

ipcMain.handle('online-create-record', async (event, moduleId, data) => {
  const module = await moduleManager.getModule(moduleId);
  return await onlineService.createRecord(module, data);
});

ipcMain.handle('online-update-record', async (event, moduleId, recordId, data) => {
  const module = await moduleManager.getModule(moduleId);
  return await onlineService.updateRecord(module, recordId, data);
});

ipcMain.handle('online-delete-record', async (event, moduleId, recordId) => {
  const module = await moduleManager.getModule(moduleId);
  return await onlineService.deleteRecord(module, recordId);
});

// Offline Operations
ipcMain.handle('offline-fetch-data', async (event, moduleId) => {
  const module = await moduleManager.getModule(moduleId);
  return await offlineService.fetchData(module);
});

// Paginated fetch for offline data
ipcMain.handle('offline-fetch-records', async (event, moduleId, offset = 0, limit = 100) => {
  const module = await moduleManager.getModule(moduleId);
  return await offlineService.fetchRecords(module, offset, limit);
});

ipcMain.handle('offline-create-record', async (event, moduleId, data) => {
  const module = await moduleManager.getModule(moduleId);
  return await offlineService.createRecord(module, data);
});

ipcMain.handle('offline-update-record', async (event, moduleId, recordId, data) => {
  const module = await moduleManager.getModule(moduleId);
  return await offlineService.updateRecord(module, recordId, data);
});

ipcMain.handle('offline-delete-record', async (event, moduleId, recordId) => {
  const module = await moduleManager.getModule(moduleId);
  return await offlineService.deleteRecord(module, recordId);
});

ipcMain.handle('offline-add-field', async (event, moduleId, fieldName, fieldType) => {
  const module = await moduleManager.getModule(moduleId);
  const result = await offlineService.addField(module, fieldName, fieldType);
  // Persist updated module config back to modules.json
  if (result && result.success) {
    try {
      await moduleManager.updateModule(moduleId, module);
    } catch (err) {
      console.error('Failed to persist module after addField:', err);
      // still return the original result but include a warning
      return { success: true, field: result.field, warning: 'Field added but failed to persist module config' };
    }
  }

  return result;
});

// Sync Operations
ipcMain.handle('get-sync-mappings', async (event, sourceModuleId, targetModuleId) => {
  return await syncService.detectMappings(sourceModuleId, targetModuleId, moduleManager);
});

ipcMain.handle('save-sync-config', async (event, syncConfig) => {
  return await syncService.saveSyncConfig(syncConfig);
});

ipcMain.handle('get-sync-configs', async () => {
  return await syncService.getSyncConfigs();
});

ipcMain.handle('execute-sync', async (event, syncConfigId) => {
  return await syncService.executeSync(syncConfigId, moduleManager);
});

ipcMain.handle('get-sync-status', async (event, syncConfigId) => {
  return await syncService.getSyncStatus(syncConfigId);
});

// Utility
ipcMain.handle('get-data-dir', () => {
  return DATA_DIR;
});

// Web Server Operations
ipcMain.handle('start-web-server', async (event, displayAddress) => {
  // Allow optional displayAddress (selected by user) which will be used for URL/QR generation
  if (displayAddress) webServerService.displayAddress = displayAddress;
  return await webServerService.startServer();
});

ipcMain.handle('stop-web-server', async () => {
  return await webServerService.stopServer();
});

ipcMain.handle('get-server-status', async () => {
  return await webServerService.getServerStatus();
});

// Regenerate server info (URL/QR) using a selected display address without restarting
ipcMain.handle('regenerate-server-info', async (event, displayAddress) => {
  try {
    if (displayAddress) webServerService.displayAddress = displayAddress;
    const status = await webServerService.getServerStatus();
    return status;
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('get-local-ips', async () => {
  try {
    return { success: true, ips: webServerService.getLocalIPAddresses() };
  } catch (err) {
    return { success: false, error: err.message };
  }
});
