import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export async function loadDataUriTexture(dataUri) {
  const img = new Image();
  img.decoding = 'async';
  img.src = dataUri;
  try {
    if (typeof img.decode === 'function') {
      await img.decode();
    } else {
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
    }
  } catch {
    await new Promise((resolve) => {
      if (img.complete) return resolve();
      img.onload = resolve;
      img.onerror = resolve;
    });
  }
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createGrinchFaceTexture() {
  // Equirectangular 1024x512 so front (+Z) maps cleanly onto sphere rotated -PI/2
  const w = 1024;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Rich chartreuse fur base
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#5a9c31');
  grad.addColorStop(0.45, '#72bd40');
  grad.addColorStop(0.75, '#7fcc47');
  grad.addColorStop(1, '#58962e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine fur strokes across entire head
  for (let i = 0; i < 3400; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const len = 8 + Math.random() * 14;
    const a = (Math.random() - 0.5) * 0.5 + (y < h * 0.4 ? -Math.PI / 2 : Math.PI / 2);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(155, 224, 88, 0.30)' : 'rgba(54, 98, 28, 0.25)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  // Face center at u=0.5 (x=512), v=0.5 (y=256)
  ctx.save();
  ctx.translate(512, 256);

  // Lighter cheek glow
  const cheekL = ctx.createRadialGradient(-78, 34, 8, -78, 34, 70);
  cheekL.addColorStop(0, 'rgba(164, 232, 92, 0.55)');
  cheekL.addColorStop(1, 'rgba(114, 189, 64, 0)');
  ctx.fillStyle = cheekL;
  ctx.beginPath();
  ctx.arc(-78, 34, 70, 0, Math.PI * 2);
  ctx.fill();

  const cheekR = ctx.createRadialGradient(78, 34, 8, 78, 34, 70);
  cheekR.addColorStop(0, 'rgba(164, 232, 92, 0.55)');
  cheekR.addColorStop(1, 'rgba(114, 189, 64, 0)');
  ctx.fillStyle = cheekR;
  ctx.beginPath();
  ctx.arc(78, 34, 70, 0, Math.PI * 2);
  ctx.fill();

  // Snout shadow / muzzle warmth
  const snout = ctx.createRadialGradient(0, 46, 12, 0, 50, 96);
  snout.addColorStop(0, 'rgba(156, 224, 82, 0.52)');
  snout.addColorStop(1, 'rgba(114, 189, 64, 0)');
  ctx.fillStyle = snout;
  ctx.beginPath();
  ctx.ellipse(0, 52, 96, 62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Piercing yellow eyes with wicked slanted lids
  const drawEye = (side) => {
    ctx.save();
    ctx.translate(side * 46, -24);
    ctx.scale(side, 1);

    // Subtle red-rimmed eye socket shading
    ctx.fillStyle = 'rgba(72, 92, 26, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 22, -0.18, 0, Math.PI * 2);
    ctx.fill();

    // Sclera (bright Grinch yellow)
    const eyeGrad = ctx.createRadialGradient(-2, -2, 3, 0, 0, 26);
    eyeGrad.addColorStop(0, '#fff25e');
    eyeGrad.addColorStop(0.7, '#f2cc1c');
    eyeGrad.addColorStop(1, '#c98812');
    ctx.fillStyle = eyeGrad;
    ctx.beginPath();
    ctx.moveTo(-26, -8);
    ctx.quadraticCurveTo(2, -22, 27, 2);
    ctx.quadraticCurveTo(2, 22, -26, 10);
    ctx.closePath();
    ctx.fill();

    // Dark outline
    ctx.strokeStyle = '#1f2e10';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Red-rimmed mischievous pupil
    ctx.fillStyle = '#c2291f';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 10, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#14190c';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 5.8, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-6, -3, 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Furrowed angry-cheeky V-eyebrow
    ctx.fillStyle = '#1e3810';
    ctx.beginPath();
    ctx.moveTo(-30, -28);
    ctx.quadraticCurveTo(-2, -16, 26, -2);
    ctx.lineTo(22, -12);
    ctx.quadraticCurveTo(-4, -30, -34, -38);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };
  drawEye(-1);
  drawEye(1);

  // Wrinkles between brows
  ctx.strokeStyle = '#2d4d16';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-8, -38);
  ctx.lineTo(-4, -18);
  ctx.moveTo(8, -38);
  ctx.lineTo(4, -18);
  ctx.stroke();

  // Tiny pinched dark-green Grinch nose
  ctx.fillStyle = '#294d16';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.quadraticCurveTo(-16, 18, -11, 28);
  ctx.quadraticCurveTo(0, 34, 11, 28);
  ctx.quadraticCurveTo(16, 18, 0, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(182, 232, 120, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-3, 16, 4, 2.5, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Iconic ear-to-ear wicked curling grin
  ctx.strokeStyle = '#1a2e0e';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-98, 20);
  ctx.bezierCurveTo(-72, 92, 72, 92, 98, 20);
  ctx.stroke();

  // Smile dimple curls
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-102, 15, 10, -0.2, Math.PI * 1.05);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(102, 15, 10, -0.05, Math.PI * 1.2);
  ctx.stroke();

  // Sneaky crooked grin teeth peek
  ctx.fillStyle = '#fff9d6';
  ctx.beginPath();
  ctx.moveTo(-54, 58);
  ctx.quadraticCurveTo(0, 82, 54, 58);
  ctx.quadraticCurveTo(0, 68, -54, 58);
  ctx.fill();

  ctx.strokeStyle = '#213612';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-96, 20);
  ctx.bezierCurveTo(-68, 86, 68, 86, 96, 20);
  ctx.stroke();

  ctx.restore();

  return finalizeTexture(c);
}

export function createSnowGroundTexture() {
  const size = 1024;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  // Crisp twilight snow base
  const rad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size * 0.52);
  rad.addColorStop(0, '#eef5ff');
  rad.addColorStop(0.55, '#dce8f8');
  rad.addColorStop(0.88, '#c5d7ef');
  rad.addColorStop(1, '#aec6e6');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  // Soft snow drift mottling
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 16 + Math.random() * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    if (i % 2 === 0) {
      g.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    } else {
      g.addColorStop(0, 'rgba(154, 184, 224, 0.22)');
      g.addColorStop(1, 'rgba(154, 184, 224, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concentric snowy footpaths around Whoville town square
  ctx.save();
  ctx.translate(size / 2, size / 2);

  // Outer path ring
  ctx.strokeStyle = 'rgba(166, 186, 214, 0.42)';
  ctx.lineWidth = 54;
  ctx.beginPath();
  ctx.arc(0, 0, 265, 0, Math.PI * 2);
  ctx.stroke();

  // Four radial spokes
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2) + Math.PI / 4;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(176, 194, 218, 0.38)';
    ctx.fillRect(65, -24, 340, 48);
    ctx.restore();
  }

  // Central cobblestone plaza ring around the Grand Tree
  ctx.fillStyle = '#9aa8bc';
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.fill();

  const rings = [58, 78, 98, 118];
  const stonePalette = ['#c5cedb', '#aeb8c7', '#d8dee8', '#9ea9ba'];
  for (const r of rings) {
    const count = Math.floor((Math.PI * 2 * r) / 22);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (r * 0.03);
      ctx.save();
      ctx.rotate(a);
      ctx.translate(r, 0);
      ctx.fillStyle = stonePalette[(i + r) % stonePalette.length];
      ctx.beginPath();
      ctx.roundRect(-8, -8, 16, 16, 4);
      ctx.fill();
      ctx.restore();
    }
  }

  // Soft snow dust on top of plaza
  const centerGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 134);
  centerGlow.addColorStop(0, 'rgba(255, 245, 215, 0.35)');
  centerGlow.addColorStop(0.75, 'rgba(235, 244, 255, 0.25)');
  centerGlow.addColorStop(1, 'rgba(235, 244, 255, 0)');
  ctx.fillStyle = centerGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 134, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Snow sparkles
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.3 ? 'rgba(255,255,255,0.75)' : 'rgba(210,234,255,0.85)';
    const s = 1 + Math.random() * 1.8;
    ctx.fillRect(x, y, s, s);
  }

  return finalizeTexture(c);
}

export function createCandyCaneTexture() {
  const c = makeCanvas(128, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff9f2';
  ctx.fillRect(0, 0, 128, 256);

  ctx.strokeStyle = '#d92638';
  ctx.lineWidth = 24;
  for (let y = -128; y < 384; y += 64) {
    ctx.beginPath();
    ctx.moveTo(-16, y);
    ctx.lineTo(144, y + 128);
    ctx.stroke();
  }
  ctx.strokeStyle = '#258c4b';
  ctx.lineWidth = 5;
  for (let y = -96; y < 416; y += 64) {
    ctx.beginPath();
    ctx.moveTo(-16, y);
    ctx.lineTo(144, y + 128);
    ctx.stroke();
  }
  return finalizeTexture(c, 1, 2);
}

export function createGiftTexture(bgHex, ribbonHex) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle festive polka dots
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let y = 24; y < 256; y += 48) {
    for (let x = 24; x < 256; x += 48) {
      ctx.beginPath();
      ctx.arc(x + ((y / 48) % 2) * 16, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ribbons
  ctx.fillStyle = ribbonHex;
  ctx.fillRect(104, 0, 48, 256);
  ctx.fillRect(0, 104, 256, 48);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(116, 0, 8, 256);
  ctx.fillRect(0, 116, 256, 8);
  return finalizeTexture(c);
}

export function createSnowflakeTexture() {
  const c = makeCanvas(64, 64);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(235,246,255,0.85)');
  g.addColorStop(1, 'rgba(220,240,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTexture(c);
}

export function createIceSlickTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 120);
  g.addColorStop(0, 'rgba(182, 238, 255, 0.92)');
  g.addColorStop(0.6, 'rgba(116, 206, 245, 0.85)');
  g.addColorStop(0.88, 'rgba(84, 178, 230, 0.55)');
  g.addColorStop(1, 'rgba(84, 178, 230, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  // Frost rim sparkles
  ctx.strokeStyle = 'rgba(238, 252, 255, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0.2, 2.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 128, 86, 3.6, 5.2);
  ctx.stroke();

  // Radial frost cracks
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 18, 128 + Math.sin(a) * 18);
    ctx.lineTo(128 + Math.cos(a + 0.08) * 58, 128 + Math.sin(a + 0.08) * 58);
    ctx.lineTo(128 + Math.cos(a - 0.06) * 96, 128 + Math.sin(a - 0.06) * 96);
    ctx.stroke();
  }

  // Gloss highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.ellipse(98, 92, 28, 14, -0.5, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(c);
}

export function createCottageWallTexture(tintHex) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = tintHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle plaster grain
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(60,40,30,0.06)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 6, 4);
  }

  // Timber framing beams
  ctx.fillStyle = '#5f3b26';
  ctx.fillRect(0, 0, 256, 14);
  ctx.fillRect(0, 122, 256, 12);
  ctx.fillRect(0, 242, 256, 14);
  ctx.fillRect(0, 0, 12, 256);
  ctx.fillRect(244, 0, 12, 256);
  ctx.fillRect(122, 0, 12, 126);

  // Diagonal snow-dusted trim
  ctx.strokeStyle = '#5f3b26';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(12, 126);
  ctx.lineTo(122, 12);
  ctx.moveTo(134, 12);
  ctx.lineTo(244, 126);
  ctx.stroke();

  return finalizeTexture(c);
}

export function createScarfTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d32934';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#fff5ea';
  for (let x = 0; x < 128; x += 32) {
    ctx.fillRect(x, 0, 12, 128);
  }
  ctx.fillStyle = '#f2c14e';
  for (let x = 14; x < 128; x += 32) {
    ctx.fillRect(x, 0, 3, 128);
  }
  return finalizeTexture(c, 2, 1);
}
