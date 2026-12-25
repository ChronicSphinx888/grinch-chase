import * as THREE from 'three';

export class ParticleSystem {
  constructor(scene, snowflakeTexture, maxCount = 340) {
    this.maxCount = maxCount;
    this.particles = [];
    this.cursor = 0;

    const positions = new Float32Array(maxCount * 3);
    const colors = new Float32Array(maxCount * 3);

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.material = new THREE.PointsMaterial({
      size: 0.42,
      map: snowflakeTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.NormalBlending,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);

    for (let i = 0; i < maxCount; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        gravity: 0,
        drag: 0.96,
        r: 1,
        g: 1,
        b: 1,
      });
      positions[i * 3 + 1] = -100;
    }
  }

  emit({
    x = 0,
    y = 0,
    z = 0,
    count = 10,
    speed = 4,
    spread = 0.25,
    vyMin = 1.5,
    vyMax = 5.0,
    life = 0.65,
    gravity = -10,
    drag = 0.95,
    colors = [0xffffff],
  }) {
    const tmpColor = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % this.maxCount;
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.75);
      tmpColor.setHex(colors[Math.floor(Math.random() * colors.length)]);

      p.active = true;
      p.x = x + (Math.random() - 0.5) * spread * 2;
      p.y = y + (Math.random() - 0.5) * spread;
      p.z = z + (Math.random() - 0.5) * spread * 2;
      p.vx = Math.cos(a) * spd;
      p.vy = vyMin + Math.random() * (vyMax - vyMin);
      p.vz = Math.sin(a) * spd;
      p.life = life * (0.75 + Math.random() * 0.45);
      p.maxLife = p.life;
      p.gravity = gravity;
      p.drag = drag;
      p.r = tmpColor.r;
      p.g = tmpColor.g;
      p.b = tmpColor.b;
    }
  }

  burstSnow(x, y, z, count = 8) {
    this.emit({
      x, y, z, count,
      speed: 3.2, spread: 0.22, vyMin: 1.0, vyMax: 3.8,
      life: 0.5, gravity: -9.5, drag: 0.93,
      colors: [0xffffff, 0xdff2ff, 0xc3e4ff],
    });
  }

  burstDash(x, y, z) {
    this.emit({
      x, y, z, count: 14,
      speed: 4.5, spread: 0.35, vyMin: 0.8, vyMax: 2.8,
      life: 0.45, gravity: -6.5, drag: 0.92,
      colors: [0xffffff, 0x99ecff, 0xfff3b8],
    });
  }

  burstFrost(x, y, z) {
    this.emit({
      x, y, z, count: 22,
      speed: 5.5, spread: 0.3, vyMin: 1.2, vyMax: 5.4,
      life: 0.65, gravity: -9.0, drag: 0.94,
      colors: [0xffffff, 0x8be9ff, 0xc4f7ff, 0x5ccdff],
    });
  }

  burstTag(x, y, z) {
    this.emit({
      x, y, z, count: 44,
      speed: 7.5, spread: 0.45, vyMin: 3.0, vyMax: 9.0,
      life: 1.05, gravity: -11.0, drag: 0.95,
      colors: [0xffd84d, 0xff4b5c, 0x4cd964, 0xffffff, 0x76d6ff],
    });
  }

  burstFirework(x, y, z) {
    const palette = [
      [0xffd84d, 0xff9b38, 0xffffff],
      [0xff4b5c, 0xffa6b0, 0xffe48f],
      [0x55ef8e, 0xd9ff73, 0xffffff],
      [0x6ed4ff, 0xd4f4ff, 0xffdf6b],
    ];
    const colors = palette[Math.floor(Math.random() * palette.length)];
    this.emit({
      x, y, z, count: 38,
      speed: 9.5, spread: 0.3, vyMin: -3.0, vyMax: 8.5,
      life: 1.35, gravity: -5.5, drag: 0.96,
      colors,
    });
  }

  emitSmoke(x, y, z) {
    this.emit({
      x, y, z, count: 1,
      speed: 0.65, spread: 0.18, vyMin: 1.4, vyMax: 2.2,
      life: 2.4, gravity: 0.25, drag: 0.99,
      colors: [0xdde6f2, 0xc2d0e2],
    });
  }

  update(dt) {
    const pos = this.geometry.attributes.position.array;
    const col = this.geometry.attributes.color.array;
    const damp = Math.pow(0.95, dt * 60);

    for (let i = 0; i < this.maxCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        pos[i * 3 + 1] = -100;
        continue;
      }
      const d = p.drag === 0.95 ? damp : Math.pow(p.drag, dt * 60);
      p.vx *= d;
      p.vz *= d;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.08 && p.gravity < 0) {
        p.y = 0.08;
        p.vy *= -0.25;
        p.vx *= 0.7;
        p.vz *= 0.7;
      }
      const fade = Math.max(0, p.life / p.maxLife);
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;
      col[i * 3] = p.r * (0.45 + 0.55 * fade);
      col[i * 3 + 1] = p.g * (0.45 + 0.55 * fade);
      col[i * 3 + 2] = p.b * (0.45 + 0.55 * fade);
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
  }
}
