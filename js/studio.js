(function (global) {
  const { state, showToast, os } = global.VirtuelPhone;

  const studioStage = document.getElementById('studio-stage');
  const phoneCaptureBox = document.getElementById('phone-capture-box');
  const motionRig = document.getElementById('phone-motion-rig');
  const wrapper3D = document.getElementById('phone-3d-wrapper');
  const touchCursor = document.getElementById('touch-cursor');

  let mediaRecorder = null;
  let recordedChunks = [];
  let captureStream = null;
  let cropMode = 'phone'; // 'phone' | 'stage'
  let recTimerInterval = null;
  let recCleanupFn = null;

  function apply3DTransform() {
    wrapper3D.style.transform =
      `scale(${state.scale / 100}) rotateX(${state.rotX}deg) rotateY(${state.rotY}deg) rotateZ(${state.rotZ}deg)`;

    document.getElementById('rot-x').value = state.rotX;
    document.getElementById('rot-y').value = state.rotY;
    document.getElementById('rot-z').value = state.rotZ;
    document.getElementById('phone-scale').value = state.scale;

    document.getElementById('val-rot-x').textContent = `${Math.round(state.rotX)}°`;
    document.getElementById('val-rot-y').textContent = `${Math.round(state.rotY)}°`;
    document.getElementById('val-rot-z').textContent = `${Math.round(state.rotZ)}°`;
    document.getElementById('val-scale').textContent = `${Math.round(state.scale)}%`;
  }

  function setMotionPreset(preset) {
    state.motionPreset = preset;
    motionRig.className = `phone-motion-rig motion-${preset}`;
    document.querySelectorAll('#motion-presets .motion-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.motion === preset);
    });
  }

  function setStageBackground(bgName) {
    state.stageBg = bgName;
    studioStage.style.background = '';
    studioStage.className = `studio-stage bg-${bgName}`;
    document.querySelectorAll('#stage-bg-grid .bg-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.bg === bgName);
    });
  }

  function toggleCleanStage(force) {
    state.cleanStage = typeof force === 'boolean' ? force : !state.cleanStage;
    document.body.classList.toggle('clean-stage', state.cleanStage);
    document.getElementById('btn-clean-stage').classList.toggle('is-on', state.cleanStage);
    if (state.cleanStage) {
      showToast('Clean Stage active — press H or ESC to exit');
    }
  }

  function toggleTouchCursor(force) {
    state.touchCursor = typeof force === 'boolean' ? force : !state.touchCursor;
    touchCursor.classList.toggle('hidden', !state.touchCursor);
    document.getElementById('btn-touch-cursor').classList.toggle('is-on', state.touchCursor);
    showToast(state.touchCursor ? 'Motion Touch Dot enabled' : 'Motion Touch Dot disabled');
  }

  /* Drag on stage background to rotate 3D phone */
  function initStageDrag() {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let baseRotX = 0;
    let baseRotY = 0;

    studioStage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('#phone-screen') || e.target.closest('.hw-power') || e.target.closest('.clean-exit-bar')) {
        return;
      }
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      baseRotX = state.rotX;
      baseRotY = state.rotY;
      studioStage.setPointerCapture(e.pointerId);
    });

    studioStage.addEventListener('pointermove', (e) => {
      if (state.touchCursor) {
        touchCursor.style.left = `${e.clientX}px`;
        touchCursor.style.top = `${e.clientY}px`;
      }
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      state.rotY = Math.max(-55, Math.min(55, baseRotY + dx * 0.25));
      state.rotX = Math.max(-45, Math.min(45, baseRotX - dy * 0.25));
      apply3DTransform();
    });

    const stopDrag = () => {
      dragging = false;
    };
    studioStage.addEventListener('pointerup', stopDrag);
    studioStage.addEventListener('pointercancel', stopDrag);

    window.addEventListener('pointermove', (e) => {
      if (!state.touchCursor) return;
      touchCursor.style.left = `${e.clientX}px`;
      touchCursor.style.top = `${e.clientY}px`;
    });

    window.addEventListener('pointerdown', () => {
      if (state.touchCursor) touchCursor.classList.add('pressed');
    });

    window.addEventListener('pointerup', () => {
      if (state.touchCursor) touchCursor.classList.remove('pressed');
    });
  }

  /* Pick best crisp WebM codec available */
  function getBestVideoMimeType() {
    const candidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=h264',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
  }

  /* Fallback 60fps Canvas cropper if CropTarget is unavailable */
  function createCroppedCanvasStream(rawStream, targetEl) {
    const video = document.createElement('video');
    video.srcObject = rawStream;
    video.muted = true;
    video.playsInline = true;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    let rafId = 0;

    return new Promise((resolve) => {
      video.onloadedmetadata = () => {
        video.play().catch(() => {});
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = targetEl.getBoundingClientRect();
        canvas.width = Math.max(2, Math.round(rect.width * dpr));
        canvas.height = Math.max(2, Math.round(rect.height * dpr));

        const draw = () => {
          const r = targetEl.getBoundingClientRect();
          const scaleX = video.videoWidth / window.innerWidth;
          const scaleY = video.videoHeight / window.innerHeight;
          const sx = Math.max(0, r.left * scaleX);
          const sy = Math.max(0, r.top * scaleY);
          const sw = Math.min(video.videoWidth - sx, r.width * scaleX);
          const sh = Math.min(video.videoHeight - sy, r.height * scaleY);
          if (sw > 0 && sh > 0) {
            ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
          }
          rafId = requestAnimationFrame(draw);
        };
        rafId = requestAnimationFrame(draw);

        const outStream = canvas.captureStream(60);
        resolve({
          stream: outStream,
          cleanup: () => {
            cancelAnimationFrame(rafId);
            video.pause();
            video.srcObject = null;
          }
        });
      };
    });
  }

  /* Phone-Only / Stage 60fps High-Bitrate WebM Video Recorder */
  async function toggleRecording() {
    const recBtn = document.getElementById('btn-record');
    const recLabel = document.getElementById('rec-label');
    const cleanBadge = document.getElementById('clean-rec-badge');

    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      showToast('Screen recording not supported in this browser. Use Clean Stage (H) + OBS.');
      return;
    }

    const targetEl = cropMode === 'phone' ? phoneCaptureBox : studioStage;

    try {
      captureStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: 60, max: 60 },
          displaySurface: 'browser'
        },
        audio: false,
        preferCurrentTab: true,
        selfBrowserSurface: 'include'
      });

      const [videoTrack] = captureStream.getVideoTracks();
      let recordStream = captureStream;
      let usedNativeCrop = false;

      if ('CropTarget' in window && typeof videoTrack.cropTo === 'function') {
        try {
          const cropTarget = await window.CropTarget.fromElement(targetEl);
          await videoTrack.cropTo(cropTarget);
          usedNativeCrop = true;
        } catch (_) {
          usedNativeCrop = false;
        }
      }

      if (!usedNativeCrop) {
        const cropped = await createCroppedCanvasStream(captureStream, targetEl);
        recordStream = cropped.stream;
        recCleanupFn = cropped.cleanup;
      }

      const mimeType = getBestVideoMimeType();
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(recordStream, {
        mimeType,
        videoBitsPerSecond: 18000000
      });

      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
      };

      mediaRecorder.onstop = () => {
        clearInterval(recTimerInterval);
        document.body.classList.remove('is-recording');
        if (recCleanupFn) {
          recCleanupFn();
          recCleanupFn = null;
        }
        if (captureStream) {
          captureStream.getTracks().forEach((t) => t.stop());
          captureStream = null;
        }
        recBtn.classList.remove('recording');
        recLabel.textContent = 'Record 60fps';
        cleanBadge.classList.add('hidden');

        if (recordedChunks.length > 0) {
          const blob = new Blob(recordedChunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `virtuelphone-${state.os}-${cropMode}-60fps-${Date.now()}.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast('60fps HQ video downloaded (.webm)');
        }
      };

      videoTrack.addEventListener('ended', () => {
        if (mediaRecorder && mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
      });

      document.body.classList.add('is-recording');
      document.body.classList.remove('show-crop-guide');
      mediaRecorder.start(100);
      recBtn.classList.add('recording');
      cleanBadge.classList.remove('hidden');

      let sec = 0;
      recLabel.textContent = 'Stop 00:00';
      clearInterval(recTimerInterval);
      recTimerInterval = setInterval(() => {
        sec += 1;
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        recLabel.textContent = `Stop ${m}:${s}`;
      }, 1000);

      showToast(`Recording ${cropMode === 'phone' ? 'Phone Only' : 'Full Stage'} at 60fps (18 Mbps)`);
    } catch (err) {
      showToast('Recording cancelled — choose "Current Tab" when prompted');
    }
  }

  /* PNG Snapshot Export via SVG foreignObject (Phone Only or Full Stage) */
  async function exportPngSnapshot() {
    const targetEl = cropMode === 'phone' ? phoneCaptureBox : studioStage;
    const rect = targetEl.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);

    let cssText = '';
    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules) {
          cssText += rule.cssText + '\n';
        }
      } catch (_) {
        // Ignore inaccessible stylesheets
      }
    }

    const clone = targetEl.cloneNode(true);
    const hint = clone.querySelector('.stage-hint');
    if (hint) hint.remove();
    const cleanBar = clone.querySelector('.clean-exit-bar');
    if (cleanBar) cleanBar.remove();
    const cursor = clone.querySelector('.touch-cursor');
    if (cursor) cursor.remove();

    clone.style.width = `${width}px`;
    clone.style.height = `${height}px`;
    if (cropMode === 'phone') {
      const stageStyle = getComputedStyle(studioStage);
      clone.style.background = stageStyle.backgroundColor || '#090b10';
      if (stageStyle.backgroundImage && stageStyle.backgroundImage !== 'none') {
        clone.style.backgroundImage = stageStyle.backgroundImage;
      }
    }

    const serialized = new XMLSerializer().serializeToString(clone);
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="${height * 2}" viewBox="0 0 ${width} ${height}">
        <foreignObject width="100%" height="100%">
          <div xmlns="http://www.w3.org/1999/xhtml">
            <style>${cssText}</style>
            ${serialized}
          </div>
        </foreignObject>
      </svg>`;

    const img = new Image();
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width * 2;
      canvas.height = height * 2;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);

      canvas.toBlob((pngBlob) => {
        if (!pngBlob) {
          showToast('Snapshot failed in this browser');
          return;
        }
        const dlUrl = URL.createObjectURL(pngBlob);
        const a = document.createElement('a');
        a.href = dlUrl;
        a.download = `virtuelphone-${state.os}-${cropMode}-${Date.now()}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
        showToast('2x PNG Snapshot saved!');
      }, 'image/png');
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('Snapshot unavailable — use Clean Stage (H) + screenshot');
    };

    img.src = url;
  }

  function bindStudioControls() {
    // OS Switcher
    document.getElementById('btn-os-ios').addEventListener('click', () => os.setOS('ios'));
    document.getElementById('btn-os-android').addEventListener('click', () => os.setOS('android'));

    // Quick Screen Pills
    document.querySelectorAll('.quick-screens .pill-btn[data-screen]').forEach((btn) => {
      btn.addEventListener('click', () => os.openScreen(btn.dataset.screen));
    });
    document.getElementById('btn-open-cc').addEventListener('click', () => os.toggleControlCenter());
    document.getElementById('btn-open-switcher').addEventListener('click', () => os.openAppSwitcher());
    document.getElementById('btn-reboot-phone').addEventListener('click', () => os.rebootDevice());

    // Chassis Finish Swatches
    document.querySelectorAll('#frame-swatches .swatch').forEach((btn) => {
      btn.addEventListener('click', () => os.setFinish(btn.dataset.finish));
    });

    // Clock & Battery
    document.getElementById('input-time').addEventListener('input', (e) => {
      state.time = e.target.value || '9:41';
      os.updateClockAndBattery();
    });
    document.getElementById('input-battery').addEventListener('input', (e) => {
      state.battery = Number(e.target.value);
      os.updateClockAndBattery();
    });

    // Display Toggles
    document.getElementById('chk-glare').addEventListener('change', (e) => {
      state.glare = e.target.checked;
      os.toggleGlare(state.glare);
    });
    document.getElementById('chk-island').addEventListener('change', (e) => {
      os.toggleLiveActivity(e.target.checked);
    });
    document.getElementById('chk-statusbar').addEventListener('change', (e) => {
      os.toggleStatusBar(e.target.checked);
    });
    document.getElementById('chk-darkmode').addEventListener('change', (e) => {
      os.setDarkMode(e.target.checked);
    });

    // Wallpapers
    document.querySelectorAll('#wallpaper-grid .wp-thumb').forEach((btn) => {
      btn.addEventListener('click', () => os.setWallpaper(btn.dataset.wp));
    });

    // Stage Backgrounds
    document.querySelectorAll('#stage-bg-grid .bg-chip').forEach((btn) => {
      btn.addEventListener('click', () => setStageBackground(btn.dataset.bg));
    });
    document.getElementById('input-custom-bg').addEventListener('input', (e) => {
      document.querySelectorAll('#stage-bg-grid .bg-chip').forEach((b) => b.classList.remove('active'));
      studioStage.className = 'studio-stage';
      studioStage.style.background = e.target.value;
    });

    // Motion Presets
    document.querySelectorAll('#motion-presets .motion-chip').forEach((btn) => {
      btn.addEventListener('click', () => setMotionPreset(btn.dataset.motion));
    });

    // 3D Sliders
    document.getElementById('rot-x').addEventListener('input', (e) => {
      state.rotX = Number(e.target.value);
      apply3DTransform();
    });
    document.getElementById('rot-y').addEventListener('input', (e) => {
      state.rotY = Number(e.target.value);
      apply3DTransform();
    });
    document.getElementById('rot-z').addEventListener('input', (e) => {
      state.rotZ = Number(e.target.value);
      apply3DTransform();
    });
    document.getElementById('phone-scale').addEventListener('input', (e) => {
      state.scale = Number(e.target.value);
      apply3DTransform();
    });
    document.getElementById('btn-reset-3d').addEventListener('click', () => {
      state.rotX = 0;
      state.rotY = 0;
      state.rotZ = 0;
      state.scale = 96;
      setMotionPreset('static');
      apply3DTransform();
    });

    // Push Notification Trigger
    document.getElementById('btn-send-notif').addEventListener('click', () => {
      const app = document.getElementById('notif-input-app').value;
      const title = document.getElementById('notif-input-title').value;
      const body = document.getElementById('notif-input-body').value;
      os.triggerNotification(app, title, body);
    });

    // Chat & Call Director
    document.getElementById('director-contact').addEventListener('input', (e) => {
      os.setContactName(e.target.value);
    });

    document.getElementById('btn-add-chat').addEventListener('click', () => {
      const sender = document.getElementById('director-sender').value;
      const input = document.getElementById('director-msg');
      if (!input.value.trim()) return;
      os.openScreen('messages');
      os.addChatMessage(sender, input.value);
      input.value = '';
    });

    document.getElementById('btn-play-chat').addEventListener('click', () => os.playChatDemo());
    document.getElementById('btn-trigger-call').addEventListener('click', () => os.startIncomingCall());
    document.getElementById('btn-clear-chat').addEventListener('click', () => {
      state.chatMessages = [];
      os.renderChat();
      os.openScreen('messages');
    });

    // Topbar Tools
    const cropBtn = document.getElementById('btn-crop-mode');
    const recBtn = document.getElementById('btn-record');

    cropBtn.addEventListener('click', () => {
      cropMode = cropMode === 'phone' ? 'stage' : 'phone';
      cropBtn.querySelector('span').textContent = cropMode === 'phone' ? 'Crop: Phone' : 'Crop: Stage';
      showToast(cropMode === 'phone' ? 'Capture cropped to Phone Only' : 'Capture set to Full Stage');
    });

    [cropBtn, recBtn].forEach((el) => {
      el.addEventListener('mouseenter', () => {
        if (cropMode === 'phone' && !document.body.classList.contains('is-recording')) {
          document.body.classList.add('show-crop-guide');
        }
      });
      el.addEventListener('mouseleave', () => {
        document.body.classList.remove('show-crop-guide');
      });
    });

    document.getElementById('btn-touch-cursor').addEventListener('click', () => toggleTouchCursor());
    document.getElementById('btn-clean-stage').addEventListener('click', () => toggleCleanStage(true));
    document.getElementById('btn-exit-clean').addEventListener('click', () => toggleCleanStage(false));
    recBtn.addEventListener('click', toggleRecording);
    document.getElementById('btn-snapshot').addEventListener('click', exportPngSnapshot);

    initDeviceCLI();

    // Keyboard Shortcuts (ignored while typing in inputs)
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      if (e.key.toLowerCase() === 'h') toggleCleanStage();
      if (e.key === 'Escape' && state.cleanStage) toggleCleanStage(false);
      if (e.key.toLowerCase() === 't') toggleTouchCursor();
    });
  }

  function initDeviceCLI() {
    const cliForm = document.getElementById('cli-form');
    const cliInput = document.getElementById('cli-input');
    const cliLog = document.getElementById('cli-log');

    function logLine(text, isErr = false) {
      const div = document.createElement('div');
      div.innerHTML = `<span class="${isErr ? 'cli-err' : 'cli-ok'}">vphone&gt;</span> ${text}`;
      cliLog.appendChild(div);
      cliLog.scrollTop = cliLog.scrollHeight;
    }

    function runCommand(raw) {
      const cmdLine = raw.trim();
      if (!cmdLine) return;
      const parts = cmdLine.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
      const cmd = (parts[0] || '').toLowerCase();
      const args = parts.slice(1).map((a) => a.replace(/^"|"$/g, ''));

      const validApps = ['lock', 'home', 'messages', 'music', 'camera', 'call', 'media', 'calculator', 'notes', 'browser', 'settings'];

      switch (cmd) {
        case 'help':
          logLine('open &lt;app&gt;, os &lt;ios|android&gt;, dark &lt;on|off&gt;, cc, switcher, search, lock, home, reboot, notify &lt;app&gt; &lt;msg&gt;, say &lt;msg&gt;, call, motion &lt;preset&gt;, bg &lt;mode&gt;, screenshot');
          break;
        case 'open':
          if (validApps.includes(args[0])) {
            os.openScreen(args[0]);
            logLine(`opened ${args[0]}`);
          } else {
            logLine(`unknown app (${validApps.join(', ')})`, true);
          }
          break;
        case 'os':
          if (args[0] === 'ios' || args[0] === 'android') {
            os.setOS(args[0]);
            logLine(`switched OS to ${args[0]}`);
          } else {
            logLine('usage: os ios | os android', true);
          }
          break;
        case 'dark':
          os.setDarkMode(args[0] !== 'off');
          logLine(`dark mode ${args[0] !== 'off' ? 'on' : 'off'}`);
          break;
        case 'cc':
          os.toggleControlCenter();
          logLine('toggled Control Center');
          break;
        case 'switcher':
          os.openAppSwitcher();
          logLine('opened App Switcher');
          break;
        case 'search':
          os.openSpotlight();
          logLine('opened Spotlight');
          break;
        case 'lock':
          os.openScreen('lock');
          logLine('locked screen');
          break;
        case 'home':
          os.openScreen('home');
          logLine('home screen');
          break;
        case 'reboot':
          os.rebootDevice();
          logLine('rebooting device...');
          break;
        case 'notify':
          os.triggerNotification(args[0] || 'Messages', state.contactName, args.slice(1).join(' ') || 'CLI Notification');
          logLine('notification triggered');
          break;
        case 'say':
          os.openScreen('messages');
          os.addChatMessage('me', args.join(' ') || 'Hello from vphone CLI!');
          logLine('sent message');
          break;
        case 'call':
          os.startIncomingCall();
          logLine('incoming call triggered');
          break;
        case 'motion':
          if (['static', 'float', 'hero', 'orbit', 'bounce'].includes(args[0])) {
            setMotionPreset(args[0]);
            logLine(`motion preset: ${args[0]}`);
          } else {
            logLine('presets: static, float, hero, orbit, bounce', true);
          }
          break;
        case 'bg':
          setStageBackground(args[0] || 'studio-dark');
          logLine(`background: ${args[0] || 'studio-dark'}`);
          break;
        case 'screenshot':
          exportPngSnapshot();
          logLine('captured 2x PNG');
          break;
        default:
          logLine(`unknown command "${cmd}" — type help`, true);
      }
    }

    cliForm.addEventListener('submit', (e) => {
      e.preventDefault();
      runCommand(cliInput.value);
      cliInput.value = '';
    });

    document.getElementById('btn-cli-help').addEventListener('click', () => runCommand('help'));
  }

  function applyUrlPresets() {
    const q = new URLSearchParams(window.location.search);
    if (q.get('os') === 'ios' || q.get('os') === 'android') os.setOS(q.get('os'));
    if (q.get('finish')) os.setFinish(q.get('finish'));
    if (q.get('screen')) os.openScreen(q.get('screen'));
    if (q.get('bg')) setStageBackground(q.get('bg'));
    if (q.get('dark') === '1') os.setDarkMode(true);
    if (q.has('rotX')) state.rotX = Number(q.get('rotX')) || 0;
    if (q.has('rotY')) state.rotY = Number(q.get('rotY')) || 0;
    if (q.has('rotZ')) state.rotZ = Number(q.get('rotZ')) || 0;
    if (q.get('cc') === '1') os.toggleControlCenter(true);
    apply3DTransform();
  }

  document.addEventListener('DOMContentLoaded', () => {
    os.init();
    apply3DTransform();
    initStageDrag();
    bindStudioControls();
    applyUrlPresets();
  });
})(window);
