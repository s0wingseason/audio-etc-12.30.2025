# StudioBeacon

**Modern Studio Status Display for External Monitors**

A premium "Recording In Progress" sign system that displays DAW transport state and metadata on an external monitor. Inspired by the Newfront Insurance aesthetic - dark, sleek, and modern with glassmorphism effects.

![StudioBeacon Preview](assets/preview.png)

## Features

### Transport Status Display
- **Recording** - Pulsing red glow with breathing animation
- **Playing** - Steady green indicator
- **Comping** - Amber editing indicator
- **Paused** - Muted gray state
- **Standby** - Idle state

### Manual Status Overrides
- 📞 On a Call
- 🚶 Away / Break  
- 🎧 Monitoring
- 🎤 Talent Ready
- ⏰ Session Ending
- ✏️ Custom Message

### Metadata Display
- Project Name
- SMPTE Timecode
- Bars | Beats | Ticks
- Current Region/Marker
- Tempo & Time Signature
- Session Timer
- Date/Time

### Customization
- Multi-monitor support
- Theme colors
- Typography (font, size)
- Effect intensity
- Visibility toggles

## Quick Start

### 1. Install Dependencies
```bash
cd StudioBeacon
npm install
```

### 2. Run the Display
```bash
npm start
```

### 3. Connect REAPER
1. Copy `scripts/StudioBeacon_REAPER_Bridge.lua` to your REAPER Scripts folder
2. Install Mavriq Lua Sockets via ReaPack
3. In REAPER: Actions → Load ReaScript → Select the script
4. Run the script

### 4. Test Mode (No DAW)
```bash
node test-client.js
```
Use number keys 1-5 to change transport state.

## Keyboard Shortcuts (Display Window)

| Key | Action |
|-----|--------|
| `S` | Open Settings |
| `1` | Set: On a Call |
| `2` | Set: Away |
| `3` | Set: Monitoring |
| `4` | Set: Talent Ready |
| `5` | Set: Session Ending |
| `6` | Set: Custom Message |
| `ESC` | Clear Manual Status |
| `F` | Toggle Fullscreen |

## System Tray

Right-click the system tray icon to:
- Show/hide display
- Open settings
- Set manual status
- Quit application

## Configuration

Settings are stored in:
```
%APPDATA%/StudioBeacon/config/settings.json
```

## Building Executable

```bash
npm run build
```

Output: `dist/StudioBeacon Setup.exe`

## Network

The display app runs a WebSocket server on port **9999** (configurable).

### Protocol
```json
// Transport state update
{ "type": "transport", "state": "recording" }

// Full state update
{
  "type": "full-state",
  "state": {
    "transport": "playing",
    "projectName": "My Session",
    "timecode": "01:23:45:12",
    "barsBeats": "32.3.240",
    "regionName": "Verse 2",
    "tempo": 128,
    "timeSignature": "4/4"
  }
}

// Metadata update
{ "type": "metadata", "data": { "timecode": "01:23:45:13" } }
```

## License

MIT License - Falcon Studios

---

*StudioBeacon - Because your talent deserves to know when the red light is on.* 🎙️
