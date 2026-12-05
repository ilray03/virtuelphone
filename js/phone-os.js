(function (global) {
  const { state, showToast } = global.VirtuelPhone;

  const phoneDevice = document.getElementById('phone-device');
  const phoneScreen = document.getElementById('phone-screen');
  const dynamicIsland = document.getElementById('dynamic-island');
  const statusBar = document.getElementById('status-bar');
  const screenGlare = document.getElementById('screen-glare');
  const screenWallpaper = document.getElementById('screen-wallpaper');
  const notifBanner = document.getElementById('notification-banner');
  const chatThread = document.getElementById('chat-thread');
  const chatTyping = document.getElementById('chat-typing');
  const controlCenter = document.getElementById('control-center');
  const appSwitcher = document.getElementById('app-switcher');
  const spotlightOverlay = document.getElementById('spotlight-overlay');

  let notifTimer = null;
  let demoRunning = false;
  let callTimerInterval = null;
  let callSeconds = 0;

  function setOS(os) {
    state.os = os;
    phoneDevice.classList.toggle('os-ios', os === 'ios');
    phoneDevice.classList.toggle('os-android', os === 'android');

    document.getElementById('btn-os-ios').classList.toggle('active', os === 'ios');
    document.getElementById('btn-os-android').classList.toggle('active', os === 'android');

    const peerStatus = document.getElementById('chat-peer-status');
    const chatInput = document.getElementById('chat-input');
    const settingsOs = document.getElementById('settings-os-label');

    if (os === 'ios') {
      peerStatus.textContent = 'iMessage';
      chatInput.placeholder = 'iMessage...';
      settingsOs.textContent = 'iOS 18.2 · 256 GB';
    } else {
      peerStatus.textContent = 'RCS · Online';
      chatInput.placeholder = 'RCS message...';
      settingsOs.textContent = 'Android 15 · 256 GB';
    }
  }

  function setFinish(finish) {
    state.finish = finish;
    phoneDevice.className = `phone-device os-${state.os} finish-${finish}`;
    document.querySelectorAll('#frame-swatches .swatch').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.finish === finish);
    });
  }

  function updateClockAndBattery() {
    document.getElementById('sb-time').textContent = state.time;
    document.getElementById('lock-clock').textContent = state.time;
    document.getElementById('home-widget-time').textContent = state.time;

    const batFill = document.getElementById('sb-bat-fill');
    batFill.style.width = `${state.battery}%`;
    batFill.classList.toggle('low', state.battery <= 20);
    document.getElementById('val-battery').textContent = `${state.battery}%`;
    document.getElementById('lock-bat-text').textContent = `${state.battery}%`;
  }

  function openScreen(screenName) {
    state.activeScreen = screenName;
    controlCenter.classList.add('hidden');
    appSwitcher.classList.add('hidden');
    spotlightOverlay.classList.add('hidden');

    document.querySelectorAll('.os-view').forEach((view) => {
      view.classList.toggle('active', view.id === `view-${screenName}`);
    });
    document.querySelectorAll('.quick-screens .pill-btn[data-screen]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.screen === screenName);
    });

    if (!['lock', 'home'].includes(screenName)) {
      state.recentApps = [screenName, ...state.recentApps.filter((a) => a !== screenName)].slice(0, 6);
    }

    if (screenName === 'messages') {
      const badge = document.querySelector('.icon-messages .app-badge');
      if (badge) badge.classList.add('hidden');
    }

    if (screenName !== 'call') {
      stopCallTimer();
    }
  }

  function setWallpaper(wp) {
    state.wallpaper = wp;
    screenWallpaper.style.backgroundImage = '';
    screenWallpaper.className = `screen-wallpaper wp-${wp}`;
    document.querySelectorAll('#wallpaper-grid .wp-thumb').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.wp === wp);
    });
  }

  function triggerNotification(app, title, body) {
    const appName = app || 'Messages';
    const lower = appName.toLowerCase();
    const iconEl = document.getElementById('notif-icon');

    document.getElementById('notif-app').textContent = appName;
    document.getElementById('notif-title').textContent = title || state.contactName;
    document.getElementById('notif-text').textContent = body || 'New notification';

    if (lower.includes('music')) {
      iconEl.style.background = 'linear-gradient(180deg, #fb5c74 0%, #fa243c 100%)';
      iconEl.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="#fff"><path d="M19 3.6v11.6a3.4 3.4 0 1 1-2-3.1V7.7L9.5 9.4v7.8a3.4 3.4 0 1 1-2-3.1V6.3a1.3 1.3 0 0 1 1-1.26l9-2.1A1.2 1.2 0 0 1 19 3.6Z"/></svg>';
    } else if (lower.includes('call') || lower.includes('phone')) {
      iconEl.style.background = 'linear-gradient(180deg, #52ee74 0%, #13ba39 100%)';
      iconEl.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="#fff"><path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2Z"/></svg>';
    } else if (lower.includes('mail')) {
      iconEl.style.background = 'linear-gradient(180deg, #38bdf8 0%, #2563eb 100%)';
      iconEl.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
    } else {
      iconEl.style.background = 'linear-gradient(180deg, #5ef078 0%, #16c63d 100%)';
      iconEl.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="#fff"><path d="M12 3.2C6.48 3.2 2 6.87 2 11.4c0 2.55 1.42 4.83 3.65 6.33-.2 1.4-.84 2.65-1.85 3.52 1.88-.18 3.66-.86 5.08-1.94.98.2 2.03.3 3.12.3 5.52 0 10-3.67 10-8.2S17.52 3.2 12 3.2Z"/></svg>';
    }

    notifBanner.classList.remove('visible');
    void notifBanner.offsetWidth;
    notifBanner.classList.add('visible');

    // Add to Lock Screen Notification Stack
    const lockStack = document.getElementById('lock-notif-stack');
    if (lockStack) {
      const card = document.createElement('div');
      card.className = 'lock-notif-card';
      card.dataset.openApp = lower.includes('music') ? 'music' : lower.includes('call') ? 'call' : 'messages';
      card.innerHTML = `
        <div class="lnc-icon">${iconEl.innerHTML}</div>
        <div class="lnc-body">
          <div class="lnc-top"><strong>${title || state.contactName}</strong><span>now</span></div>
          <div class="lnc-msg">${body || 'New notification'}</div>
        </div>`;
      lockStack.prepend(card);
      while (lockStack.children.length > 3) {
        lockStack.lastElementChild.remove();
      }
    }

    clearTimeout(notifTimer);
    notifTimer = setTimeout(() => {
      notifBanner.classList.remove('visible');
    }, 4200);
  }

  function getInitials(name) {
    return (name || 'VP')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }

  function setContactName(name) {
    state.contactName = name || 'Alex Rivera';
    const initials = getInitials(state.contactName);
    document.getElementById('chat-contact-name').textContent = state.contactName;
    document.getElementById('chat-avatar').textContent = initials;
    document.getElementById('call-caller-name').textContent = state.contactName;
    document.getElementById('call-avatar-initials').textContent = initials;
  }

  function renderChat() {
    chatThread.innerHTML = '';
    state.chatMessages.forEach((msg) => {
      const bubble = document.createElement('div');
      bubble.className = `bubble ${msg.sender}`;
      bubble.textContent = msg.text;
      chatThread.appendChild(bubble);
    });
    chatThread.scrollTop = chatThread.scrollHeight;
  }

  function addChatMessage(sender, text) {
    if (!text.trim()) return;
    state.chatMessages.push({ sender, text: text.trim() });
    renderChat();
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function playChatDemo() {
    if (demoRunning) return;
    demoRunning = true;
    openScreen('messages');

    for (const step of state.demoScript) {
      if (step.sender === 'them') {
        chatTyping.classList.remove('hidden');
        chatThread.scrollTop = chatThread.scrollHeight;
        await wait(1150);
        chatTyping.classList.add('hidden');
      } else {
        await wait(700);
      }
      addChatMessage(step.sender, step.text);
      await wait(650);
    }

    demoRunning = false;
  }

  /* Music Player */
  function syncTrackUI() {
    const track = state.tracks[state.trackIndex];
    document.getElementById('music-title').textContent = track.title;
    document.getElementById('music-artist').textContent = track.artist;

    const diMeta = document.querySelector('.di-meta strong');
    if (diMeta) diMeta.textContent = track.title;
    const ccTrack = document.getElementById('cc-track-name');
    if (ccTrack) ccTrack.textContent = track.title;
    const ccPlayBtn = document.getElementById('cc-play-btn');
    if (ccPlayBtn) ccPlayBtn.textContent = state.musicPlaying ? '⏸' : '▶';

    const playBtn = document.getElementById('music-play');
    const art = document.getElementById('music-art');
    const viz = document.getElementById('music-visualizer');

    playBtn.innerHTML = state.musicPlaying
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
      : '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg>';
    art.classList.toggle('playing', state.musicPlaying);
    viz.classList.toggle('playing', state.musicPlaying);

    if (state.liveActivity) {
      dynamicIsland.classList.toggle('live-active', true);
    }
  }

  function toggleMusicPlay() {
    state.musicPlaying = !state.musicPlaying;
    syncTrackUI();
  }

  /* Call Simulator */
  function startIncomingCall() {
    stopCallTimer();
    document.getElementById('call-status-label').textContent = 'incoming call...';
    document.getElementById('call-timer').classList.add('hidden');
    document.getElementById('call-actions-incoming').classList.remove('hidden');
    document.getElementById('call-actions-active').classList.add('hidden');
    document.getElementById('call-avatar-ring').style.animationPlayState = 'running';
    openScreen('call');
  }

  function acceptCall() {
    document.getElementById('call-status-label').textContent = 'connected';
    const timerEl = document.getElementById('call-timer');
    timerEl.classList.remove('hidden');
    document.getElementById('call-actions-incoming').classList.add('hidden');
    document.getElementById('call-actions-active').classList.remove('hidden');
    document.getElementById('call-avatar-ring').style.animationPlayState = 'paused';

    callSeconds = 0;
    timerEl.textContent = '00:00';
    clearInterval(callTimerInterval);
    callTimerInterval = setInterval(() => {
      callSeconds += 1;
      const mins = String(Math.floor(callSeconds / 60)).padStart(2, '0');
      const secs = String(callSeconds % 60).padStart(2, '0');
      timerEl.textContent = `${mins}:${secs}`;
    }, 1000);
  }

  function stopCallTimer() {
    clearInterval(callTimerInterval);
    callTimerInterval = null;
  }

  /* Calculator */
  function initCalculator() {
    const display = document.getElementById('calc-display');
    let current = '0';
    let previous = null;
    let operator = null;
    let resetNext = false;

    function updateDisplay() {
      display.textContent = current.length > 10 ? Number(current).toPrecision(7) : current;
    }

    function compute(a, b, op) {
      const x = parseFloat(a);
      const y = parseFloat(b);
      if (op === '+') return x + y;
      if (op === '-') return x - y;
      if (op === '×') return x * y;
      if (op === '÷') return y === 0 ? 'Error' : x / y;
      return y;
    }

    document.getElementById('calc-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-calc]');
      if (!btn) return;
      const val = btn.dataset.calc;

      if (val === 'AC') {
        current = '0';
        previous = null;
        operator = null;
        resetNext = false;
      } else if (val === '±') {
        current = current === '0' ? '0' : String(-parseFloat(current));
      } else if (val === '%') {
        current = String(parseFloat(current) / 100);
      } else if (['+', '-', '×', '÷'].includes(val)) {
        if (operator && previous !== null && !resetNext) {
          current = String(compute(previous, current, operator));
        }
        previous = current;
        operator = val;
        resetNext = true;
      } else if (val === '=') {
        if (operator && previous !== null) {
          current = String(compute(previous, current, operator));
          previous = null;
          operator = null;
          resetNext = true;
        }
      } else if (val === '.') {
        if (resetNext) {
          current = '0.';
          resetNext = false;
        } else if (!current.includes('.')) {
          current += '.';
        }
      } else {
        if (resetNext || current === '0') {
          current = val;
          resetNext = false;
        } else if (current.length < 11) {
          current += val;
        }
      }
      updateDisplay();
    });
  }

  /* Custom Image / Video Mockup Loader */
  function initMediaLoader() {
    const fileInput = document.getElementById('upload-screen-media');
    const imgEl = document.getElementById('custom-media-img');
    const vidEl = document.getElementById('custom-media-video');
    const emptyEl = document.getElementById('media-empty');
    const clearBtn = document.getElementById('btn-clear-media');
    let currentObjectUrl = null;

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = URL.createObjectURL(file);

      emptyEl.classList.add('hidden');
      clearBtn.classList.remove('hidden');

      if (file.type.startsWith('video/')) {
        imgEl.classList.add('hidden');
        vidEl.src = currentObjectUrl;
        vidEl.classList.remove('hidden');
        vidEl.play().catch(() => {});
      } else {
        vidEl.pause();
        vidEl.classList.add('hidden');
        imgEl.src = currentObjectUrl;
        imgEl.classList.remove('hidden');
      }

      openScreen('media');
      showToast(`Loaded "${file.name}" onto virtual screen`);
    });

    clearBtn.addEventListener('click', () => {
      if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
      imgEl.classList.add('hidden');
      imgEl.removeAttribute('src');
      vidEl.pause();
      vidEl.classList.add('hidden');
      vidEl.removeAttribute('src');
      emptyEl.classList.remove('hidden');
      clearBtn.classList.add('hidden');
      fileInput.value = '';
      showToast('Custom screen media cleared');
    });
  }

  function initPhoneOS() {
    setOS(state.os);
    setFinish(state.finish);
    updateClockAndBattery();
    renderChat();
    syncTrackUI();
    initCalculator();
    initMediaLoader();

    // Dynamic Island click expand/collapse
    dynamicIsland.addEventListener('click', (e) => {
      e.stopPropagation();
      dynamicIsland.classList.toggle('expanded');
    });

    // Click inside OS screens to open apps or return home
    document.getElementById('phone-screen').addEventListener('click', (e) => {
      const openAppBtn = e.target.closest('[data-open-app]');
      if (openAppBtn) {
        openScreen(openAppBtn.dataset.openApp);
        return;
      }
      if (e.target.closest('[data-go-home="true"]')) {
        openScreen('home');
      }
    });

    // Lock screen interactions
    document.getElementById('btn-unlock').addEventListener('click', () => openScreen('home'));
    document.getElementById('hw-power-btn').addEventListener('click', () => {
      openScreen(state.activeScreen === 'lock' ? 'home' : 'lock');
    });

    const flashBtn = document.getElementById('lock-flash');
    flashBtn.addEventListener('click', () => {
      flashBtn.style.background = flashBtn.dataset.on === '1'
        ? 'rgba(0,0,0,0.38)'
        : 'rgba(255,255,255,0.85)';
      flashBtn.style.color = flashBtn.dataset.on === '1' ? '#fff' : '#000';
      flashBtn.dataset.on = flashBtn.dataset.on === '1' ? '0' : '1';
    });

    // System bottom navigation (double click or Android Recents opens App Switcher)
    const sysNav = document.getElementById('system-nav');
    sysNav.addEventListener('click', (e) => {
      if (e.target.id === 'and-recents') {
        openAppSwitcher();
      } else {
        openScreen('home');
      }
    });
    sysNav.addEventListener('dblclick', () => openAppSwitcher());

    // Tap top-right Status Bar for Control Center
    document.querySelector('.sb-right').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleControlCenter();
    });

    // Notification banner click opens Messages
    notifBanner.addEventListener('click', () => {
      notifBanner.classList.remove('visible');
      openScreen('messages');
    });

    // Chat form submit
    document.getElementById('chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('chat-input');
      addChatMessage('me', input.value);
      input.value = '';
    });

    // Music controls
    document.getElementById('music-play').addEventListener('click', toggleMusicPlay);
    document.getElementById('music-next').addEventListener('click', () => {
      state.trackIndex = (state.trackIndex + 1) % state.tracks.length;
      syncTrackUI();
    });
    document.getElementById('music-prev').addEventListener('click', () => {
      state.trackIndex = (state.trackIndex - 1 + state.tracks.length) % state.tracks.length;
      syncTrackUI();
    });
    document.getElementById('music-progress').addEventListener('input', (e) => {
      const pct = Number(e.target.value) / 100;
      const sec = Math.floor(pct * state.tracks[state.trackIndex].duration);
      const m = Math.floor(sec / 60);
      const s = String(sec % 60).padStart(2, '0');
      document.getElementById('music-elapsed').textContent = `${m}:${s}`;
    });

    // Call controls
    document.getElementById('btn-call-accept').addEventListener('click', acceptCall);
    document.getElementById('btn-call-decline').addEventListener('click', () => {
      stopCallTimer();
      openScreen('home');
    });
    document.getElementById('btn-call-end').addEventListener('click', () => {
      stopCallTimer();
      openScreen('home');
    });
    document.getElementById('btn-call-mute').addEventListener('click', (e) => {
      const btn = e.currentTarget;
      const muted = btn.dataset.muted === '1';
      btn.dataset.muted = muted ? '0' : '1';
      btn.querySelector('small').textContent = muted ? 'Mute' : 'Muted';
      btn.querySelector('span').style.background = muted ? 'rgba(255,255,255,0.16)' : '#fff';
      btn.querySelector('span').style.color = muted ? '#fff' : '#000';
    });

    // Notes new button
    document.getElementById('btn-new-note').addEventListener('click', () => {
      document.getElementById('note-title').value = 'Untitled Note';
      document.getElementById('note-content').value = '';
      document.getElementById('note-content').focus();
    });

    // Settings & Browser helpers
    document.getElementById('set-switch-os').addEventListener('click', () => {
      setOS(state.os === 'ios' ? 'android' : 'ios');
    });
    document.getElementById('set-toggle-dark').addEventListener('click', () => {
      setDarkMode(!state.darkMode);
    });
    document.getElementById('set-reboot-phone').addEventListener('click', rebootDevice);
    document.getElementById('btn-browser-refresh').addEventListener('click', () => {
      showToast('Page refreshed');
    });

    initControlCenter();
    initAppSwitcher();
    initSpotlight();
    initCameraApp();
  }

  function setDarkMode(on) {
    state.darkMode = on;
    phoneScreen.classList.toggle('dark-mode', on);
    const chk = document.getElementById('chk-darkmode');
    if (chk) chk.checked = on;
    const ccDark = document.getElementById('cc-dark-toggle');
    if (ccDark) ccDark.classList.toggle('active', on);
    const lbl = document.getElementById('set-dark-label');
    if (lbl) lbl.textContent = on ? 'On' : 'Off';
  }

  function setBrightness(pct) {
    state.brightness = pct;
    const overlay = document.getElementById('screen-brightness');
    if (overlay) {
      overlay.style.opacity = String(((100 - pct) / 100) * 0.72);
    }
    const slider = document.getElementById('cc-brightness');
    if (slider) slider.value = pct;
  }

  function toggleControlCenter(force) {
    const show = typeof force === 'boolean' ? force : controlCenter.classList.contains('hidden');
    controlCenter.classList.toggle('hidden', !show);
    if (show) {
      appSwitcher.classList.add('hidden');
      spotlightOverlay.classList.add('hidden');
    }
  }

  function initControlCenter() {
    document.getElementById('cc-close-btn').addEventListener('click', () => toggleControlCenter(false));
    document.getElementById('cc-dark-toggle').addEventListener('click', () => setDarkMode(!state.darkMode));
    document.getElementById('cc-cam-shortcut').addEventListener('click', () => openScreen('camera'));
    document.getElementById('cc-lock-shortcut').addEventListener('click', () => openScreen('lock'));
    document.getElementById('cc-play-btn').addEventListener('click', toggleMusicPlay);
    document.getElementById('cc-next-btn').addEventListener('click', () => {
      state.trackIndex = (state.trackIndex + 1) % state.tracks.length;
      syncTrackUI();
    });
    document.getElementById('cc-brightness').addEventListener('input', (e) => setBrightness(Number(e.target.value)));

    ['cc-wifi', 'cc-bt'].forEach((id) => {
      document.getElementById(id).addEventListener('click', (e) => e.currentTarget.classList.toggle('active-blue'));
    });
    document.getElementById('cc-cellular').addEventListener('click', (e) => e.currentTarget.classList.toggle('active-green'));
    document.getElementById('cc-airplane').addEventListener('click', (e) => e.currentTarget.classList.toggle('active-amber'));
  }

  function openAppSwitcher() {
    controlCenter.classList.add('hidden');
    spotlightOverlay.classList.add('hidden');
    const container = document.getElementById('switcher-cards');
    const names = {
      messages: 'Messages',
      music: 'Music',
      camera: 'Camera',
      call: 'Phone',
      media: 'Mockup',
      calculator: 'Calculator',
      notes: 'Notes',
      browser: 'Safari',
      settings: 'Settings'
    };

    container.innerHTML = '';
    if (state.recentApps.length === 0) {
      container.innerHTML = '<div style="grid-column:span 2;text-align:center;color:#94a3b8;padding-top:40px;">No Open Apps</div>';
    } else {
      state.recentApps.forEach((appKey) => {
        const card = document.createElement('div');
        card.className = 'sw-card';
        card.innerHTML = `
          <div class="sw-card-top">
            <span>${names[appKey] || appKey}</span>
            <button class="sw-close" data-close-app="${appKey}">✕</button>
          </div>
          <div class="sw-preview">Tap to resume</div>`;
        card.addEventListener('click', (e) => {
          const closeBtn = e.target.closest('[data-close-app]');
          if (closeBtn) {
            e.stopPropagation();
            state.recentApps = state.recentApps.filter((a) => a !== closeBtn.dataset.closeApp);
            openAppSwitcher();
            return;
          }
          openScreen(appKey);
        });
        container.appendChild(card);
      });
    }
    appSwitcher.classList.remove('hidden');
  }

  function initAppSwitcher() {
    document.getElementById('btn-close-switcher').addEventListener('click', () => {
      appSwitcher.classList.add('hidden');
    });
  }

  function openSpotlight() {
    controlCenter.classList.add('hidden');
    appSwitcher.classList.add('hidden');
    spotlightOverlay.classList.remove('hidden');
    const input = document.getElementById('spotlight-input');
    input.value = '';
    renderSpotlightResults('');
    setTimeout(() => input.focus(), 50);
  }

  function renderSpotlightResults(query) {
    const apps = [
      { id: 'messages', name: 'Messages' },
      { id: 'camera', name: 'Camera' },
      { id: 'music', name: 'Music' },
      { id: 'call', name: 'Phone' },
      { id: 'media', name: 'Mockup Viewer' },
      { id: 'calculator', name: 'Calculator' },
      { id: 'notes', name: 'Notes' },
      { id: 'browser', name: 'Safari Browser' },
      { id: 'settings', name: 'Settings' }
    ];
    const q = query.trim().toLowerCase();
    const filtered = apps.filter((a) => a.name.toLowerCase().includes(q));
    const resEl = document.getElementById('spotlight-results');
    resEl.innerHTML = '';
    filtered.forEach((app) => {
      const btn = document.createElement('button');
      btn.className = 'spot-item';
      btn.innerHTML = `<span>${app.name}</span><span>Open ›</span>`;
      btn.addEventListener('click', () => openScreen(app.id));
      resEl.appendChild(btn);
    });
  }

  function initSpotlight() {
    document.getElementById('btn-open-spotlight').addEventListener('click', openSpotlight);
    document.getElementById('btn-close-spotlight').addEventListener('click', () => {
      spotlightOverlay.classList.add('hidden');
    });
    document.getElementById('spotlight-input').addEventListener('input', (e) => {
      renderSpotlightResults(e.target.value);
    });
  }

  function rebootDevice() {
    const bootScreen = document.getElementById('boot-screen');
    const bar = document.getElementById('boot-progress-bar');
    controlCenter.classList.add('hidden');
    appSwitcher.classList.add('hidden');
    spotlightOverlay.classList.add('hidden');
    bootScreen.classList.remove('hidden');
    bar.style.width = '0%';

    let pct = 0;
    const iv = setInterval(() => {
      pct += 14;
      bar.style.width = `${Math.min(100, pct)}%`;
      if (pct >= 100) {
        clearInterval(iv);
        setTimeout(() => {
          bootScreen.classList.add('hidden');
          openScreen('lock');
          showToast('Device rebooted');
        }, 280);
      }
    }, 180);
  }

  function initCameraApp() {
    const video = document.getElementById('cam-video-stream');
    const studioScene = document.getElementById('cam-studio-scene');
    const liveBtn = document.getElementById('cam-live-btn');
    const flashBtn = document.getElementById('cam-flash-btn');
    const flashFx = document.getElementById('cam-flash-fx');
    const thumb = document.getElementById('cam-thumb');
    let camStream = null;
    let zoom = 1;

    document.getElementById('cam-zoom-row').addEventListener('click', (e) => {
      const btn = e.target.closest('.cam-zoom');
      if (!btn) return;
      zoom = Number(btn.dataset.zoom);
      document.querySelectorAll('.cam-zoom').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      video.style.transform = `scale(${zoom})`;
      studioScene.style.transform = `scale(${zoom})`;
    });

    document.querySelectorAll('.cam-modes span').forEach((sp) => {
      sp.addEventListener('click', () => {
        document.querySelectorAll('.cam-modes span').forEach((s) => s.classList.remove('active'));
        sp.classList.add('active');
      });
    });

    flashBtn.addEventListener('click', () => {
      flashBtn.textContent = flashBtn.textContent.includes('Auto') ? '⚡ On' : '⚡ Auto';
    });

    liveBtn.addEventListener('click', async () => {
      if (camStream) {
        camStream.getTracks().forEach((t) => t.stop());
        camStream = null;
        video.classList.add('hidden');
        studioScene.classList.remove('hidden');
        liveBtn.textContent = 'Live Cam';
        return;
      }
      try {
        camStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        video.srcObject = camStream;
        video.classList.remove('hidden');
        studioScene.classList.add('hidden');
        liveBtn.textContent = 'Live ON';
      } catch (_) {
        showToast('Webcam permission unavailable — using Studio lens');
      }
    });

    document.getElementById('cam-shutter').addEventListener('click', () => {
      flashFx.classList.add('snap');
      setTimeout(() => flashFx.classList.remove('snap'), 160);
      thumb.style.background = 'linear-gradient(135deg, #6366f1, #ec4899)';
      showToast('Photo captured');
    });

    document.getElementById('cam-flip-btn').addEventListener('click', () => {
      studioScene.style.filter = studioScene.style.filter ? '' : 'hue-rotate(120deg)';
    });
  }

  global.VirtuelPhone.os = {
    init: initPhoneOS,
    setOS,
    setFinish,
    openScreen,
    setWallpaper,
    setDarkMode,
    setBrightness,
    toggleControlCenter,
    openAppSwitcher,
    openSpotlight,
    rebootDevice,
    updateClockAndBattery,
    triggerNotification,
    setContactName,
    addChatMessage,
    playChatDemo,
    startIncomingCall,
    renderChat,
    toggleGlare: (on) => screenGlare.classList.toggle('off', !on),
    toggleLiveActivity: (on) => {
      state.liveActivity = on;
      dynamicIsland.classList.toggle('live-active', on);
      if (!on) dynamicIsland.classList.remove('expanded');
    },
    toggleStatusBar: (on) => statusBar.classList.toggle('hidden-bar', !on)
  };
})(window);
