(function (global) {
  const { state, showToast } = global.VirtuelPhone;

  const phoneDevice = document.getElementById('phone-device');
  const dynamicIsland = document.getElementById('dynamic-island');
  const statusBar = document.getElementById('status-bar');
  const screenGlare = document.getElementById('screen-glare');
  const screenWallpaper = document.getElementById('screen-wallpaper');
  const notifBanner = document.getElementById('notification-banner');
  const chatThread = document.getElementById('chat-thread');
  const chatTyping = document.getElementById('chat-typing');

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
      settingsOs.textContent = 'iOS 18.2 Simulator';
    } else {
      peerStatus.textContent = 'RCS · Online';
      chatInput.placeholder = 'RCS message...';
      settingsOs.textContent = 'Android 15 · Material You';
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
    document.querySelectorAll('.os-view').forEach((view) => {
      view.classList.toggle('active', view.id === `view-${screenName}`);
    });
    document.querySelectorAll('.quick-screens .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.screen === screenName);
    });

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

    // System bottom navigation
    document.getElementById('system-nav').addEventListener('click', (e) => {
      if (e.target.id === 'and-recents') {
        openScreen('lock');
      } else {
        openScreen('home');
      }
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
    document.getElementById('btn-browser-refresh').addEventListener('click', () => {
      showToast('Page refreshed');
    });
  }

  global.VirtuelPhone.os = {
    init: initPhoneOS,
    setOS,
    setFinish,
    openScreen,
    setWallpaper,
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
