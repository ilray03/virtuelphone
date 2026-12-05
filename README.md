# VirtuelPhone Studio

An interactive **Virtual iPhone (iOS) & Android Flagship Studio** built for **motion graphics, video editing, UI/UX mockups, and live interactive demos** — running directly in the browser with zero build dependencies.

![VirtuelPhone Studio — iOS Home Screen](screenshots/studio-ios-home.png)

---

## Features

### 1. Dual Hardware & Realistic OS Simulation
- **Instant OS Switching**: Toggle between **iPhone · iOS** (titanium chassis, antenna bands, Dynamic Island with expandable Live Activity, squircle icons, home indicator) and **Android · Flagship** (matte chassis, punch-hole camera, circular Material icons, 3-button nav bar).
- **6 Metallic Chassis Finishes**: Natural Titanium, Black Titanium, Desert Titanium, Silver / Porcelain, Hazel Sage, and Iris Violet.
- **Real OS Interactions**:
  - **Boot / Reboot Sequence** with iOS Apple & Android boot animations
  - **Control Center** (tap top-right status bar or `Control`) with live screen brightness dimmer, Wi-Fi / 5G / Bluetooth / Airplane toggles, media controls, and Dark Mode
  - **Multitasking App Switcher** (double-click Home bar, tap Android `□`, or `Apps`)
  - **Spotlight Search** (`Search` pill on Home Screen)
  - **Lock Screen** with frosted notification stack, flashlight, and camera quick-launch

### 2. Motion Graphics & 60fps Video Production Stage
- **Phone-Only 60fps Recording (`Record 60fps`)**: Uses the browser's Region Capture API (`CropTarget.fromElement`) with an automatic 60fps Canvas crop fallback, recording **only the phone frame** (or the full stage via `Crop: Phone / Stage`) at **18 Mbps** (`.webm`).
- **Stage Keying Backdrops**: `Studio Dark`, `Studio Light`, `Chroma Green (#00FF00)`, `Chroma Blue (#0000FF)`, `Checkerboard`, `Cinema Glow`, and custom color picker.
- **Interactive 3D Camera & Motion Presets**: Drag the stage background to rotate in 3D, fine-tune `Tilt X`, `Rotate Y`, `Roll Z`, and `Scale`, or apply animated camera presets (`Static`, `Float`, `Hero Reveal`, `Orbit Pan`, `Pop Tilt`).
- **Motion Touch Dot (`T`)** & **Clean Stage (`H`)**: Add a visible touch pointer for screen recordings and hide all studio panels with one key.
- **2× PNG Snapshot (`PNG`)**: Export crisp retina screenshots cropped to the phone or full stage.

| Android Chat on Chroma Green | iPhone ProRAW Camera Viewfinder |
| :---: | :---: |
| ![Android Chat on Chroma Green](screenshots/studio-android-chroma.png) | ![iPhone Camera Viewfinder](screenshots/studio-ios-camera.png) |

### 3. Interactive Built-in Apps & Director Tools
- **Messages / Chat Director**: Send live iMessage/RCS bubbles, customize the contact name, and trigger `▶ Play Demo` for automated typing indicators and staggered conversation playback.
- **Push Notification Trigger**: Drop realistic animated push notification banners (`Messages`, `Music`, `Phone`, `Mail`) on demand.
- **Incoming & Active Call Simulator**: Ringing call screen with Accept, Decline, Mute, and live call timer.
- **Camera Viewfinder**: Zoom levels (`0.5`, `1×`, `2`, `5`), mode selector (`VIDEO`, `PHOTO`, `PORTRAIT`), shutter flash, and optional real webcam feed (`Live Cam`).
- **Mockup & Video Viewer**: Upload any custom UI screenshot (`.png`, `.jpg`, `.webp`) or screen recording (`.mp4`, `.webm`) to play edge-to-edge inside the phone screen.
- **Music Player, Calculator, Notes, Browser, and Settings** (with Dark Appearance & Storage view).

### 4. Device CLI Console (`vphone` style)
Automate scenes directly from the built-in **Device CLI** in the right panel:

```text
open camera                # Open Camera, Messages, Music, Settings, etc.
os android                 # Switch between ios and android
dark on                    # Toggle system Dark Appearance
cc                         # Open/close Control Center
switcher                   # Open App Switcher
search                     # Open Spotlight Search
notify Messages "Cut ready!"
say "Hello from CLI!"      # Send a chat bubble
motion hero                # Apply 3D motion preset (static, float, hero, orbit, bounce)
bg chroma-green            # Switch stage backdrop
reboot                     # Run full boot animation
screenshot                 # Capture 2x PNG snapshot
```

---

## Quick Start

```bash
git clone https://github.com/ilray03/virtuelphone.git
cd virtuelphone
npm start
```

Then open **`http://localhost:3000`** in Chrome or Edge (recommended for 60fps `CropTarget` phone-only video recording and PNG export).

### Shareable URL Presets
You can launch specific configurations directly via query parameters:
- `/?os=android&finish=android-hazel&screen=messages&bg=chroma-green&rotY=-16&rotX=6`
- `/?os=ios&finish=titanium-black&screen=camera&bg=gradient-studio&rotY=14&rotX=5`

### Keyboard Shortcuts
- `H` — Toggle **Clean Stage** mode (hide sidebars & toolbar)
- `T` — Toggle **Motion Touch Dot** cursor overlay
- `Esc` — Exit Clean Stage mode

---

## Project Structure

```text
virtuelphone/
├── index.html          # Studio layout, SVG app icons & virtual phone DOM
├── server.js           # Zero-dependency Node.js static file server
├── package.json        # npm start script
├── css/
│   ├── studio.css      # Studio workspace, chroma backdrops & CLI styles
│   ├── device.css      # 3D perspective rig, motion presets & phone chassis
│   └── os.css          # iOS 18 / Android 15 screens, Control Center & apps
├── js/
│   ├── state.js        # Centralized studio & phone state
│   ├── phone-os.js     # Interactive OS, apps, camera, boot & notifications
│   └── studio.js       # 3D drag, 60fps cropped video recorder, PNG export & CLI
└── screenshots/        # Live studio screenshots
```

## License

MIT
