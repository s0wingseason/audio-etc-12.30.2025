/**
 * StudioBeacon - Display Logic
 * Handles state updates, UI rendering, keyboard controls, and particle effects
 */

// State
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

let settings = {};
let sessionStartTime = Date.now();

// DOM Elements
const elements = {
    statusIndicator: document.getElementById('statusIndicator'),
    statusText: document.getElementById('statusText'),
    statusSubtitle: document.getElementById('statusSubtitle'),
    projectName: document.getElementById('projectName'),
    timecode: document.getElementById('timecode'),
    barsBeats: document.getElementById('barsBeats'),
    regionName: document.getElementById('regionName'),
    tempo: document.getElementById('tempo'),
    studioName: document.getElementById('studioName'),
    sessionTimer: document.getElementById('sessionTimer'),
    datetime: document.getElementById('datetime'),
    particles: document.getElementById('particles'),
    metadataPanel: document.getElementById('metadataPanel'),
    settingsHint: document.getElementById('settingsHint'),
    // Visibility rows
    projectRow: document.getElementById('projectRow'),
    timecodeRow: document.getElementById('timecodeRow'),
    barsBeatsRow: document.getElementById('barsBeatsRow'),
    regionRow: document.getElementById('regionRow'),
    tempoRow: document.getElementById('tempoRow')
};

// Status configurations
const statusConfigs = {
    recording: {
        text: 'RECORDING',
        subtitle: 'Session in progress',
        class: 'recording'
    },
    playing: {
        text: 'PLAYBACK',
        subtitle: 'Reviewing take',
        class: 'playing'
    },
    comping: {
        text: 'COMPING',
        subtitle: 'Editing in progress',
        class: 'comping'
    },
    paused: {
        text: 'PAUSED',
        subtitle: 'Awaiting input',
        class: 'paused'
    },
    stopped: {
        text: 'STANDBY',
        subtitle: 'Awaiting session',
        class: 'stopped'
    },
    // Manual overrides
    oncall: {
        text: 'ON A CALL',
        subtitle: 'Do not disturb',
        class: 'oncall'
    },
    away: {
        text: 'AWAY',
        subtitle: 'Taking a break',
        class: 'away'
    },
    monitoring: {
        text: 'MONITORING',
        subtitle: 'Listening back',
        class: 'monitoring'
    },
    talentready: {
        text: 'TALENT READY',
        subtitle: 'Waiting for performer',
        class: 'talentready'
    },
    sessionending: {
        text: 'SESSION ENDING',
        subtitle: 'Wrapping up soon',
        class: 'sessionending'
    },
    custom: {
        text: 'CUSTOM',
        subtitle: '',
        class: 'custom'
    }
};

// Manual status key mappings
const manualStatusKeys = {
    '1': 'oncall',
    '2': 'away',
    '3': 'monitoring',
    '4': 'talentready',
    '5': 'sessionending',
    '6': null // Custom - prompts for text
};

/**
 * Initialize the display
 */
function init() {
    // Set up event listeners
    setupKeyboardControls();

    // Start timers
    startClockUpdates();
    startSessionTimer();

    // Initialize particle system
    initParticles();

    // Listen for state updates from main process
    window.studioBeacon.onStateUpdate((state) => {
        currentState = { ...currentState, ...state };
        updateDisplay();
    });

    // Listen for settings updates
    window.studioBeacon.onSettingsUpdate((newSettings) => {
        settings = newSettings;
        applySettings();
    });

    // Initial update
    updateDisplay();

    // Window Control Event Listeners
    const btnMinimizeTaskbar = document.getElementById('btn-minimize-taskbar');
    if (btnMinimizeTaskbar) {
        btnMinimizeTaskbar.addEventListener('click', () => {
            window.studioBeacon.minimizeToTaskbar();
        });
    }

    const btnMinimizeTray = document.getElementById('btn-minimize-tray');
    if (btnMinimizeTray) {
        btnMinimizeTray.addEventListener('click', () => {
            window.studioBeacon.minimizeToTray();
        });
    }

    const btnFullscreen = document.getElementById('btn-fullscreen');
    if (btnFullscreen) {
        btnFullscreen.addEventListener('click', () => {
            window.studioBeacon.toggleFullscreen();
        });
    }

    const btnSettings = document.getElementById('btn-settings');
    if (btnSettings) {
        btnSettings.addEventListener('click', () => {
            window.studioBeacon.openSettings();
        });
    }

    const btnQuit = document.getElementById('btn-quit');
    if (btnQuit) {
        btnQuit.addEventListener('click', () => {
            window.studioBeacon.quitApp();
        });
    }
}

/**
 * Update the display based on current state
 */
function updateDisplay() {
    // Determine which status to show (manual override takes precedence)
    const activeStatus = currentState.manualStatus || currentState.transport;
    const config = statusConfigs[activeStatus] || statusConfigs.stopped;

    // Update status indicator classes
    elements.statusIndicator.className = 'status-indicator ' + config.class;

    // Update status text
    elements.statusText.className = 'status-text ' + config.class;

    if (activeStatus === 'custom' && currentState.customMessage) {
        elements.statusText.textContent = currentState.customMessage.toUpperCase();
        elements.statusSubtitle.textContent = '';
    } else {
        elements.statusText.textContent = config.text;
        elements.statusSubtitle.textContent = config.subtitle;
    }

    // Update metadata
    elements.projectName.textContent = currentState.projectName || 'No Project';
    elements.timecode.textContent = currentState.timecode || '00:00:00:00';
    elements.barsBeats.textContent = currentState.barsBeats || '1.1.0';
    elements.regionName.textContent = currentState.regionName || '—';
    elements.tempo.textContent = `${currentState.tempo || 120} BPM`;
}

/**
 * Apply settings to the display
 */
function applySettings() {
    const root = document.documentElement;

    // Apply theme colors
    if (settings.theme) {
        root.style.setProperty('--bg-primary', settings.theme.background);
        root.style.setProperty('--accent-punch', settings.theme.accentPrimary);
        root.style.setProperty('--accent-mint', settings.theme.accentSecondary);
        root.style.setProperty('--text-primary', settings.theme.textPrimary);
        root.style.setProperty('--text-secondary', settings.theme.textSecondary);
    }

    // Apply typography
    if (settings.typography) {
        root.style.setProperty('--font-primary', `'${settings.typography.fontFamily}', sans-serif`);
        root.style.setProperty('--status-size', `${settings.typography.statusSize}px`);
        root.style.setProperty('--metadata-size', `${settings.typography.metadataSize}px`);
    }

    // Apply effects
    if (settings.effects) {
        root.style.setProperty('--glow-intensity', settings.effects.glowIntensity);
        root.style.setProperty('--animation-speed', settings.effects.animationSpeed);
    }

    // Apply visibility settings
    if (settings.visibility) {
        elements.projectRow.style.display = settings.visibility.projectName ? 'flex' : 'none';
        elements.timecodeRow.style.display = settings.visibility.timecode ? 'flex' : 'none';
        elements.barsBeatsRow.style.display = settings.visibility.barsBeats ? 'flex' : 'none';
        elements.regionRow.style.display = settings.visibility.regionName ? 'flex' : 'none';
        elements.tempoRow.style.display = settings.visibility.tempo ? 'flex' : 'none';
    }

    // Apply studio info
    if (settings.studio) {
        elements.studioName.textContent = settings.studio.name || '';

        // Handle Logo
        const logoEl = document.getElementById('companyLogo');
        if (logoEl && settings.studio.logoPath) {
            // Fix path for CSS (replace backslashes)
            const webPath = settings.studio.logoPath.replace(/\\/g, '/');
            logoEl.style.backgroundImage = `url('file://${webPath}')`;
            logoEl.style.opacity = settings.studio.logoOpacity || 0.5;

            // Set alignment class
            logoEl.className = 'company-logo ' + ('logo-' + (settings.studio.logoAlignment || 'bottom-right'));
            logoEl.style.display = 'block';
        } else if (logoEl) {
            logoEl.style.display = 'none';
        }
    }
}

/**
 * Keyboard controls
 */
function setupKeyboardControls() {
    document.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();

        // Open settings with 'S'
        if (key === 's') {
            window.studioBeacon.openSettings();
            return;
        }

        // Clear manual status with Escape
        if (key === 'escape') {
            window.studioBeacon.setManualStatus(null);
            return;
        }

        // Manual status keys 1-5
        if (manualStatusKeys.hasOwnProperty(key)) {
            const status = manualStatusKeys[key];
            if (key === '6') {
                // Custom message - prompt user
                const message = prompt('Enter custom status message:');
                if (message) {
                    window.studioBeacon.setCustomMessage(message);
                }
            } else {
                window.studioBeacon.setManualStatus(status);
            }
            return;
        }

        // Toggle fullscreen with F
        if (key === 'f') {
            const win = require('@electron/remote').getCurrentWindow();
            win.setFullScreen(!win.isFullScreen());
        }
    });
}

/**
 * Clock updates
 */
function startClockUpdates() {
    function updateClock() {
        const now = new Date();
        const options = {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        elements.datetime.textContent = now.toLocaleDateString('en-US', options);
    }

    updateClock();
    setInterval(updateClock, 1000);
}

/**
 * Session timer
 */
function startSessionTimer() {
    function updateTimer() {
        const elapsed = Date.now() - sessionStartTime;
        const hours = Math.floor(elapsed / 3600000);
        const minutes = Math.floor((elapsed % 3600000) / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);

        elements.sessionTimer.textContent =
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    updateTimer();
    setInterval(updateTimer, 1000);
}

/**
 * Particle System - Ambient floating particles
 */
function initParticles() {
    const canvas = elements.particles;
    const ctx = canvas.getContext('2d');

    // Resize canvas to window
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Particle class
    class Particle {
        constructor() {
            this.reset();
        }

        reset() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 2 + 0.5;
            this.speedX = (Math.random() - 0.5) * 0.3;
            this.speedY = (Math.random() - 0.5) * 0.3;
            this.opacity = Math.random() * 0.3 + 0.1;
            this.fadeSpeed = (Math.random() - 0.5) * 0.005;
        }

        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            this.opacity += this.fadeSpeed;

            // Fade in/out
            if (this.opacity <= 0.05 || this.opacity >= 0.4) {
                this.fadeSpeed *= -1;
            }

            // Wrap around edges
            if (this.x < 0) this.x = canvas.width;
            if (this.x > canvas.width) this.x = 0;
            if (this.y < 0) this.y = canvas.height;
            if (this.y > canvas.height) this.y = 0;
        }

        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
            ctx.fill();
        }
    }

    // Create particles
    const particleCount = 50;
    const particles = [];
    for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
    }

    // Animation loop
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        particles.forEach(particle => {
            particle.update();
            particle.draw();
        });

        requestAnimationFrame(animate);
    }

    animate();
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
