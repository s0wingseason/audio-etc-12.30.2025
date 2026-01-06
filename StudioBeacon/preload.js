const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('studioBeacon', {
    // Settings
    getSettings: () => ipcRenderer.invoke('get-settings'),
    saveSettings: (settings) => ipcRenderer.send('save-settings', settings),

    // Monitors
    getMonitors: () => ipcRenderer.invoke('get-monitors'),
    changeMonitor: (monitorId) => ipcRenderer.send('change-monitor', monitorId),

    // State
    getState: () => ipcRenderer.invoke('get-state'),
    setManualStatus: (status) => ipcRenderer.send('set-manual-status', status),
    setCustomMessage: (message) => ipcRenderer.send('set-custom-message', message),

    // Windows
    openSettings: () => ipcRenderer.send('open-settings'),

    // Window controls
    minimizeToTray: () => ipcRenderer.send('minimize-to-tray'),
    minimizeToTaskbar: () => ipcRenderer.send('minimize-to-taskbar'),
    toggleFullscreen: () => ipcRenderer.send('toggle-fullscreen'),
    quitApp: () => ipcRenderer.send('quit-app'),
    closeSettingsSave: () => ipcRenderer.send('close-settings-save'),
    closeSettingsCancel: () => ipcRenderer.send('close-settings-cancel'),

    // Dialogs
    showOpenDialog: () => ipcRenderer.invoke('show-open-dialog'),

    // Event listeners
    onSettingsUpdate: (callback) => {
        ipcRenderer.on('settings-update', (event, settings) => callback(settings));
    },
    onStateUpdate: (callback) => {
        ipcRenderer.on('state-update', (event, state) => callback(state));
    },
    onMonitorsList: (callback) => {
        ipcRenderer.on('monitors-list', (event, monitors) => callback(monitors));
    }
});
