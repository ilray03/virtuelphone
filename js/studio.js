(function (global) {
  const { state, showToast, os } = global.VirtuelPhone;

  const studioStage = document.getElementById('studio-stage');
  const motionRig = document.getElementById('phone-motion-rig');
  const wrapper3D = document.getElementById('phone-3d-wrapper');
  const touchCursor = document.getElementById('touch-cursor');

  let mediaRecorder = null;
  let recordedChunks = [];
  let captureStream = null;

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

  /* Screen / Tab WebM Video Recorder */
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

    try {
      captureStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 60, displaySurface: 'browser' },
        audio: false,
        preferCurrentTab: true
      });

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      recordedChunks = [];
      mediaRecorder = new MediaRecorder(captureStream, { mimeType });

      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
      };

      mediaRecorder.onstop = () => {
        if (captureStream) {
          captureStream.getTracks().forEach((t) => t.stop());
          captureStream = null;
        }
        recBtn.classList.remove('recording');
        recLabel.textContent = 'Record';
        cleanBadge.classList.add('hidden');

        if (recordedChunks.length > 0) {
          const blob = new Blob(recordedChunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `virtuelphone-${state.os}-${Date.now()}.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast('Video downloaded (.webm)');
        }
      };

      captureStream.getVideoTracks()[0].addEventListener('ended', () => {
        if (mediaRecorder && mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
      });

      mediaRecorder.start(250);
      recBtn.classList.add('recording');
      recLabel.textContent = 'Stop';
      cleanBadge.classList.remove('hidden');
      showToast('Recording started — press H for Clean Stage!');
    } catch (err) {
      showToast('Recording cancelled');
    }
  }

  /* PNG Snapshot Export via SVG foreignObject */
  async function exportPngSnapshot() {
    const rect = studioStage.getBoundingClientRect();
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

    const clone = studioStage.cloneNode(true);
    const hint = clone.querySelector('.stage-hint');
    if (hint) hint.remove();
    const cleanBar = clone.querySelector('.clean-exit-bar');
    if (cleanBar) cleanBar.remove();
    const cursor = clone.querySelector('.touch-cursor');
    if (cursor) cursor.remove();

    clone.style.width = `${width}px`;
    clone.style.height = `${height}px`;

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
        a.download = `virtuelphone-${state.os}-${Date.now()}.png`;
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
    document.querySelectorAll('.quick-screens .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => os.openScreen(btn.dataset.screen));
    });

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
    document.getElementById('btn-touch-cursor').addEventListener('click', () => toggleTouchCursor());
    document.getElementById('btn-clean-stage').addEventListener('click', () => toggleCleanStage(true));
    document.getElementById('btn-exit-clean').addEventListener('click', () => toggleCleanStage(false));
    document.getElementById('btn-record').addEventListener('click', toggleRecording);
    document.getElementById('btn-snapshot').addEventListener('click', exportPngSnapshot);

    // Keyboard Shortcuts (ignored while typing in inputs)
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      if (e.key.toLowerCase() === 'h') toggleCleanStage();
      if (e.key === 'Escape' && state.cleanStage) toggleCleanStage(false);
      if (e.key.toLowerCase() === 't') toggleTouchCursor();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    os.init();
    apply3DTransform();
    initStageDrag();
    bindStudioControls();
  });
})(window);
