import { app, BrowserWindow, ipcMain, session } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import started from 'electron-squirrel-startup';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

// ---------------------------------------------------------------------------
// Simple persistent settings store (JSON in userData). No extra dependency.
// ---------------------------------------------------------------------------
const SETTINGS_PATH = () => path.join(app.getPath('userData'), 'refly-settings.json');

// A working API key ships as the default so the app runs the moment it is
// installed. Users can override it from the in-app Settings panel.
const DEFAULT_API_KEY =
  'dct_refly-flow_PhvYapXsBdiuPXzOLESNzfRfhqAAGiMBhtXivFDqIzbRHdAmpAdDVstZdsAxpKWe';

function readSettings() {
  try {
    const raw = fs.readFileSync(SETTINGS_PATH(), 'utf-8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeSettings(next) {
  try {
    fs.writeFileSync(SETTINGS_PATH(), JSON.stringify(next, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Failed to write settings:', err);
    return false;
  }
}

let mainWindow = null;

const createWindow = () => {
  const iconPath = path.join(__dirname, '../assets/icon.png');
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 940,
    minHeight: 640,
    backgroundColor: '#0b0d12',
    title: 'Refly Flow — Live Face Swapper',
    autoHideMenuBar: true,
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Auto-grant camera / microphone so getUserMedia works without a prompt loop.
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    if (permission === 'media') return callback(true);
    callback(false);
  });
  session.defaultSession.setPermissionCheckHandler(() => true);

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }
};

// ---------------------------------------------------------------------------
// IPC: settings + API key
// ---------------------------------------------------------------------------
ipcMain.handle('settings:get', () => {
  const s = readSettings();
  return {
    apiKey: s.apiKey || DEFAULT_API_KEY,
    usingDefaultKey: !s.apiKey,
    lastPrompt: s.lastPrompt || '',
    model: s.model || 'lucy-latest',
  };
});

ipcMain.handle('settings:set', (_evt, patch) => {
  const next = { ...readSettings(), ...patch };
  // An empty apiKey means "fall back to the bundled default".
  if (patch && patch.apiKey === '') delete next.apiKey;
  return writeSettings(next);
});

// Toggle the menu bar for a cleaner OBS window-capture surface.
ipcMain.handle('window:setOutputMode', (_evt, enabled) => {
  if (!mainWindow) return false;
  mainWindow.setMenuBarVisibility(!enabled);
  return true;
});

app.whenReady().then(() => {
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
