import * as THREE from 'three';
import { BOY_HEAD_DATA_URI } from './generated/portraitAssets.js';
import { loadDataUriTexture, createIceSlickTexture } from './textures.js';
import { createBoyCharacter, updateBoyAnimation, createGrinchCharacter, updateGrinchAnimation } from './characters.js';
import { buildWorld, ARENA_RADIUS } from './world.js';
import { ParticleSystem } from './vfx.js';
import { SoundFX } from './audio.js';

const MAX_CATCHES = 5;
const START_TIME = 90.0;
const BOY_RADIUS = 0.52;
const GRINCH_RADIUS = 0.62;
const PLAY_LIMIT = ARENA_RADIUS - 1.4; // 27.6

const GRINCH_TAUNTS = ['HEH HEH!', 'TOO SLOW!', 'MY PRESENTS!', 'CATCH ME!', 'BYE BYE!'];

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * clamp(t, 0, 1);
}

export class GrinchChaseGame {
  constructor(canvas, uiCallbacks) {
    this.canvas = canvas;
    this.ui = uiCallbacks;
    this.sound = new SoundFX();

    this.state = 'loading'; // loading | title | playing | victory | gameover
    this.cameraMode = 'chase34'; // chase34 | follow
    this.time = 0;
    this.lastFrame = 0;
    this.fps = 60;
    this._fpsAccum = 0;
    this._fpsFrames = 0;
    this._rafId = null;
    this._disposed = false;
    this.mobileControlsActive = false;

    // Gameplay counters
    this.catches = 0;
    this.score = 0;
    this.timeLeft = START_TIME;
    this.presentsRescued = 0;
    this.snowballsLanded = 0;
    this.stamina = 100;
    this.snowballs = 5;
    this.snowballRegen = 0;
    this.hitStopTimer = 0;
    this.screenShake = 0;
    this.zoomPulse = 0;
    this.smokeTimer = 0;
    this.fireworkTimer = 0;

    // Boy physics state
    this.boyState = {
      x: -2.0,
      z: 12.2,
      vx: 0,
      vz: 0,
      yaw: 0.28,
      dashTimer: 0,
      dashDirX: 0,
      dashDirZ: 1,
      cocoaTimer: 0,
      slipTimer: 0,
      bumpSlowTimer: 0,
      stepTimer: 0,
      throwCooldown: 0,
      onIce: false,
    };

    // Grinch AI state
    this.grinchState = {
      x: 3.1,
      z: 7.4,
      vx: 0,
      vz: 0,
      yaw: -0.45,
      orbitDir: 1,
      orbitSwitchTimer: 4.5,
      stunTimer: 0,
      slowTimer: 0,
      tauntTimer: 2.5,
      jukeTimer: 0,
      jukeActiveTimer: 0,
      ornamentTimer: 4.2,
      iceTimer: 5.0,
      stepTimer: 0,
      graceTimer: 0,
    };

    // Input state
    this.keys = new Set();
    this.touchMove = { x: 0, y: 0, active: false };

    // Dynamic world entities
    this.presents = [];
    this.cocoaMugs = [];
    this.snowballPiles = [];
    this.thrownSnowballs = [];
    this.ornaments = [];
    this.iceSlicks = [];
    this.bubbles = []; // { id, text, color, worldPos: Vector3, timer, maxTimer, isBoy }
    this._bubbleSeq = 1;

    this._cocoaRespawnTimer = 6;
    this._pileRespawnTimer = 8;

    this._camPos = new THREE.Vector3(-0.2, 2.5, 18.0);
    this._camLook = new THREE.Vector3(0.4, 1.5, 7.5);
    this._tmpVec3 = new THREE.Vector3();
    this._tmpForward = new THREE.Vector3();
    this._tmpRight = new THREE.Vector3();

    this._initRendererAndScene();
    this._bindEvents();
    this._exposeDebugAccessor();
  }

  _initRendererAndScene() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x162b4d);
    this.scene.fog = new THREE.FogExp2(0x213b66, 0.0082);

    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.25, 220);
    this.handleResize();

    this.world = buildWorld(this.scene);
    this.iceTex = createIceSlickTexture();
    this.vfx = new ParticleSystem(this.scene, this._makeSoftTex(), 380);
  }

  _makeSoftTex() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  async init() {
    const headTex = await loadDataUriTexture(BOY_HEAD_DATA_URI);
    this.boy = createBoyCharacter(headTex);
    this.scene.add(this.boy.root);

    this.grinch = createGrinchCharacter();
    this.scene.add(this.grinch.root);

    this._positionTitleShowcase();
    this.state = 'title';
    this.ui.onStateChange?.(this.state);
    this.lastFrame = performance.now();
    this._loop(this.lastFrame);
  }

  _positionTitleShowcase() {
    this.boyState.x = -1.85;
    this.boyState.z = 12.8;
    this.boyState.yaw = 0.24;
    this.boy.root.position.set(this.boyState.x, 0, this.boyState.z);
    this.boy.root.rotation.y = this.boyState.yaw;

    this.grinchState.x = 2.35;
    this.grinchState.z = 9.2;
    this.grinchState.yaw = -0.45;
    this.grinch.root.position.set(this.grinchState.x, 0, this.grinchState.z);
    this.grinch.root.rotation.y = this.grinchState.yaw;

    this._camPos.set(-0.15, 2.35, 18.8);
    this._camLook.set(0.2, 1.15, 8.2);
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camLook);
  }

  startGame() {
    this.sound.unlock();
    this._clearDynamicEntities();

    this.catches = 0;
    this.score = 0;
    this.timeLeft = START_TIME;
    this.presentsRescued = 0;
    this.snowballsLanded = 0;
    this.stamina = 100;
    this.snowballs = 5;
    this.snowballRegen = 0;
    this.hitStopTimer = 0;
    this.screenShake = 0;
    this.zoomPulse = 0;

    this.boyState.x = 0;
    this.boyState.z = 15.8;
    this.boyState.vx = 0;
    this.boyState.vz = 0;
    this.boyState.yaw = Math.PI;
    this.boyState.dashTimer = 0;
    this.boyState.cocoaTimer = 0;
    this.boyState.slipTimer = 0;
    this.boyState.bumpSlowTimer = 0;
    this.boyState.throwCooldown = 0;
    this.boyState.onIce = false;

    this.grinchState.x = 11.5;
    this.grinchState.z = -8.5;
    this.grinchState.vx = 0;
    this.grinchState.vz = 0;
    this.grinchState.yaw = 0;
    this.grinchState.orbitDir = Math.random() > 0.5 ? 1 : -1;
    this.grinchState.orbitSwitchTimer = 4.0;
    this.grinchState.stunTimer = 0;
    this.grinchState.slowTimer = 0;
    this.grinchState.tauntTimer = 2.0;
    this.grinchState.jukeTimer = 3.0;
    this.grinchState.jukeActiveTimer = 0;
    this.grinchState.ornamentTimer = 4.0;
    this.grinchState.iceTimer = 5.0;
    this.grinchState.graceTimer = 0;

    this.boy.root.position.set(this.boyState.x, 0, this.boyState.z);
    this.boy.root.rotation.y = this.boyState.yaw;
    this.grinch.root.position.set(this.grinchState.x, 0, this.grinchState.z);

    // Seed initial helpful pickups
    this._spawnCocoaMug();
    this._spawnCocoaMug();
    this._spawnSnowballPile();
    this._spawnPresent(8.5, 4.5);
    this._spawnPresent(-11.0, -2.5);

    this.state = 'playing';
    this._addBubble('HEH HEH! CATCH ME!', '#84f03d', this.grinchState.x, 2.75, this.grinchState.z, 2.0, false);
    this.sound.grinchLaugh();
    this.ui.onStateChange?.(this.state);
    this._emitHud();
  }

  _clearDynamicEntities() {
    for (const arr of [this.presents, this.cocoaMugs, this.snowballPiles, this.thrownSnowballs, this.ornaments, this.iceSlicks]) {
      for (const item of arr) {
        this.scene.remove(item.mesh);
      }
      arr.length = 0;
    }
    this.bubbles.length = 0;
    this.ui.onBubbles?.([]);
  }

  toggleCameraMode() {
    this.cameraMode = this.cameraMode === 'chase34' ? 'follow' : 'chase34';
    this.ui.onCameraMode?.(this.cameraMode);
    return this.cameraMode;
  }

  toggleMute() {
    const m = this.sound.toggleMute();
    this.ui.onMuteChange?.(m);
    return m;
  }

  setTouchMove(nx, ny, active) {
    this.touchMove.x = clamp(nx, -1, 1);
    this.touchMove.y = clamp(ny, -1, 1);
    this.touchMove.active = active;
  }

  setMobileControlsActive(active) {
    this.mobileControlsActive = !!active;
  }

  triggerDash() {
    if (this.state !== 'playing') return;
    this.sound.unlock();
    if (this.boyState.dashTimer > 0 || this.stamina < 38 || this.boyState.slipTimer > 0) return;
    this.stamina -= 38;
    this.boyState.dashTimer = 0.32;
    const { ix, iz } = this._getMoveInput();
    if (Math.hypot(ix, iz) > 0.1) {
      this.boyState.dashDirX = ix;
      this.boyState.dashDirZ = iz;
      this.boyState.yaw = Math.atan2(ix, iz);
    } else {
      this.boyState.dashDirX = Math.sin(this.boyState.yaw);
      this.boyState.dashDirZ = Math.cos(this.boyState.yaw);
    }
    this.vfx.burstDash(this.boyState.x, 0.35, this.boyState.z);
    this.sound.dash();
  }

  triggerThrowSnowball() {
    if (this.state !== 'playing') return;
    this.sound.unlock();
    if (this.snowballs <= 0 || this.boyState.throwCooldown > 0) return;
    this.snowballs -= 1;
    this.boyState.throwCooldown = 0.28;

    // Smart aim-assist toward Grinch so throws feel super rewarding!
    const dx = this.grinchState.x - this.boyState.x;
    const dz = this.grinchState.z - this.boyState.z;
    const dist = Math.hypot(dx, dz) || 1;
    const leadT = Math.min(0.45, dist / 24);
    const tx = this.grinchState.x + this.grinchState.vx * leadT * 0.55;
    const tz = this.grinchState.z + this.grinchState.vz * leadT * 0.55;
    const adx = tx - this.boyState.x;
    const adz = tz - this.boyState.z;
    const adist = Math.hypot(adx, adz) || 1;

    const speed = 22.5;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbce8ff, emissiveIntensity: 0.35, roughness: 0.45 })
    );
    const sx = this.boyState.x + (adx / adist) * 0.55;
    const sz = this.boyState.z + (adz / adist) * 0.55;
    mesh.position.set(sx, 1.28, sz);
    mesh.castShadow = true;
    this.scene.add(mesh);

    const flightTime = clamp(adist / speed, 0.14, 1.2);
    const gravity = -12.0;
    const vy = (1.15 - 1.28 - 0.5 * gravity * flightTime * flightTime) / flightTime;

    this.thrownSnowballs.push({
      mesh,
      x: sx,
      y: 1.28,
      z: sz,
      vx: (adx / adist) * speed,
      vy,
      vz: (adz / adist) * speed,
      gravity,
      life: 1.65,
    });
    this.sound.throwSnowball();
    this._emitHud();
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      const code = e.code;
      const key = (e.key || '').toLowerCase();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      this.keys.add(code);
      if (e.repeat) return;
      if (code === 'Space') {
        if (this.state === 'playing') this.triggerDash();
      } else if (code === 'KeyF' || key === 'f' || code === 'ShiftLeft' || code === 'ShiftRight') {
        if (this.state === 'playing') this.triggerThrowSnowball();
      } else if (code === 'KeyC' || key === 'c') {
        this.toggleCameraMode();
      } else if (code === 'KeyM' || key === 'm') {
        this.toggleMute();
      } else if ((code === 'KeyR' || key === 'r') && (this.state === 'playing' || this.state === 'victory' || this.state === 'gameover')) {
        this.startGame();
      }
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    this._onPointerDown = (e) => {
      if (this.state !== 'playing') return;
      if (e.pointerType === 'touch') return;
      if (e.button === 0 && e.target === this.canvas) {
        this.triggerThrowSnowball();
      }
    };
    this._onResize = () => this.handleResize();
    this._onContextLost = (e) => {
      e.preventDefault();
      this.ui.onWebGLLost?.();
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('resize', this._onResize);
    this.canvas.addEventListener('webglcontextlost', this._onContextLost);
  }

  handleResize() {
    const parent = this.canvas.parentElement;
    const w = Math.max(300, parent ? parent.clientWidth : window.innerWidth);
    const h = Math.max(300, parent ? parent.clientHeight : window.innerHeight);
    this.renderer.setSize(w, h, false);
    if (this.camera) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  }

  _getMoveInput() {
    let rawX = 0;
    let rawZ = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) rawX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) rawX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) rawZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) rawZ += 1;

    if (this.touchMove.active && Math.hypot(this.touchMove.x, this.touchMove.y) > 0.08) {
      rawX += this.touchMove.x;
      rawZ += this.touchMove.y;
    }

    const mag = Math.hypot(rawX, rawZ);
    if (mag < 0.05) return { ix: 0, iz: 0, mag: 0 };
    const norm = Math.min(1, mag);
    const lx = rawX / mag;
    const lz = rawZ / mag;

    // Camera-relative world direction (flattened onto XZ)
    this.camera.getWorldDirection(this._tmpForward);
    this._tmpForward.y = 0;
    if (this._tmpForward.lengthSq() < 0.001) this._tmpForward.set(0, 0, -1);
    this._tmpForward.normalize();
    this._tmpRight.crossVectors(this._tmpForward, THREE.Object3D.DEFAULT_UP).normalize();

    const ix = (this._tmpRight.x * lx + this._tmpForward.x * (-lz)) * norm;
    const iz = (this._tmpRight.z * lx + this._tmpForward.z * (-lz)) * norm;
    return { ix, iz, mag: norm };
  }

  _resolveCollisions(entity, radius) {
    // Obstacles
    for (const o of this.world.obstacles) {
      const dx = entity.x - o.x;
      const dz = entity.z - o.z;
      const minD = radius + o.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.001;
        const push = minD - d;
        entity.x += (dx / d) * push;
        entity.z += (dz / d) * push;
      }
    }
    // Arena boundary circle
    const rDist = Math.hypot(entity.x, entity.z);
    if (rDist > PLAY_LIMIT) {
      entity.x = (entity.x / rDist) * PLAY_LIMIT;
      entity.z = (entity.z / rDist) * PLAY_LIMIT;
    }
  }

  _findOpenSpot(minR = 6.5, maxR = 23.5) {
    for (let tries = 0; tries < 24; tries++) {
      const a = Math.random() * Math.PI * 2;
      const r = minR + Math.random() * (maxR - minR);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      let ok = true;
      for (const o of this.world.obstacles) {
        if (Math.hypot(x - o.x, z - o.z) < o.radius + 1.8) {
          ok = false;
          break;
        }
      }
      if (ok && Math.hypot(x - this.boyState.x, z - this.boyState.z) > 4.2) {
        return { x, z };
      }
    }
    return { x: 10, z: 10 };
  }

  _spawnPresent(x, z) {
    const texList = this.world.giftTextures;
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.72, 0.84),
      new THREE.MeshStandardMaterial({
        map: texList[Math.floor(Math.random() * texList.length)],
        roughness: 0.42,
        emissive: 0x332200,
        emissiveIntensity: 0.2,
      })
    );
    box.position.y = 0.48;
    box.castShadow = true;
    g.add(box);

    // Golden bow on top
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xffd84d, roughness: 0.35, metalness: 0.3 });
    const bowL = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 8, 12), bowMat);
    bowL.position.set(-0.12, 0.90, 0);
    bowL.rotation.z = 0.45;
    const bowR = bowL.clone();
    bowR.position.x = 0.12;
    bowR.rotation.z = -0.45;
    g.add(bowL, bowR);

    // Sparkle base ring
    const ringGeo = new THREE.RingGeometry(0.62, 0.78, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.75, depthWrite: false })
    );
    ring.position.y = 0.05;
    g.add(ring);

    g.position.set(x, 0, z);
    this.scene.add(g);
    this.presents.push({ mesh: g, x, z, bobPhase: Math.random() * Math.PI * 2, life: 22 });
  }

  _spawnCocoaMug() {
    if (this.cocoaMugs.length >= 2) return;
    const pos = this._findOpenSpot(7, 23);
    const g = new THREE.Group();
    const mugMat = new THREE.MeshStandardMaterial({ color: 0xd62d3c, roughness: 0.35, emissive: 0x440808, emissiveIntensity: 0.25 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.62, 16), mugMat);
    cup.position.y = 0.62;
    cup.castShadow = true;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 12, Math.PI * 1.4), mugMat);
    handle.position.set(0.32, 0.62, 0);
    handle.rotation.z = -Math.PI * 0.7;
    const cocoa = new THREE.Mesh(new THREE.CircleGeometry(0.28, 14), new THREE.MeshStandardMaterial({ color: 0x4d2815, roughness: 0.4 }));
    cocoa.rotation.x = -Math.PI / 2;
    cocoa.position.y = 0.90;
    const whip = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff8ec }));
    whip.position.y = 0.95;

    const ringGeo = new THREE.RingGeometry(0.55, 0.72, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xffa63d, transparent: true, opacity: 0.8, depthWrite: false })
    );
    ring.position.y = 0.05;

    g.add(cup, handle, cocoa, whip, ring);
    g.position.set(pos.x, 0, pos.z);
    this.scene.add(g);
    this.cocoaMugs.push({ mesh: g, x: pos.x, z: pos.z, phase: Math.random() * 6 });
  }

  _spawnSnowballPile() {
    if (this.snowballPiles.length >= 2) return;
    const pos = this._findOpenSpot(6.5, 22.5);
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x76d6ff, emissiveIntensity: 0.25, roughness: 0.5 });
    const positions = [[0, 0.26, 0.22], [-0.26, 0.26, -0.14], [0.26, 0.26, -0.14], [0, 0.58, 0]];
    positions.forEach(([px, py, pz]) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), mat);
      s.position.set(px, py, pz);
      s.castShadow = true;
      g.add(s);
    });
    const ringGeo = new THREE.RingGeometry(0.55, 0.72, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0x6fe3ff, transparent: true, opacity: 0.75, depthWrite: false })
    );
    ring.position.y = 0.05;
    g.add(ring);
    g.position.set(pos.x, 0, pos.z);
    this.scene.add(g);
    this.snowballPiles.push({ mesh: g, x: pos.x, z: pos.z, phase: Math.random() * 6 });
  }

  _spawnGiantOrnament() {
    if (this.ornaments.length >= 3) return;
    const palette = [0xff2e54, 0xffd02b, 0x2f8cff];
    const col = palette[Math.floor(Math.random() * palette.length)];
    const g = new THREE.Group();
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 20, 16),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.18, metalness: 0.65, emissive: col, emissiveIntensity: 0.16 })
    );
    ball.castShadow = true;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.24, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0xf4c842, roughness: 0.3, metalness: 0.8 })
    );
    cap.position.y = 0.70;
    g.add(ball, cap);

    // Roll toward the boy loosely from Grinch's position
    const dx = this.boyState.x - this.grinchState.x;
    const dz = this.boyState.z - this.grinchState.z;
    const d = Math.hypot(dx, dz) || 1;
    const speed = 7.4 + this.catches * 0.65;
    const ox = this.grinchState.x + (dx / d) * 1.1;
    const oz = this.grinchState.z + (dz / d) * 1.1;
    g.position.set(ox, 0.68, oz);
    this.scene.add(g);
    this.ornaments.push({
      mesh: g,
      x: ox,
      z: oz,
      vx: (dx / d) * speed,
      vz: (dz / d) * speed,
      life: 6.2,
      radius: 0.7,
    });
  }

  _spawnIceSlick() {
    if (this.iceSlicks.length >= 3) {
      const old = this.iceSlicks.shift();
      this.scene.remove(old.mesh);
    }
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.6),
      new THREE.MeshBasicMaterial({
        map: this.iceTex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(this.grinchState.x, 0.032, this.grinchState.z);
    this.scene.add(mesh);
    this.iceSlicks.push({
      mesh,
      x: this.grinchState.x,
      z: this.grinchState.z,
      radius: 2.0,
      life: 16.0,
    });
  }

  _addBubble(text, color, x, y, z, duration = 1.6, isBoy = false) {
    this.bubbles.push({
      id: this._bubbleSeq++,
      text,
      color,
      worldPos: new THREE.Vector3(x, y, z),
      timer: duration,
      maxTimer: duration,
      isBoy,
    });
    if (this.bubbles.length > 4) this.bubbles.shift();
  }

  _handleTagGrinch() {
    this.catches += 1;
    this.score += 500;
    this.timeLeft = Math.min(120, this.timeLeft + 10);
    this.hitStopTimer = 0.55;
    this.screenShake = 0.65;
    this.zoomPulse = 1.0;

    this.grinchState.stunTimer = 1.5;
    this.grinchState.graceTimer = 2.6;
    this.grinchState.slowTimer = 0;

    this.sound.tagGrinch();
    this.vfx.burstTag(this.grinchState.x, 1.4, this.grinchState.z);
    this._addBubble('GOTCHA!', '#6ee7ff', this.boyState.x, 2.35, this.boyState.z, 1.35, true);
    this._addBubble('YIKES! MY PRESENTS!', '#ff6174', this.grinchState.x, 2.85, this.grinchState.z, 1.85, false);

    // Scatter 3 spinning stolen presents nearby!
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 3.6 + Math.random() * 4.4;
      const spot = {
        x: clamp(this.grinchState.x + Math.cos(a) * dist, -24, 24),
        z: clamp(this.grinchState.z + Math.sin(a) * dist, -24, 24),
      };
      this._resolveCollisions(spot, 1.4);
      this._spawnPresent(spot.x, spot.z);
    }

    if (this.catches >= MAX_CATCHES) {
      this.state = 'victory';
      this.score += Math.round(this.timeLeft * 25);
      this.sound.victory();
      this.fireworkTimer = 0.2;
      // Frame boy facing forward cheering!
      this.boyState.yaw = 0;
      this.boy.root.rotation.y = 0;
      this.ui.onStateChange?.(this.state);
    }
    this._emitHud();
  }

  _updateBoy(dt) {
    const b = this.boyState;
    b.throwCooldown = Math.max(0, b.throwCooldown - dt);
    b.cocoaTimer = Math.max(0, b.cocoaTimer - dt);
    b.bumpSlowTimer = Math.max(0, b.bumpSlowTimer - dt);
    b.slipTimer = Math.max(0, b.slipTimer - dt);

    // Regenerate stamina
    if (b.dashTimer <= 0) {
      this.stamina = Math.min(100, this.stamina + dt * 24);
    }

    // Check ice slick contact
    let onIce = false;
    for (const slick of this.iceSlicks) {
      if (Math.hypot(b.x - slick.x, b.z - slick.z) < slick.radius) {
        onIce = true;
        break;
      }
    }
    if (onIce && !b.onIce && b.dashTimer <= 0) {
      b.slipTimer = 0.55;
      this.sound.iceSlip();
      this._addBubble('WHOA! SLIPPERY!', '#7be7ff', b.x, 2.25, b.z, 1.2, true);
    }
    b.onIce = onIce;

    const { ix, iz, mag } = this._getMoveInput();
    let maxSpeed = 9.8;
    if (b.cocoaTimer > 0) maxSpeed = 13.2;
    if (b.bumpSlowTimer > 0) maxSpeed *= 0.58;

    if (b.dashTimer > 0) {
      b.dashTimer -= dt;
      b.vx = b.dashDirX * 16.8;
      b.vz = b.dashDirZ * 16.8;
      if (Math.random() < 0.65) {
        this.vfx.burstSnow(b.x, 0.25, b.z, 2);
      }
    } else if (mag > 0.05) {
      const accel = b.onIce ? 4.2 : 18.0;
      const targetVx = ix * maxSpeed;
      const targetVz = iz * maxSpeed;
      b.vx += (targetVx - b.vx) * Math.min(1, accel * dt);
      b.vz += (targetVz - b.vz) * Math.min(1, accel * dt);
      const targetYaw = Math.atan2(ix, iz);
      b.yaw = lerpAngle(b.yaw, targetYaw, dt * 13.5);
    } else {
      const drag = b.onIce ? 0.96 : 0.78;
      const f = Math.pow(drag, dt * 60);
      b.vx *= f;
      b.vz *= f;
    }

    b.x += b.vx * dt;
    b.z += b.vz * dt;
    this._resolveCollisions(b, BOY_RADIUS);

    const speed = Math.hypot(b.vx, b.vz);
    if (speed > 2.2 && b.dashTimer <= 0) {
      b.stepTimer -= dt;
      if (b.stepTimer <= 0) {
        b.stepTimer = 0.26;
        this.vfx.burstSnow(b.x, 0.12, b.z, 3);
        this.sound.step();
      }
    }

    this.boy.root.position.set(b.x, 0, b.z);
    this.boy.root.rotation.y = b.yaw;

    // Cocoa turbo ring visibility
    this.boy.turboRing.material.opacity = b.cocoaTimer > 0 ? 0.55 + Math.sin(this.time * 12) * 0.25 : 0;

    // Point lime-green compass arrow continuously toward the Grinch!
    const toGx = this.grinchState.x - b.x;
    const toGz = this.grinchState.z - b.z;
    const worldAngleToGrinch = Math.atan2(toGx, toGz);
    this.boy.arrowGroup.rotation.y = worldAngleToGrinch - b.yaw;

    const animMode = b.slipTimer > 0 ? 'slip' : b.dashTimer > 0 ? 'dash' : 'run';
    updateBoyAnimation(this.boy, dt, speed, animMode, this.time);
  }

  _updateGrinch(dt) {
    const g = this.grinchState;
    const b = this.boyState;

    g.graceTimer = Math.max(0, g.graceTimer - dt);
    g.slowTimer = Math.max(0, g.slowTimer - dt);

    if (g.stunTimer > 0) {
      g.stunTimer -= dt;
      updateGrinchAnimation(this.grinch, dt, 0, 'stunned', this.time, false);
      // When stunned finishes, launch away opposite the boy
      if (g.stunTimer <= 0) {
        const dx = g.x - b.x;
        const dz = g.z - b.z;
        const d = Math.hypot(dx, dz) || 1;
        g.vx = (dx / d) * 11;
        g.vz = (dz / d) * 11;
      }
      return;
    }

    const dx = g.x - b.x;
    const dz = g.z - b.z;
    const distToBoy = Math.hypot(dx, dz) || 0.01;

    // Periodically flip tangential orbit around the Grand Tree
    g.orbitSwitchTimer -= dt;
    if (g.orbitSwitchTimer <= 0) {
      g.orbitSwitchTimer = 3.5 + Math.random() * 3.0;
      g.orbitDir *= -1;
    }

    // Escalating mischief!
    if (this.catches >= 1) {
      g.ornamentTimer -= dt;
      if (g.ornamentTimer <= 0) {
        g.ornamentTimer = Math.max(3.6, 6.2 - this.catches * 0.55);
        this._spawnGiantOrnament();
        this.sound.grinchLaugh();
      }
    }
    if (this.catches >= 2) {
      g.iceTimer -= dt;
      if (g.iceTimer <= 0) {
        g.iceTimer = Math.max(4.5, 7.2 - this.catches * 0.6);
        this._spawnIceSlick();
      }
    }
    if (this.catches >= 3) {
      g.jukeTimer -= dt;
      if (g.jukeTimer <= 0) {
        g.jukeTimer = 4.2 + Math.random() * 2.0;
        g.jukeActiveTimer = 0.65;
        g.orbitDir *= -1;
        this._addBubble('NOPE!', '#84f03d', g.x, 2.75, g.z, 1.0, false);
      }
    }
    g.jukeActiveTimer = Math.max(0, g.jukeActiveTimer - dt);

    // Multi-vector steering: flee + orbit Grand Tree + obstacle repulsion + wall repulsion
    let steerX = (dx / distToBoy) * 1.45;
    let steerZ = (dz / distToBoy) * 1.45;

    const rLen = Math.hypot(g.x, g.z) || 0.01;
    const tangX = (-g.z / rLen) * g.orbitDir;
    const tangZ = (g.x / rLen) * g.orbitDir;
    steerX += tangX * 1.05;
    steerZ += tangZ * 1.05;

    // Obstacle avoidance
    for (const o of this.world.obstacles) {
      const ox = g.x - o.x;
      const oz = g.z - o.z;
      const od = Math.hypot(ox, oz) || 0.01;
      const safe = o.radius + 3.2;
      if (od < safe) {
        const weight = ((safe - od) / safe) * 2.4;
        steerX += (ox / od) * weight;
        steerZ += (oz / od) * weight;
      }
    }

    // Soft arena boundary push toward mid-ring
    if (rLen > ARENA_RADIUS - 6.0) {
      const push = (rLen - (ARENA_RADIUS - 6.0)) * 0.45;
      steerX -= (g.x / rLen) * push;
      steerZ -= (g.z / rLen) * push;
    }

    const sMag = Math.hypot(steerX, steerZ) || 1;
    steerX /= sMag;
    steerZ /= sMag;

    // Fair escalating speed + rubber-band taunt slowdown when far so chase stays fun & winnable!
    let baseSpeed = 8.8 + this.catches * 0.36;
    if (distToBoy > 17) baseSpeed = 6.8;
    if (g.jukeActiveTimer > 0) baseSpeed += 2.2;
    if (g.slowTimer > 0) baseSpeed *= 0.55;

    const targetVx = steerX * baseSpeed;
    const targetVz = steerZ * baseSpeed;
    g.vx += (targetVx - g.vx) * Math.min(1, dt * 8.5);
    g.vz += (targetVz - g.vz) * Math.min(1, dt * 8.5);

    g.x += g.vx * dt;
    g.z += g.vz * dt;
    this._resolveCollisions(g, GRINCH_RADIUS);

    const speed = Math.hypot(g.vx, g.vz);
    const moveYaw = Math.atan2(g.vx, g.vz);
    const isTaunting = distToBoy > 17.5 && g.slowTimer <= 0;

    if (isTaunting) {
      // Cheekily look back toward the boy while slowing down!
      g.yaw = lerpAngle(g.yaw, Math.atan2(b.x - g.x, b.z - g.z), dt * 6);
      g.tauntTimer -= dt;
      if (g.tauntTimer <= 0) {
        g.tauntTimer = 3.8 + Math.random() * 2.0;
        const line = GRINCH_TAUNTS[Math.floor(Math.random() * GRINCH_TAUNTS.length)];
        this._addBubble(line, '#84f03d', g.x, 2.75, g.z, 1.45, false);
        this.sound.grinchLaugh();
      }
    } else {
      g.yaw = lerpAngle(g.yaw, moveYaw, dt * 10);
    }

    if (speed > 2.5) {
      g.stepTimer -= dt;
      if (g.stepTimer <= 0) {
        g.stepTimer = 0.28;
        this.vfx.burstSnow(g.x, 0.12, g.z, 2);
      }
    }

    this.grinch.root.position.set(g.x, 0, g.z);
    this.grinch.root.rotation.y = g.yaw;

    const animState = isTaunting ? 'taunt' : distToBoy < 6.5 ? 'panic' : 'scamper';
    updateGrinchAnimation(this.grinch, dt, speed, animState, this.time, g.slowTimer > 0);

    // Check catch/tag!
    const catchRadius = b.dashTimer > 0 ? 1.92 : 1.52;
    if (g.graceTimer <= 0 && distToBoy < catchRadius) {
      this._handleTagGrinch();
    }
  }

  _updateEntities(dt) {
    const b = this.boyState;
    const g = this.grinchState;

    // Snowball ammo passive regen
    if (this.snowballs < 5) {
      this.snowballRegen += dt;
      if (this.snowballRegen >= 3.2) {
        this.snowballRegen = 0;
        this.snowballs += 1;
      }
    } else {
      this.snowballRegen = 0;
    }

    // Periodic pickup spawns
    this._cocoaRespawnTimer -= dt;
    if (this._cocoaRespawnTimer <= 0) {
      this._cocoaRespawnTimer = 10.5;
      this._spawnCocoaMug();
    }
    this._pileRespawnTimer -= dt;
    if (this._pileRespawnTimer <= 0) {
      this._pileRespawnTimer = 12.0;
      this._spawnSnowballPile();
    }

    // Dropped presents
    for (let i = this.presents.length - 1; i >= 0; i--) {
      const p = this.presents[i];
      p.life -= dt;
      p.mesh.rotation.y += dt * 2.2;
      p.mesh.position.y = Math.sin(this.time * 4 + p.bobPhase) * 0.14;
      if (Math.hypot(b.x - p.x, b.z - p.z) < 1.45) {
        this.score += 250;
        this.timeLeft = Math.min(120, this.timeLeft + 2);
        this.presentsRescued += 1;
        this.sound.pickupPresent();
        this.vfx.burstTag(p.x, 0.8, p.z);
        this._addBubble('+250! +2s', '#ffe46b', p.x, 1.85, p.z, 1.15, true);
        this.scene.remove(p.mesh);
        this.presents.splice(i, 1);
        continue;
      }
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.presents.splice(i, 1);
      }
    }

    // Hot Cocoa Mugs
    for (let i = this.cocoaMugs.length - 1; i >= 0; i--) {
      const c = this.cocoaMugs[i];
      c.mesh.rotation.y += dt * 1.6;
      c.mesh.position.y = Math.sin(this.time * 3.5 + c.phase) * 0.12;
      if (Math.hypot(b.x - c.x, b.z - c.z) < 1.38) {
        this.stamina = 100;
        b.cocoaTimer = 4.5;
        this.score += 100;
        this.sound.pickupCocoa();
        this.vfx.emit({ x: c.x, y: 0.9, z: c.z, count: 16, speed: 4.5, colors: [0xffb84d, 0xfff3d1, 0xff5a68] });
        this._addBubble('COCOA TURBO!', '#ffcb57', b.x, 2.3, b.z, 1.4, true);
        this.scene.remove(c.mesh);
        this.cocoaMugs.splice(i, 1);
      }
    }

    // Snowball Piles
    for (let i = this.snowballPiles.length - 1; i >= 0; i--) {
      const s = this.snowballPiles[i];
      s.mesh.children[4].rotation.z += dt * 1.5;
      if (Math.hypot(b.x - s.x, b.z - s.z) < 1.38 && this.snowballs < 5) {
        this.snowballs = 5;
        this.snowballRegen = 0;
        this.sound.pickupSnowballs();
        this.vfx.burstFrost(s.x, 0.6, s.z);
        this._addBubble('SNOWBALLS FULL!', '#7ce9ff', b.x, 2.25, b.z, 1.15, true);
        this.scene.remove(s.mesh);
        this.snowballPiles.splice(i, 1);
      }
    }

    // Thrown Snowballs
    for (let i = this.thrownSnowballs.length - 1; i >= 0; i--) {
      const sb = this.thrownSnowballs[i];
      sb.life -= dt;
      sb.vy += sb.gravity * dt;
      sb.x += sb.vx * dt;
      sb.y += sb.vy * dt;
      sb.z += sb.vz * dt;
      sb.mesh.position.set(sb.x, sb.y, sb.z);

      let hit = false;
      // Hit Grinch?
      if (sb.y > 0.1 && sb.y < 2.6 && Math.hypot(sb.x - g.x, sb.z - g.z) < 1.28) {
        hit = true;
        this.snowballsLanded += 1;
        this.score += 150;
        g.slowTimer = 2.2;
        this.screenShake = Math.max(this.screenShake, 0.25);
        this.vfx.burstFrost(g.x, 1.35, g.z);
        this.sound.snowballHit();
        this._addBubble('ACK! COLD!', '#8be9ff', g.x, 2.75, g.z, 1.4, false);
      }

      // Hit obstacle or ground?
      if (!hit && sb.y <= 0.15) {
        hit = true;
        this.vfx.burstSnow(sb.x, 0.2, sb.z, 8);
      }
      if (!hit) {
        for (const o of this.world.obstacles) {
          if (Math.hypot(sb.x - o.x, sb.z - o.z) < o.radius + 0.15) {
            hit = true;
            this.vfx.burstSnow(sb.x, sb.y, sb.z, 8);
            break;
          }
        }
      }

      if (hit || sb.life <= 0) {
        this.scene.remove(sb.mesh);
        this.thrownSnowballs.splice(i, 1);
      }
    }

    // Giant Rolling Ornaments
    for (let i = this.ornaments.length - 1; i >= 0; i--) {
      const o = this.ornaments[i];
      o.life -= dt;
      o.x += o.vx * dt;
      o.z += o.vz * dt;
      o.mesh.position.set(o.x, o.radius, o.z);
      o.mesh.rotation.x += o.vz * dt * 0.9;
      o.mesh.rotation.z -= o.vx * dt * 0.9;

      if (b.dashTimer <= 0 && Math.hypot(b.x - o.x, b.z - o.z) < o.radius + BOY_RADIUS) {
        b.bumpSlowTimer = 0.65;
        b.vx = (b.x - o.x) * 8;
        b.vz = (b.z - o.z) * 8;
        this.screenShake = Math.max(this.screenShake, 0.35);
        this.sound.ornamentBump();
        this.vfx.burstSnow(o.x, 0.7, o.z, 12);
        this.scene.remove(o.mesh);
        this.ornaments.splice(i, 1);
        continue;
      }

      if (o.life <= 0 || Math.hypot(o.x, o.z) > ARENA_RADIUS - 0.5) {
        this.scene.remove(o.mesh);
        this.ornaments.splice(i, 1);
      }
    }

    // Ice Slick lifetimes
    for (let i = this.iceSlicks.length - 1; i >= 0; i--) {
      const s = this.iceSlicks[i];
      s.life -= dt;
      s.mesh.material.opacity = Math.min(0.9, s.life * 0.35);
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.iceSlicks.splice(i, 1);
      }
    }
  }

  _updateCamera(dt) {
    const targetPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3();
    const b = this.boyState;
    const g = this.grinchState;

    if (this.state === 'title') {
      const sway = Math.sin(this.time * 0.45) * 0.55;
      targetPos.set(-0.15 + sway, 2.35 + Math.sin(this.time * 0.7) * 0.08, 18.8);
      targetLook.set(0.2, 1.15, 8.2);
      this._camPos.lerp(targetPos, Math.min(1, dt * 3));
      this._camLook.lerp(targetLook, Math.min(1, dt * 3));
    } else if (this.state === 'victory') {
      const a = this.time * 0.55;
      targetPos.set(b.x + Math.sin(a) * 5.2, 2.65, b.z + Math.cos(a) * 5.2);
      targetLook.set(b.x, 1.38, b.z);
      this._camPos.lerp(targetPos, Math.min(1, dt * 3.5));
      this._camLook.lerp(targetLook, Math.min(1, dt * 4));
    } else if (this.state === 'gameover') {
      const a = this.time * 0.6;
      targetPos.set(g.x + Math.sin(a) * 5.6, 2.8, g.z + Math.cos(a) * 5.6);
      targetLook.set(g.x, 1.5, g.z);
      this._camPos.lerp(targetPos, Math.min(1, dt * 3.5));
      this._camLook.lerp(targetLook, Math.min(1, dt * 4));
    } else if (this.cameraMode === 'follow') {
      const backX = -Math.sin(b.yaw) * 8.4;
      const backZ = -Math.cos(b.yaw) * 8.4;
      targetPos.set(b.x + backX, 4.9, b.z + backZ);
      targetLook.set(b.x + Math.sin(b.yaw) * 3.2, 1.4, b.z + Math.cos(b.yaw) * 3.2);
      this._camPos.lerp(targetPos, Math.min(1, dt * 6.5));
      this._camLook.lerp(targetLook, Math.min(1, dt * 8));
    } else {
      // Default elevated 3/4 isometric-chase camera with gentle 22% lead toward Grinch!
      const zoom = this.zoomPulse * 2.4;
      const leadX = (g.x - b.x) * 0.22;
      const leadZ = (g.z - b.z) * 0.22;
      targetPos.set(b.x + leadX * 0.35 + 1.15, 10.6 - zoom * 0.45, b.z + leadZ * 0.35 + 12.6 - zoom);
      targetLook.set(b.x + leadX, 1.15, b.z + leadZ);
      this._camPos.lerp(targetPos, Math.min(1, dt * 6.2));
      this._camLook.lerp(targetLook, Math.min(1, dt * 7.8));
    }

    this.zoomPulse = Math.max(0, this.zoomPulse - dt * 2.2);
    this.camera.position.copy(this._camPos);

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 2.4);
      const s = this.screenShake * 0.36;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    }

    this.camera.lookAt(this._camLook);
  }

  _updateBubbles(dt) {
    const projected = [];
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    const minY = this.mobileControlsActive ? 118 : 80;
    const maxY = Math.max(minY + 40, h - 46);
    const minX = 76;
    const maxX = Math.max(minX + 40, w - 76);

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const bub = this.bubbles[i];
      bub.timer -= dt;
      if (bub.timer <= 0) {
        this.bubbles.splice(i, 1);
        continue;
      }
      if (bub.isBoy) {
        bub.worldPos.set(this.boyState.x, 2.38, this.boyState.z);
      } else {
        bub.worldPos.set(this.grinchState.x, 2.82, this.grinchState.z);
      }
      this._tmpVec3.copy(bub.worldPos);
      this._tmpVec3.y += (1 - bub.timer / bub.maxTimer) * 0.35;
      this._tmpVec3.project(this.camera);
      if (this._tmpVec3.z >= -1 && this._tmpVec3.z <= 1) {
        const rawX = (this._tmpVec3.x * 0.5 + 0.5) * w;
        const rawY = (-this._tmpVec3.y * 0.5 + 0.5) * h;
        projected.push({
          id: bub.id,
          text: bub.text,
          color: bub.color,
          x: clamp(rawX, minX, maxX),
          y: clamp(rawY, minY, maxY),
          opacity: Math.min(1, bub.timer * 2.5),
        });
      }
    }
    this.ui.onBubbles?.(projected);
  }

  _emitHud() {
    this.ui.onHudUpdate?.({
      catches: this.catches,
      maxCatches: MAX_CATCHES,
      score: this.score,
      timeLeft: this.timeLeft,
      stamina: this.stamina,
      snowballs: this.snowballs,
      cocoaActive: this.boyState.cocoaTimer > 0,
      presentsRescued: this.presentsRescued,
      snowballsLanded: this.snowballsLanded,
      cameraMode: this.cameraMode,
      boy: { x: this.boyState.x, z: this.boyState.z },
      grinch: { x: this.grinchState.x, z: this.grinchState.z },
      presents: this.presents.map((p) => ({ x: p.x, z: p.z })),
      cocoa: this.cocoaMugs.map((c) => ({ x: c.x, z: c.z })),
      arenaRadius: ARENA_RADIUS,
    });
  }

  _loop = (now) => {
    if (this._disposed) return;
    this._rafId = requestAnimationFrame(this._loop);

    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.time += rawDt;

    this._fpsAccum += rawDt;
    this._fpsFrames += 1;
    if (this._fpsAccum >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsAccum);
      this._fpsAccum = 0;
      this._fpsFrames = 0;
    }

    // Chimney smoke puffs for cozy atmosphere
    this.smokeTimer -= rawDt;
    if (this.smokeTimer <= 0 && this.world.chimneys.length > 0) {
      this.smokeTimer = 0.28;
      const ch = this.world.chimneys[Math.floor(Math.random() * this.world.chimneys.length)];
      this.vfx.emitSmoke(ch.x, ch.y, ch.z);
    }

    if (this.state === 'title') {
      updateBoyAnimation(this.boy, rawDt, 0, 'title', this.time);
      updateGrinchAnimation(this.grinch, rawDt, 0, 'title', this.time, false);
      this.boy.root.rotation.y = 0.24 + Math.sin(this.time * 0.9) * 0.06;
      this.grinch.root.rotation.y = -0.45 + Math.sin(this.time * 1.1) * 0.14;
      this.boy.arrowGroup.visible = false;
    } else if (this.state === 'playing') {
      this.boy.arrowGroup.visible = true;
      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= rawDt;
        updateGrinchAnimation(this.grinch, rawDt, 0, 'stunned', this.time, false);
      } else {
        this.timeLeft = Math.max(0, this.timeLeft - rawDt);
        this._updateBoy(rawDt);
        this._updateGrinch(rawDt);
        this._updateEntities(rawDt);
        if (this.timeLeft <= 0 && this.state === 'playing') {
          this.state = 'gameover';
          this.sound.gameOver();
          this.ui.onStateChange?.(this.state);
        }
      }
      this._emitHud();
    } else if (this.state === 'victory') {
      this.boy.arrowGroup.visible = false;
      updateBoyAnimation(this.boy, rawDt, 0, 'victory', this.time);
      updateGrinchAnimation(this.grinch, rawDt, 0, 'stunned', this.time, false);
      this.fireworkTimer -= rawDt;
      if (this.fireworkTimer <= 0) {
        this.fireworkTimer = 0.65;
        this.vfx.burstFirework((Math.random() - 0.5) * 16, 12 + Math.random() * 6, (Math.random() - 0.5) * 12);
      }
    } else if (this.state === 'gameover') {
      this.boy.arrowGroup.visible = false;
      updateBoyAnimation(this.boy, rawDt, 0, 'idle', this.time);
      updateGrinchAnimation(this.grinch, rawDt, 0, 'gameover', this.time, false);
    }

    this.world.update(rawDt, this.time, this.catches);
    this.vfx.update(rawDt);
    this._updateCamera(rawDt);
    this._updateBubbles(rawDt);
    this.renderer.render(this.scene, this.camera);
  };

  _exposeDebugAccessor() {
    const self = this;
    Object.defineProperty(window, '__GRINCH_GAME__', {
      configurable: true,
      get() {
        return {
          state: self.state,
          catches: self.catches,
          maxCatches: MAX_CATCHES,
          score: self.score,
          timeLeft: Number(self.timeLeft.toFixed(2)),
          snowballs: self.snowballs,
          stamina: Math.round(self.stamina),
          cameraMode: self.cameraMode,
          mobileControls: self.mobileControlsActive,
          boyPos: { x: Number(self.boyState.x.toFixed(2)), z: Number(self.boyState.z.toFixed(2)) },
          grinchPos: { x: Number(self.grinchState.x.toFixed(2)), z: Number(self.grinchState.z.toFixed(2)) },
          presentsRescued: self.presentsRescued,
          snowballsLanded: self.snowballsLanded,
          fps: self.fps,
        };
      },
    });
  }

  dispose() {
    this._disposed = true;
    if (this._rafId) cancelAnimationFrame(this._rafId);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('webglcontextlost', this._onContextLost);
    this.renderer.dispose();
  }
}
