import { BOY_AVATAR_DATA_URI } from './generated/portraitAssets.js';
import { GrinchChaseGame } from './game.js';

const $ = (id) => document.getElementById(id);

const canvas = $('game-canvas');
const hud = $('hud');
const minimapWrap = $('minimap-wrap');
const minimapCanvas = $('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const controlsBar = $('controls-bar');
const touchControls = $('touch-controls');
const btnTouchDash = $('btn-touch-dash');
const btnTouchSnow = $('btn-touch-snow');
const touchSnowBadge = $('touch-snow-badge');
const btnTouchToggle = $('btn-touch-toggle');
const titleHints = $('title-hints');
const titleOverlay = $('title-overlay');
const endOverlay = $('end-overlay');
const webglFallback = $('webgl-fallback');
const bubbleLayer = $('bubble-layer');

const staminaFill = $('stamina-fill');
const snowballPips = $('snowball-pips');
const catchPips = $('catch-pips');
const timerDisplay = $('timer-display');
const scoreDisplay = $('score-display');
const camLabel = $('cam-label');
const muteGlyph = $('mute-glyph');

// Populate portrait medallions from bundled data URI
$('hud-avatar').src = BOY_AVATAR_DATA_URI;
$('title-avatar').src = BOY_AVATAR_DATA_URI;
$('end-avatar').src = BOY_AVATAR_DATA_URI;

// Build static pip DOM elements once
const snowPipEls = [];
for (let i = 0; i < 5; i++) {
  const pip = document.createElement('span');
  pip.className = 'snow-pip';
  snowballPips.appendChild(pip);
  snowPipEls.push(pip);
}

const catchPipEls = [];
for (let i = 0; i < 5; i++) {
  const pip = document.createElement('span');
  pip.className = 'gift-pip';
  pip.textContent = '🎁';
  catchPips.appendChild(pip);
  catchPipEls.push(pip);
}

function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

function drawMinimap(data) {
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const scale = (w / 2 - 6) / data.arenaRadius;

  minimapCtx.clearRect(0, 0, w, h);

  // Arena snow disc
  minimapCtx.fillStyle = 'rgba(20, 42, 78, 0.88)';
  minimapCtx.beginPath();
  minimapCtx.arc(cx, cy, w / 2 - 2, 0, Math.PI * 2);
  minimapCtx.fill();

  // Concentric path guide
  minimapCtx.strokeStyle = 'rgba(180, 212, 255, 0.25)';
  minimapCtx.lineWidth = 1.5;
  minimapCtx.beginPath();
  minimapCtx.arc(cx, cy, 14.5 * scale, 0, Math.PI * 2);
  minimapCtx.stroke();

  // Grand tree at center
  minimapCtx.fillStyle = '#258c4b';
  minimapCtx.beginPath();
  minimapCtx.arc(cx, cy, 3.2 * scale, 0, Math.PI * 2);
  minimapCtx.fill();
  minimapCtx.fillStyle = '#ffd84d';
  minimapCtx.beginPath();
  minimapCtx.arc(cx, cy, 2.5, 0, Math.PI * 2);
  minimapCtx.fill();

  // Cocoa mugs
  minimapCtx.fillStyle = '#ff9f43';
  for (const c of data.cocoa) {
    minimapCtx.beginPath();
    minimapCtx.arc(cx + c.x * scale, cy + c.z * scale, 3.4, 0, Math.PI * 2);
    minimapCtx.fill();
  }

  // Presents
  minimapCtx.fillStyle = '#ffe066';
  for (const p of data.presents) {
    minimapCtx.fillRect(cx + p.x * scale - 2.6, cy + p.z * scale - 2.6, 5.2, 5.2);
  }

  // Pulsing Grinch dot
  const pulse = 4.6 + Math.sin(performance.now() * 0.01) * 1.4;
  minimapCtx.fillStyle = 'rgba(132, 240, 61, 0.35)';
  minimapCtx.beginPath();
  minimapCtx.arc(cx + data.grinch.x * scale, cy + data.grinch.z * scale, pulse + 2.8, 0, Math.PI * 2);
  minimapCtx.fill();
  minimapCtx.fillStyle = '#84f03d';
  minimapCtx.beginPath();
  minimapCtx.arc(cx + data.grinch.x * scale, cy + data.grinch.z * scale, 4.4, 0, Math.PI * 2);
  minimapCtx.fill();

  // Boy dot
  minimapCtx.fillStyle = '#62e5ff';
  minimapCtx.strokeStyle = '#ffffff';
  minimapCtx.lineWidth = 1.6;
  minimapCtx.beginPath();
  minimapCtx.arc(cx + data.boy.x * scale, cy + data.boy.z * scale, 4.2, 0, Math.PI * 2);
  minimapCtx.fill();
  minimapCtx.stroke();
}

let manualTouchOverride = null; // null = auto-detect, true = forced on, false = forced off
let sawRealTouch = false;

function detectMobilePhone() {
  if (sawRealTouch) return true;
  if (navigator.userAgentData && navigator.userAgentData.mobile === true) return true;
  const ua = navigator.userAgent || '';
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)) return true;
  if (window.matchMedia && (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(hover: none)').matches)) {
    return true;
  }
  const hasTouch = (navigator.maxTouchPoints > 0) || ('ontouchstart' in window);
  if (hasTouch && Math.min(window.innerWidth, window.innerHeight) <= 900) return true;
  if (window.innerWidth <= 768 || (window.innerHeight <= 480 && window.innerWidth <= 960)) return true;
  return false;
}

function isMobileControlsEnabled() {
  if (manualTouchOverride !== null) return manualTouchOverride;
  return detectMobilePhone();
}

const DESKTOP_HINTS_HTML = '<span><kbd>WASD</kbd>/<kbd>Arrows</kbd> Move</span><span><kbd>Space</kbd> Dash</span><span><kbd>F</kbd> Snowball</span>';
const MOBILE_HINTS_HTML = '<span>🕹 Thumbstick Move</span><span>⚡ Dash</span><span>❄ Snowball</span>';

let game;
function syncControlModeUI() {
  const mobile = isMobileControlsEnabled();
  document.body.classList.toggle('mobile-controls', mobile);
  titleHints.innerHTML = mobile ? MOBILE_HINTS_HTML : DESKTOP_HINTS_HTML;
  btnTouchToggle.classList.toggle('active-toggle', mobile);
  const playing = game ? game.state === 'playing' : false;
  controlsBar.classList.toggle('hidden', !playing || mobile);
  touchControls.classList.toggle('hidden', !playing || !mobile);
  game?.setMobileControlsActive(mobile);
}

// Runtime first-touch upgrade for mobile phones spoofing a desktop UA
const onFirstTouch = (e) => {
  if (e.type === 'touchstart' || e.pointerType === 'touch') {
    sawRealTouch = true;
    if (manualTouchOverride === null) syncControlModeUI();
    window.removeEventListener('touchstart', onFirstTouch);
    window.removeEventListener('pointerdown', onFirstTouch);
  }
};
window.addEventListener('touchstart', onFirstTouch, { passive: true });
window.addEventListener('pointerdown', onFirstTouch, { passive: true });

const bubbleEls = new Map();
function renderBubbles(bubbles) {
  const activeIds = new Set();
  for (const b of bubbles) {
    activeIds.add(b.id);
    let el = bubbleEls.get(b.id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'speech-bubble';
      bubbleLayer.appendChild(el);
      bubbleEls.set(b.id, el);
    }
    el.textContent = b.text;
    el.style.borderColor = b.color;
    el.style.left = `${b.x.toFixed(1)}px`;
    el.style.top = `${b.y.toFixed(1)}px`;
    el.style.opacity = `${b.opacity.toFixed(2)}`;
  }
  for (const [id, el] of bubbleEls.entries()) {
    if (!activeIds.has(id)) {
      el.remove();
      bubbleEls.delete(id);
    }
  }
}

let lastHudData = null;

try {
  game = new GrinchChaseGame(canvas, {
    onStateChange(state) {
      const playing = state === 'playing';
      hud.classList.toggle('hidden', !playing);
      minimapWrap.classList.toggle('hidden', !playing);
      titleOverlay.classList.toggle('hidden', state !== 'title');
      endOverlay.classList.toggle('hidden', state !== 'victory' && state !== 'gameover');
      syncControlModeUI();

      if (state === 'victory' || state === 'gameover') {
        const won = state === 'victory';
        $('end-title').textContent = won ? 'Christmas Saved!' : 'Time’s Up!';
        $('end-subtitle').textContent = won
          ? 'You caught the Grinch 5 times and saved every gift in Whoville!'
          : 'The Grinch slipped up Mt. Crumpit with a few gifts — try again!';
        const d = lastHudData || { score: 0, timeLeft: 0, presentsRescued: 0, snowballsLanded: 0, catches: 0 };
        $('stat-score').textContent = String(d.score);
        $('stat-time').textContent = formatTime(d.timeLeft);
        $('stat-gifts').textContent = `${d.presentsRescued + d.catches * 3}`;
        $('stat-snow').textContent = String(d.snowballsLanded);
        let rank = 'RANK B';
        if (won && d.score >= 4200) rank = 'RANK S';
        else if (won && d.score >= 3000) rank = 'RANK A';
        else if (!won) rank = `${d.catches}/5 TAGS`;
        $('end-rank').textContent = rank;
      }
    },
    onHudUpdate(data) {
      lastHudData = data;
      staminaFill.style.width = `${Math.round(data.stamina)}%`;
      staminaFill.classList.toggle('cocoa', data.cocoaActive);
      timerDisplay.textContent = formatTime(data.timeLeft);
      timerDisplay.classList.toggle('low', data.timeLeft <= 15);
      scoreDisplay.textContent = String(data.score);

      for (let i = 0; i < 5; i++) {
        snowPipEls[i].classList.toggle('empty', i >= data.snowballs);
        catchPipEls[i].classList.toggle('caught', i < data.catches);
      }

      // Update mobile touch button states & snowball ammo badge
      touchSnowBadge.textContent = String(data.snowballs);
      btnTouchSnow.classList.toggle('disabled', data.snowballs <= 0);
      btnTouchDash.classList.toggle('disabled', data.stamina < 38);
      btnTouchDash.classList.toggle('cocoa-glow', data.cocoaActive);

      drawMinimap(data);
    },
    onCameraMode(mode) {
      camLabel.textContent = mode === 'follow' ? 'Follow' : '3/4';
    },
    onMuteChange(muted) {
      muteGlyph.textContent = muted ? '🔇' : '🔊';
    },
    onBubbles: renderBubbles,
    onWebGLLost() {
      webglFallback.classList.remove('hidden');
    },
  });
  syncControlModeUI();
  game.init().catch((err) => {
    console.error('Failed to init game:', err);
    webglFallback.classList.remove('hidden');
  });
} catch (err) {
  console.error('WebGL initialization failed:', err);
  webglFallback.classList.remove('hidden');
}

// Button bindings
$('btn-start').addEventListener('click', () => game?.startGame());
$('btn-play-again').addEventListener('click', () => game?.startGame());
$('btn-restart-hud').addEventListener('click', () => game?.startGame());
$('btn-cam').addEventListener('click', () => game?.toggleCameraMode());
$('btn-mute').addEventListener('click', () => game?.toggleMute());
btnTouchToggle.addEventListener('click', () => {
  manualTouchOverride = !isMobileControlsEnabled();
  syncControlModeUI();
});

btnTouchDash.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (typeof navigator.vibrate === 'function') navigator.vibrate(15);
  game?.triggerDash();
});
btnTouchSnow.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (typeof navigator.vibrate === 'function') navigator.vibrate(15);
  game?.triggerThrowSnowball();
});

// Virtual joystick touch logic (multi-touch safe alongside Dash & Snowball buttons)
const joyZone = $('joystick-zone');
const joyKnob = $('joystick-knob');
let joyPointerId = null;

function updateJoystick(clientX, clientY) {
  const rect = joyZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.36;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joyKnob.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
  game?.setTouchMove(dx / maxR, dy / maxR, true);
}

joyZone.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  joyPointerId = e.pointerId;
  joyZone.classList.add('active');
  try { joyZone.setPointerCapture(e.pointerId); } catch {}
  updateJoystick(e.clientX, e.clientY);
});

joyZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyPointerId) return;
  updateJoystick(e.clientX, e.clientY);
});

const resetJoystick = (e) => {
  if (joyPointerId !== null && e.pointerId !== undefined && e.pointerId !== joyPointerId) return;
  joyPointerId = null;
  joyZone.classList.remove('active');
  joyKnob.style.transform = 'translate(-50%, -50%)';
  game?.setTouchMove(0, 0, false);
};
joyZone.addEventListener('pointerup', resetJoystick);
joyZone.addEventListener('pointercancel', resetJoystick);

window.addEventListener('resize', syncControlModeUI);
window.addEventListener('orientationchange', () => {
  setTimeout(syncControlModeUI, 120);
});
