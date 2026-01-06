const { app, BrowserWindow, screen, ipcMain, Menu, Tray } = require('electron');
const path = require('path');
const WebSocket = require('ws');
const fs = require('fs');
const os = require('os');


// Configuration paths
const CONFIG_DIR = path.join(app.getPath('userData'), 'config');
const CONFIG_FILE = path.join(CONFIG_DIR, 'settings.json');

let mainWindow = null;
let settingsWindow = null;
let tray = null;
let wss = null;
let currentState = {
    transport: 'stopped',
    projectName: 'No Project',
    timecode: '00:00:00:00',
    barsBeats: '1.1.0',
    regionName: '',
    tempo: 120,
    timeSignature: '4/4',
    manualStatus: null,
    customMessage: ''
};

// Default settings
const defaultSettings = {
    display: {
        selectedMonitor: 0,
        fullscreen: true,
        alwaysOnTop: true
    },
    theme: {
        preset: 'newfront-dark',
        background: '#0d0d12',
        accentPrimary: '#FF4D6D',
        accentSecondary: '#4DEDAB',
        textPrimary: '#FFFFFF',
        textSecondary: '#8B8BA3'
    },
    typography: {
        fontFamily: 'Inter',
        statusSize: 140,
        metadataSize: 28,
        fontWeight: 600
    },
    effects: {
        glowIntensity: 0.8,
        animationSpeed: 1.0,
        particlesEnabled: true
    },
    visibility: {
        timecode: true,
        barsBeats: true,
        projectName: true,
        regionName: true,
        tempo: false,
        dateTime: true,
        sessionTimer: true
    },
    studio: {
        name: 'Falcon Studios',
        phone: '',
        website: '',
        email: '',
        logoPath: '',
        logoAlignment: 'bottom-right',
        logoOpacity: 0.5,
        engineer: ''
    },
    network: {
        port: 9999
    }
};

let settings = { ...defaultSettings };

// Load settings from file
function loadSettings() {
    try {
        if (!fs.existsSync(CONFIG_DIR)) {
            fs.mkdirSync(CONFIG_DIR, { recursive: true });
        }
        if (fs.existsSync(CONFIG_FILE)) {
            const data = fs.readFileSync(CONFIG_FILE, 'utf-8');
            settings = { ...defaultSettings, ...JSON.parse(data) };
        } else {
            saveSettings();
        }
    } catch (err) {
        console.error('Error loading settings:', err);
        settings = { ...defaultSettings };
    }
}

// Save settings to file
function saveSettings() {
    try {
        if (!fs.existsSync(CONFIG_DIR)) {
            fs.mkdirSync(CONFIG_DIR, { recursive: true });
        }
        fs.writeFileSync(CONFIG_FILE, JSON.stringify(settings, null, 2));
    } catch (err) {
        console.error('Error saving settings:', err);
    }
}

// Get available monitors
function getMonitors() {
    return screen.getAllDisplays().map((display, index) => ({
        id: index,
        label: `Monitor ${index + 1} (${display.size.width}x${display.size.height})`,
        bounds: display.bounds,
        primary: display.id === screen.getPrimaryDisplay().id
    }));
}

// Create main display window
function createMainWindow() {
    const monitors = getMonitors();
    const selectedMonitor = monitors[settings.display.selectedMonitor] || monitors[0];

    mainWindow = new BrowserWindow({
        x: selectedMonitor.bounds.x,
        y: selectedMonitor.bounds.y,
        width: selectedMonitor.bounds.width,
        height: selectedMonitor.bounds.height,
        fullscreen: settings.display.fullscreen,
        alwaysOnTop: settings.display.alwaysOnTop,
        frame: false,
        transparent: false,
        backgroundColor: settings.theme.background,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile(path.join(__dirname, 'src', 'display', 'index.html'));

    // Send initial state and settings
    mainWindow.webContents.on('did-finish-load', () => {
        if (mainWindow && mainWindow.webContents) {
            mainWindow.webContents.send('settings-update', settings);
            mainWindow.webContents.send('state-update', currentState);
        }
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// Create settings window
function createSettingsWindow() {
    if (settingsWindow) {
        settingsWindow.focus();
        return;
    }

    settingsWindow = new BrowserWindow({
        width: 600,
        height: 700,
        resizable: false,
        frame: true,
        backgroundColor: '#1a1a2e',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    settingsWindow.loadFile(path.join(__dirname, 'src', 'settings', 'settings.html'));

    settingsWindow.webContents.on('did-finish-load', () => {
        if (settingsWindow && settingsWindow.webContents) {
            settingsWindow.webContents.send('settings-update', settings);
            settingsWindow.webContents.send('monitors-list', getMonitors());
        }
    });

    settingsWindow.on('closed', () => {
        settingsWindow = null;
    });
}

// Create system tray
function createTray() {
    // Using a simple icon path - will create a placeholder
    tray = new Tray(path.join(__dirname, 'assets', 'tray-icon.png'));

    const contextMenu = Menu.buildFromTemplate([
        { label: 'Show Display', click: () => mainWindow?.show() },
        { label: 'Settings', click: createSettingsWindow },
        { type: 'separator' },
        {
            label: 'Set Status', submenu: [
                { label: 'Clear Status', click: () => setManualStatus(null) },
                { type: 'separator' },
                { label: '📞 On a Call', click: () => setManualStatus('oncall') },
                { label: '🚶 Away / Break', click: () => setManualStatus('away') },
                { label: '🎧 Monitoring', click: () => setManualStatus('monitoring') },
                { label: '🎤 Talent Ready', click: () => setManualStatus('talentready') },
                { label: '⏰ Session Ending', click: () => setManualStatus('sessionending') }
            ]
        },
        { type: 'separator' },
        { label: 'Quit', click: () => app.quit() }
    ]);

    tray.setToolTip('StudioBeacon');
    tray.setContextMenu(contextMenu);

    tray.on('double-click', () => {
        mainWindow?.show();
    });
}

// Set manual status override
function setManualStatus(status) {
    currentState.manualStatus = status;
    broadcastState();
}

// Broadcast state to all windows
function broadcastState() {
    if (mainWindow && mainWindow.webContents) {
        mainWindow.webContents.send('state-update', currentState);
    }
}

// Start WebSocket server
function startWebSocketServer() {
    const port = settings.network.port;

    wss = new WebSocket.Server({ port });

    console.log(`WebSocket server started on port ${port}`);

    wss.on('connection', (ws) => {
        console.log('VST plugin connected');

        // Send current settings to VST
        ws.send(JSON.stringify({ type: 'connected', settings }));

        ws.on('message', (data) => {
            try {
                const message = JSON.parse(data.toString());
                handleVSTMessage(message);
            } catch (err) {
                console.error('Error parsing message:', err);
            }
        });

        ws.on('close', () => {
            console.log('VST plugin disconnected');
        });
    });

    wss.on('error', (err) => {
        console.error('WebSocket server error:', err);
    });
}

// File-based state monitoring (Fallback for missing Sockets)
function startFileWatcher() {
    // Path to temp file: %TEMP%/StudioBeacon/live_state.json
    const tempDir = path.join(os.tmpdir(), 'StudioBeacon');
    const stateFile = path.join(tempDir, 'live_state.json');

    console.log(`Monitoring state file: ${stateFile}`);

    // Poll every 100ms (watching is unreliable on some network shares/temp folders)
    setInterval(() => {
        if (fs.existsSync(stateFile)) {
            try {
                const data = fs.readFileSync(stateFile, 'utf-8');
                if (!data) return;

                const message = JSON.parse(data);

                // Only act if data changed (simple check)
                // In a real app we'd deep compare, but here we just update
                handleVSTMessage(message);
            } catch (err) {
                // Ignore read errors (race conditions)
            }
        }
    }, 100);
}

// Handle messages from VST plugin
function handleVSTMessage(message) {
    switch (message.type) {
        case 'transport':
            currentState.transport = message.state; // recording, playing, paused, stopped
            break;
        case 'metadata':
            Object.assign(currentState, message.data);
            break;
        case 'full-state':
            Object.assign(currentState, message.state);
            break;
    }
    broadcastState();
}

// IPC Handlers
ipcMain.handle('get-settings', () => settings);
ipcMain.handle('get-monitors', () => getMonitors());
ipcMain.handle('get-state', () => currentState);
ipcMain.handle('show-open-dialog', async () => {
    const { dialog } = require('electron');
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openFile'],
        filters: [
            { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'svg', 'webp'] }
        ]
    });
    return result;
});

ipcMain.on('save-settings', (event, newSettings) => {
    settings = { ...settings, ...newSettings };
    saveSettings();

    // Apply settings to main window
    if (mainWindow) {
        mainWindow.webContents.send('settings-update', settings);
    }
});

ipcMain.on('set-manual-status', (event, status) => {
    setManualStatus(status);
});

ipcMain.on('set-custom-message', (event, message) => {
    currentState.customMessage = message;
    currentState.manualStatus = message ? 'custom' : null;
    broadcastState();
});

ipcMain.on('open-settings', () => {
    createSettingsWindow();
});

ipcMain.on('change-monitor', (event, monitorId) => {
    settings.display.selectedMonitor = monitorId;
    saveSettings();

    // Recreate main window on new monitor
    if (mainWindow) {
        mainWindow.close();
        createMainWindow();
    }
});

// Window control IPC handlers
ipcMain.on('minimize-to-tray', () => {
    if (mainWindow) {
        mainWindow.hide();
    }
});

ipcMain.on('minimize-to-taskbar', () => {
    if (mainWindow) {
        mainWindow.minimize();
    }
});

ipcMain.on('toggle-fullscreen', () => {
    if (mainWindow) {
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
});

ipcMain.on('quit-app', () => {
    app.quit();
});

ipcMain.on('close-settings-save', () => {
    if (settingsWindow) {
        settingsWindow.close();
    }
});

ipcMain.on('close-settings-cancel', () => {
    // Reload settings from disk (discard changes)
    loadSettings();
    if (settingsWindow) {
        settingsWindow.close();
    }
});

// App lifecycle
app.whenReady().then(() => {
    loadSettings();
    createMainWindow();
    createTray();
    startWebSocketServer();
    startFileWatcher();
});

app.on('window-all-closed', () => {
    // Keep running in tray on Windows
    if (process.platform !== 'darwin') {
        // Don't quit, keep in tray
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
    }
});

app.on('before-quit', () => {
    if (wss) {
        wss.close();
    }
});
