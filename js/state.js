(function (global) {
  const studioState = {
    os: 'ios',
    finish: 'titanium-natural',
    time: '9:41',
    battery: 100,
    glare: true,
    liveActivity: true,
    statusBar: true,
    wallpaper: 'aurora',
    stageBg: 'studio-dark',
    motionPreset: 'static',
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    scale: 96,
    activeScreen: 'home',
    darkMode: false,
    brightness: 100,
    recentApps: ['messages', 'music', 'camera', 'browser'],
    contactName: 'Alex Rivera',
    touchCursor: false,
    cleanStage: false,
    musicPlaying: false,
    trackIndex: 0,
    tracks: [
      { title: 'Midnight Motion', artist: 'Studio Beats · Dolby Atmos', duration: 208 },
      { title: 'Neon Keyframe', artist: 'Render Synth · 120 BPM', duration: 184 },
      { title: 'Titanium Glow', artist: 'Aether Wave · Spatial', duration: 226 }
    ],
    chatMessages: [
      { sender: 'them', text: 'Hey! Ready to preview the new phone motion reel?' },
      { sender: 'me', text: 'Yes! Running it live inside VirtuelPhone Studio right now 📱' },
      { sender: 'them', text: 'Switch to Chroma Green so we can drop it into After Effects!' }
    ],
    demoScript: [
      { sender: 'them', text: 'Did you see the 3D hero reveal? ✨' },
      { sender: 'me', text: 'Just recorded it at 60fps with dynamic notifications!' },
      { sender: 'them', text: 'Client is going to love this cut 🔥' }
    ]
  };

  let toastTimer = null;
  function showToast(message) {
    const el = document.getElementById('studio-toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  global.VirtuelPhone = {
    state: studioState,
    showToast
  };
})(window);
