import './index.css';
import { createDecartClient, models } from '@decartai/sdk';

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
let settings = { apiKey: '', usingDefaultKey: true, lastPrompt: '', model: 'lucy-latest' };
let localStream = null;
let realtimeClient = null;
let connecting = false;
let live = false;
let obsMode = false;
let refImage = null; // File the user uploaded to guide the look

const PRESETS = [
  { label: 'Anime Hero', text: 'Substitute the character with an anime-style hero with spiky silver hair and glowing blue eyes.' },
  { label: 'Renaissance', text: 'Substitute the character with a Renaissance oil painting portrait.' },
  { label: 'Cyberpunk', text: 'Turn the person into a neon cyberpunk character with glowing facial tattoos and chrome implants.' },
  { label: 'Pixar 3D', text: 'Transform the person into a Pixar-style 3D animated character with big expressive eyes.' },
  { label: 'Zombie', text: 'Transform the person into a realistic movie zombie with pale decayed skin.' },
  { label: 'Old Wizard', text: 'Transform the person into a wise old wizard with a long white beard and a pointed hat.' },
];

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function setStatus(text, state) {
  $('statusText').textContent = text;
  $('statusDot').className = 'status-dot ' + (state || '');
}

let toastTimer = null;
function toast(msg, isError) {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast' + (isError ? ' error' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 4000);
}

// ---------------------------------------------------------------------------
// Camera enumeration / preview
// ---------------------------------------------------------------------------
async function listCameras(selectedId) {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const cams = devices.filter((d) => d.kind === 'videoinput');
  const sel = $('cameraSelect');
  const current = selectedId || sel.value;
  sel.innerHTML = '';
  cams.forEach((cam, i) => {
    const opt = document.createElement('option');
    opt.value = cam.deviceId;
    opt.textContent = cam.label || `Camera ${i + 1}`;
    if (cam.deviceId === current) opt.selected = true;
    sel.appendChild(opt);
  });
  return cams;
}

async function startPreview(deviceId) {
  if (localStream) localStream.getTracks().forEach((t) => t.stop());
  const model = models.realtime(settings.model);
  const constraints = {
    video: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      width: model.width,
      height: model.height,
      frameRate: typeof model.fps === 'number' ? model.fps : undefined,
    },
    audio: false,
  };
  localStream = await navigator.mediaDevices.getUserMedia(constraints);
  $('localVideo').srcObject = localStream;
  await listCameras(deviceId); // labels populate only after permission granted
}

// ---------------------------------------------------------------------------
// Realtime session
// ---------------------------------------------------------------------------
async function goLive() {
  if (connecting || live) return;
  const prompt = $('promptInput').value.trim() || PRESETS[0].text;
  const enhance = $('enhanceToggle').checked;

  if (!localStream) {
    toast('No camera stream. Check camera permissions.', true);
    return;
  }

  connecting = true;
  $('btnStart').disabled = true;
  setStatus('Connecting…', 'connecting');
  $('outputOverlay').classList.remove('hidden');
  $('outputOverlay').querySelector('p').textContent = 'Connecting to Decart AI…';

  try {
    const client = createDecartClient({ apiKey: settings.apiKey });
    const model = models.realtime(settings.model);

    const initialState = { prompt: { text: prompt, enhance } };
    if (refImage) initialState.image = refImage;

    realtimeClient = await client.realtime.connect(localStream, {
      model,
      mirror: 'auto',
      initialState,
      onRemoteStream: (remoteStream) => {
        $('remoteVideo').srcObject = remoteStream;
        $('outputOverlay').classList.add('hidden');
      },
      onConnectionChange: (state) => {
        if (state === 'connected') {
          live = true;
          connecting = false;
          setStatus('Live', 'live');
          $('btnStop').disabled = false;
          $('btnApply').disabled = false;
          $('btnStart').disabled = true;
        } else if (state === 'reconnecting') {
          setStatus('Reconnecting…', 'connecting');
        } else if (state === 'disconnected') {
          handleDisconnected();
        }
      },
    });

    realtimeClient.on('error', (err) => {
      console.error('Realtime error:', err);
      toast('Stream error: ' + (err?.message || 'unknown'), true);
    });

    window.refly.saveSettings({ lastPrompt: prompt }); // persist for next launch
  } catch (err) {
    console.error(err);
    connecting = false;
    $('btnStart').disabled = false;
    setStatus('Error', 'error');
    $('outputOverlay').querySelector('p').textContent = 'Failed to connect';
    const msg = String(err?.message || err);
    if (/key|auth|401|403|unauthor/i.test(msg)) {
      toast('Connection failed — check your API key in Settings.', true);
      openSettings();
    } else {
      toast('Could not start: ' + msg, true);
    }
  }
}

function handleDisconnected() {
  live = false;
  connecting = false;
  setStatus('Idle', '');
  $('btnStart').disabled = false;
  $('btnStop').disabled = true;
  $('btnApply').disabled = true;
}

function stopLive() {
  if (realtimeClient) {
    try { realtimeClient.disconnect(); } catch {}
    realtimeClient = null;
  }
  $('remoteVideo').srcObject = null;
  $('outputOverlay').classList.remove('hidden');
  $('outputOverlay').querySelector('p').innerHTML = 'Press <b>Start</b> to go live';
  handleDisconnected();
}

async function applyPrompt() {
  if (!realtimeClient || !live) return;
  const prompt = $('promptInput').value.trim();
  if (!prompt) return;
  try {
    await realtimeClient.setPrompt(prompt, { enhance: $('enhanceToggle').checked });
    window.refly.saveSettings({ lastPrompt: prompt });
    toast('Prompt applied');
  } catch (err) {
    toast('Failed to apply prompt: ' + (err?.message || err), true);
  }
}

// ---------------------------------------------------------------------------
// Reference image upload
// ---------------------------------------------------------------------------
async function onImagePicked(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    toast('Please choose an image file.', true);
    return;
  }
  if (file.size > 12 * 1024 * 1024) {
    toast('Image too large (max 12 MB).', true);
    return;
  }
  refImage = file;

  const thumb = $('refThumb');
  const preview = $('refPreview');
  preview.src = URL.createObjectURL(file);
  thumb.classList.remove('empty');
  $('refThumbText').textContent = '';
  $('btnClearImage').disabled = false;

  // If already live, push the new reference image immediately.
  if (live && realtimeClient) {
    try {
      await realtimeClient.setImage(file);
      toast('Reference image applied');
    } catch (err) {
      toast('Failed to apply image: ' + (err?.message || err), true);
    }
  } else {
    toast('Reference image ready — it applies when you go live');
  }
}

async function clearImage() {
  refImage = null;
  const preview = $('refPreview');
  if (preview.src) URL.revokeObjectURL(preview.src);
  preview.removeAttribute('src');
  $('refThumb').classList.add('empty');
  $('refThumbText').textContent = 'No image';
  $('btnClearImage').disabled = true;
  if (live && realtimeClient) {
    try { await realtimeClient.setImage(null); } catch {}
  }
}

// ---------------------------------------------------------------------------
// OBS output mode (hide UI chrome so OBS captures only the output feed)
// ---------------------------------------------------------------------------
function toggleObsMode() {
  obsMode = !obsMode;
  document.body.classList.toggle('obs-mode', obsMode);
  $('btnObs').classList.toggle('active', obsMode);
  window.refly.setOutputMode(obsMode);
  if (obsMode) toast('OBS Mode on — capture the “Refly Flow” window in OBS. Press Esc to exit.');
}

// ---------------------------------------------------------------------------
// Settings modal
// ---------------------------------------------------------------------------
function openSettings() {
  $('apiKeyInput').value = settings.usingDefaultKey ? '' : settings.apiKey;
  $('keyHint').textContent = settings.usingDefaultKey
    ? 'Currently using the built-in shared key. Add your own for reliable, private usage.'
    : 'Using your saved API key.';
  $('modelSelect').value = settings.model;
  $('settingsModal').classList.remove('hidden');
}

function closeSettings() {
  $('settingsModal').classList.add('hidden');
}

async function saveSettings() {
  const apiKey = $('apiKeyInput').value.trim();
  const model = $('modelSelect').value;
  await window.refly.saveSettings({ apiKey, model });
  settings = await window.refly.getSettings();
  closeSettings();
  toast('Settings saved');
  try { await startPreview($('cameraSelect').value); } catch {}
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
function buildPresets() {
  const wrap = $('presets');
  PRESETS.forEach((p) => {
    const b = document.createElement('button');
    b.className = 'preset';
    b.textContent = p.label;
    b.onclick = () => {
      $('promptInput').value = p.text;
      if (live) applyPrompt();
    };
    wrap.appendChild(b);
  });
}

async function runSplash() {
  const steps = $$('.flow-node');
  const statusEl = $('splashStatus');
  const msgs = ['Booting engine…', 'Linking camera pipeline…', 'Reaching Decart AI…', 'Ready.'];
  for (let i = 0; i < steps.length; i++) {
    steps[i].classList.add('active');
    statusEl.textContent = msgs[i] || '';
    await wait(550);
  }
  statusEl.textContent = msgs[3];
  await wait(450);
  $('splash').classList.add('fade-out');
  await wait(500);
  const splash = $('splash');
  if (splash) splash.remove();
  $('app').classList.remove('hidden');
}

async function init() {
  buildPresets();

  $('btnStart').onclick = goLive;
  $('btnStop').onclick = stopLive;
  $('btnApply').onclick = applyPrompt;
  $('btnObs').onclick = toggleObsMode;
  $('btnSettings').onclick = openSettings;
  $('btnCloseSettings').onclick = closeSettings;
  $('btnSaveSettings').onclick = saveSettings;
  $('cameraSelect').onchange = (e) =>
    startPreview(e.target.value).catch((err) => toast(String(err), true));
  $('btnUpload').onclick = () => $('fileInput').click();
  $('btnClearImage').onclick = clearImage;
  $('fileInput').onchange = (e) => onImagePicked(e.target.files[0]);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && obsMode) toggleObsMode();
  });

  settings = await window.refly.getSettings();
  if (settings.lastPrompt) $('promptInput').value = settings.lastPrompt;

  const splashDone = runSplash();
  try {
    await startPreview();
    setStatus('Idle', '');
  } catch (err) {
    console.error(err);
    setStatus('No camera', 'error');
    toast('Camera unavailable: ' + (err?.message || err) + '. Check OS camera permissions.', true);
  }
  await splashDone;
}

window.addEventListener('DOMContentLoaded', init);
