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
    document.getElementById('notif-app').textContent = app || 'Messages';
    document.getElementById('notif-title').textContent = title || state.contactName;
    document.getElementById('notif-text').textContent = body || 'New notification';
    document.getElementById('notif-icon').textContent =
      app.toLowerCase().includes('music') ? '🎵' :
      app.toLowerCase().includes('call') ? '📞' :
      app.toLowerCase().includes('mail') ? '✉️' : '💬';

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

    playBtn.textContent = state.musicPlaying ? '⏸' : '▶';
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
