import * as THREE from 'three';
import {
  createSnowGroundTexture,
  createCandyCaneTexture,
  createGiftTexture,
  createSnowflakeTexture,
  createCottageWallTexture,
  createScarfTexture,
} from './textures.js';

export const ARENA_RADIUS = 29;

function makePineTree(scale = 1, hasLights = false) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.9 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e613c, roughness: 0.85 });
  const pineLightMat = new THREE.MeshStandardMaterial({ color: 0x267448, roughness: 0.82 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xeef5ff, roughness: 0.75 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.36 * scale, 1.4 * scale, 8), trunkMat);
  trunk.position.y = 0.7 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const tiers = [
    { y: 1.85, r: 1.75, h: 2.1, m: pineMat },
    { y: 3.15, r: 1.38, h: 1.9, m: pineLightMat },
    { y: 4.30, r: 0.98, h: 1.65, m: pineMat },
    { y: 5.25, r: 0.62, h: 1.35, m: pineLightMat },
  ];
  tiers.forEach((t, idx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r * scale, t.h * scale, 12), t.m);
    cone.position.y = t.y * scale;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);

    // Frosted snow cap tip on each tier
    const cap = new THREE.Mesh(new THREE.ConeGeometry((t.r * 0.60) * scale, (t.h * 0.36) * scale, 12), snowMat);
    cap.position.y = (t.y + t.h * 0.34) * scale;
    g.add(cap);

    if (hasLights && idx < 3) {
      const bulbColors = [0xff4b5c, 0xffd84d, 0x55d8ff, 0x72ff7d];
      const count = 8 - idx;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + idx * 0.5;
        const br = (t.r * 0.76) * scale;
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.11 * scale, 8, 8),
          new THREE.MeshBasicMaterial({ color: bulbColors[(i + idx) % bulbColors.length] })
        );
        bulb.position.set(Math.cos(a) * br, (t.y - t.h * 0.26) * scale, Math.sin(a) * br);
        g.add(bulb);
      }
    }
  });
  return g;
}

function makeSnowman() {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.7 });
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.6 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf27d1f, roughness: 0.65 });
  const scarfMat = new THREE.MeshStandardMaterial({ map: createScarfTexture(), roughness: 0.85 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.86, 18, 14), snowMat);
  b1.position.y = 0.72;
  b1.scale.y = 0.92;
  b1.castShadow = true;
  b1.receiveShadow = true;

  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 14), snowMat);
  b2.position.y = 1.78;
  b2.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), snowMat);
  head.position.y = 2.58;
  head.castShadow = true;

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 8), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 2.56, 0.48);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), coalMat);
  eyeL.position.set(-0.15, 2.68, 0.36);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.15;

  const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), coalMat);
  btn1.position.set(0, 1.98, 0.56);
  const btn2 = btn1.clone();
  btn2.position.set(0, 1.72, 0.60);
  const btn3 = btn1.clone();
  btn3.position.set(0, 1.46, 0.54);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.095, 10, 20), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 2.24;

  // Top hat
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.07, 16), coalMat);
  brim.position.y = 2.94;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.52, 16), coalMat);
  crown.position.y = 3.22;
  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.345, 0.345, 0.10, 16),
    new THREE.MeshStandardMaterial({ color: 0xd92638, roughness: 0.6 })
  );
  ribbon.position.y = 3.04;

  // Twig arms
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.95, 6), woodMat);
  armL.position.set(-0.85, 1.95, 0);
  armL.rotation.z = 1.05;
  const armR = armL.clone();
  armR.position.x = 0.85;
  armR.rotation.z = -1.05;

  g.add(b1, b2, head, nose, eyeL, eyeR, btn1, btn2, btn3, scarf, brim, crown, ribbon, armL, armR);
  return g;
}

function makeStreetLamp(caneTex) {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x26323e, roughness: 0.55, metalness: 0.45 });
  const poleMat = new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.45 });
  const globeMat = new THREE.MeshBasicMaterial({ color: 0xffe89e });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffd268,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.55, 10), baseMat);
  base.position.y = 0.275;
  base.castShadow = true;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 3.6, 12), poleMat);
  pole.position.y = 2.2;
  pole.castShadow = true;

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 8), baseMat);
  cap.position.y = 4.35;

  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 12), globeMat);
  globe.position.y = 4.02;

  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), haloMat);
  halo.position.y = 4.02;

  g.add(base, pole, globe, halo, cap);
  return g;
}

function makeGiftStall(giftTex1, giftTex2) {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.85 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xc92738, roughness: 0.78 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf2f7ff, roughness: 0.7 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 1.15), woodMat);
  counter.position.y = 0.5;
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  [-1.12, 1.12].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8), woodMat);
    post.position.set(x, 1.25, -0.4);
    post.castShadow = true;
    g.add(post);
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.18, 1.45), canopyMat);
  roof.position.set(0, 2.48, 0.05);
  roof.rotation.x = 0.22;
  roof.castShadow = true;
  g.add(roof);

  const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 1.38), snowMat);
  roofSnow.position.set(0, 2.60, 0.03);
  roofSnow.rotation.x = 0.22;
  g.add(roofSnow);

  const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.62), new THREE.MeshStandardMaterial({ map: giftTex1, roughness: 0.5 }));
  box1.position.set(-0.6, 1.26, 0.05);
  box1.rotation.y = 0.25;
  const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.54), new THREE.MeshStandardMaterial({ map: giftTex2, roughness: 0.5 }));
  box2.position.set(0.55, 1.22, -0.05);
  box2.rotation.y = -0.35;
  g.add(box1, box2);

  return g;
}

function makeCottage(wallHex, roofHex, scale = 1) {
  const g = new THREE.Group();
  const wallTex = createCottageWallTexture(wallHex);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.78 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf0f6ff, roughness: 0.72 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffd670 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0xa8252d, roughness: 0.7 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f747d, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.4, 5.2), wallMat);
  body.position.y = 2.2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Whimsical tilted storybook roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 4.2, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.rotation.z = 0.08;
  roof.position.y = 6.2;
  roof.castShadow = true;
  g.add(roof);

  const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(4.55, 2.0, 4), snowMat);
  roofSnow.rotation.y = Math.PI / 4;
  roofSnow.rotation.z = 0.08;
  roofSnow.position.y = 7.35;
  g.add(roofSnow);

  // Glowing amber windows
  [-1.4, 1.4].forEach((x) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 0.14), winMat);
    win.position.set(x, 2.7, 2.62);
    g.add(win);
  });

  // Door
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.0, 0.18), doorMat);
  door.position.set(0, 1.0, 2.62);
  g.add(door);

  // Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.6, 0.95), stoneMat);
  chimney.position.set(1.6, 6.2, -0.8);
  g.add(chimney);

  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 1.18), snowMat);
  rim.position.set(1.6, 7.55, -0.8);
  g.add(rim);

  g.scale.setScalar(scale);
  return { group: g, chimneyLocal: new THREE.Vector3(1.6 * scale, 7.75 * scale, -0.8 * scale) };
}

export function buildWorld(scene) {
  const obstacles = [];
  const chimneys = [];
  const caneTex = createCandyCaneTexture();
  const giftRed = createGiftTexture('#d92c3e', '#ffd84d');
  const giftGreen = createGiftTexture('#219e55', '#ff4b5c');
  const giftBlue = createGiftTexture('#2e7cd6', '#fff2b0');
  const giftGold = createGiftTexture('#e8aa24', '#d92c3e');
  const giftTextures = [giftRed, giftGreen, giftBlue, giftGold];
  const snowflakeTex = createSnowflakeTexture();

  // Twilight Sky Dome (vertex-colored gradient: deep midnight blue -> frosty twilight horizon)
  const skyGeo = new THREE.SphereGeometry(140, 28, 20);
  const posAttr = skyGeo.attributes.position;
  const skyCols = [];
  const zenith = new THREE.Color(0x0b1636);
  const mid = new THREE.Color(0x1b335c);
  const horizon = new THREE.Color(0x365788);
  const tmp = new THREE.Color();
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const t = Math.max(0, Math.min(1, y / 110));
    if (t < 0.35) {
      tmp.copy(horizon).lerp(mid, t / 0.35);
    } else {
      tmp.copy(mid).lerp(zenith, (t - 0.35) / 0.65);
    }
    skyCols.push(tmp.r, tmp.g, tmp.b);
  }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(skyCols, 3));
  const sky = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })
  );
  scene.add(sky);

  // Twinkling starfield
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44;
    const r = 126;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = Math.max(12, r * Math.cos(phi));
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.95, map: snowflakeTex, transparent: true, opacity: 0.9, depthWrite: false, fog: false })
  );
  scene.add(stars);

  // Glowing full/crescent moon
  const moonGroup = new THREE.Group();
  moonGroup.position.set(34, 46, -82);
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff3c8, fog: false })
  );
  const moonGlow = new THREE.Mesh(
    new THREE.SphereGeometry(8.8, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xbddcff, transparent: true, opacity: 0.20, depthWrite: false, fog: false })
  );
  moonGroup.add(moon, moonGlow);
  scene.add(moonGroup);

  // Bright Storybook Twilight Lighting Rig (zero extra shadow lights for silky 60fps)
  const hemi = new THREE.HemisphereLight(0xcde2ff, 0xfff0dd, 1.38);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.5);
  keyLight.position.set(22, 34, 24);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 4;
  keyLight.shadow.camera.far = 96;
  const sBound = 35;
  keyLight.shadow.camera.left = -sBound;
  keyLight.shadow.camera.right = sBound;
  keyLight.shadow.camera.top = sBound;
  keyLight.shadow.camera.bottom = -sBound;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7eb4ff, 0.58);
  rimLight.position.set(-28, 18, -26);
  scene.add(rimLight);

  // Subtle ground plane with cobblestone ring & footpaths
  const groundTex = createSnowGroundTexture();
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(72, 64),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.88, metalness: 0.0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Soft outer snow banks
  const bankMat = new THREE.MeshStandardMaterial({ color: 0xdce8f8, roughness: 0.86 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const bank = new THREE.Mesh(new THREE.SphereGeometry(5.5 + (i % 3) * 1.4, 14, 10), bankMat);
    bank.scale.set(1.8, 0.36, 1.1);
    bank.position.set(Math.cos(a) * 32.5, 0.25, Math.sin(a) * 32.5);
    bank.rotation.y = -a + Math.PI / 2;
    bank.receiveShadow = true;
    scene.add(bank);
  }

  // Grand Whoville Centerpiece Christmas Tree (0, 0)
  const treeGroup = new THREE.Group();
  const grandTree = makePineTree(2.05, true);
  treeGroup.add(grandTree);

  // Warm golden tree heart point light (the ONLY point light in the scene for great performance!)
  const treeLight = new THREE.PointLight(0xffd27a, 18, 28, 1.35);
  treeLight.position.set(0, 6.2, 0);
  treeGroup.add(treeLight);

  // Gift piles around the Grand Tree base
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const rr = 2.0 + (i % 2) * 0.45;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.72 + (i % 3) * 0.22, 0.92),
      new THREE.MeshStandardMaterial({ map: giftTextures[i % giftTextures.length], roughness: 0.55 })
    );
    box.position.set(Math.cos(a) * rr, 0.38 + (i % 3) * 0.11, Math.sin(a) * rr);
    box.rotation.y = a + 0.4;
    box.castShadow = true;
    box.receiveShadow = true;
    treeGroup.add(box);
  }

  // Glowing golden 3D Star topper (scales/glows brighter with every catch!)
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 12.15, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe45c });
  const starOct = new THREE.Mesh(new THREE.OctahedronGeometry(0.88, 0), starMat);
  const starCross = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), starMat);
  starCross.rotation.set(Math.PI / 4, 0, Math.PI / 4);
  const starHalo = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.32, depthWrite: false })
  );
  starGroup.add(starOct, starCross, starHalo);
  treeGroup.add(starGroup);
  scene.add(treeGroup);
  obstacles.push({ x: 0, z: 0, radius: 3.1, kind: 'grandTree' });

  // Festive Perimeter Fence with candy-cane posts and garlands
  const fenceCount = 24;
  const railMat = new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.85 });
  const garlandMat = new THREE.MeshStandardMaterial({ color: 0x206f3e, roughness: 0.82 });
  const postMat = new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.48 });
  for (let i = 0; i < fenceCount; i++) {
    const a = (i / fenceCount) * Math.PI * 2;
    const x = Math.cos(a) * ARENA_RADIUS;
    const z = Math.sin(a) * ARENA_RADIUS;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 1.55, 10), postMat);
    post.position.set(x, 0.77, z);
    post.castShadow = true;
    scene.add(post);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffdf68 : 0xff5a68 })
    );
    bulb.position.set(x, 1.66, z);
    scene.add(bulb);

    const nextA = ((i + 1) / fenceCount) * Math.PI * 2;
    const nx = Math.cos(nextA) * ARENA_RADIUS;
    const nz = Math.sin(nextA) * ARENA_RADIUS;
    const segLen = Math.hypot(nx - x, nz - z);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.18, 0.16), railMat);
    rail.position.set((x + nx) / 2, 0.75, (z + nz) / 2);
    rail.rotation.y = -Math.atan2(nz - z, nx - x);
    scene.add(rail);

    const garland = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.24, 0.22), garlandMat);
    garland.position.set((x + nx) / 2, 1.24, (z + nz) / 2);
    garland.rotation.y = rail.rotation.y;
    scene.add(garland);
  }

  // Dramatic curved Mt. Crumpit snowy spire on northern skyline (z = -64)
  const crumpitGroup = new THREE.Group();
  crumpitGroup.position.set(-4, 0, -64);
  const mtnMat = new THREE.MeshStandardMaterial({ color: 0x3b4d70, roughness: 0.92 });
  const mtnSnow = new THREE.MeshStandardMaterial({ color: 0xe3eeff, roughness: 0.8 });
  const baseMtn = new THREE.Mesh(new THREE.ConeGeometry(26, 30, 12), mtnMat);
  baseMtn.position.y = 14;
  const midMtn = new THREE.Mesh(new THREE.ConeGeometry(16, 26, 12), mtnMat);
  midMtn.position.set(3.5, 29, 0);
  midMtn.rotation.z = -0.22;
  const peakMtn = new THREE.Mesh(new THREE.ConeGeometry(8.5, 18, 10), mtnSnow);
  peakMtn.position.set(9.2, 41, 0);
  peakMtn.rotation.z = -0.52;
  crumpitGroup.add(baseMtn, midMtn, peakMtn);
  scene.add(crumpitGroup);

  // Outer pine forest ring framing the horizon
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const dist = 39 + (i % 3) * 5.2;
    const px = Math.cos(a) * dist;
    const pz = Math.sin(a) * dist;
    const pine = makePineTree(1.05 + (i % 4) * 0.25, false);
    pine.position.set(px, 0, pz);
    scene.add(pine);
  }

  // 5 Whimsical Whoville Cottages outside the fence
  const cottageDefs = [
    { angle: -0.62, dist: 35.5, wall: '#f2d9b8', roof: '#b8323e', scale: 1.05 },
    { angle: -2.45, dist: 36.0, wall: '#cde3f0', roof: '#2d688a', scale: 1.0 },
    { angle: 0.72, dist: 36.5, wall: '#f0d2d6', roof: '#7c324a', scale: 0.98 },
    { angle: 2.38, dist: 35.0, wall: '#d6e8c8', roof: '#2f6d4a', scale: 1.02 },
    { angle: -1.55, dist: 39.5, wall: '#f5e4c2', roof: '#9a4026', scale: 1.12 },
  ];
  cottageDefs.forEach((def) => {
    const { group, chimneyLocal } = makeCottage(def.wall, def.roof, def.scale);
    const cx = Math.cos(def.angle) * def.dist;
    const cz = Math.sin(def.angle) * def.dist;
    group.position.set(cx, 0, cz);
    group.lookAt(0, 0, 0);
    group.updateMatrixWorld(true);
    scene.add(group);
    const worldChim = chimneyLocal.clone().applyMatrix4(group.matrixWorld);
    chimneys.push(worldChim);
  });

  // Playable Arena Obstacles (generous >= 5.5u chase lanes everywhere!)
  // 6 frosted pine clusters
  const pineCoords = [
    [-16.5, -13.5], [16.5, -13.5],
    [-21.0, 2.5], [21.0, 2.5],
    [-13.5, 17.5], [13.5, 17.5],
  ];
  pineCoords.forEach(([x, z], idx) => {
    const tree = makePineTree(0.92 + (idx % 2) * 0.14, idx % 2 === 0);
    tree.position.set(x, 0, z);
    scene.add(tree);
    obstacles.push({ x, z, radius: 1.45, kind: 'pine' });
  });

  // 4 jolly Snowmen
  const snowmanCoords = [
    [-9.5, -9.5], [9.5, -9.5],
    [-9.5, 9.5], [9.5, 9.5],
  ];
  snowmanCoords.forEach(([x, z]) => {
    const sm = makeSnowman();
    sm.position.set(x, 0, z);
    sm.lookAt(0, 0, 0);
    scene.add(sm);
    obstacles.push({ x, z, radius: 1.05, kind: 'snowman' });
  });

  // 6 glowing Victorian streetlamps (flanking symmetrically so center sightline is clear)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 14.5;
    const z = Math.sin(a) * 14.5;
    const lamp = makeStreetLamp(caneTex);
    lamp.position.set(x, 0, z);
    scene.add(lamp);
    obstacles.push({ x, z, radius: 0.55, kind: 'lamp' });
  }

  // 4 wooden festive gift stalls
  const stallCoords = [
    { x: 0, z: -20.5, rot: 0 },
    { x: 0, z: 20.5, rot: Math.PI },
    { x: -20.5, z: -10.5, rot: Math.PI / 2.6 },
    { x: 20.5, z: 10.5, rot: -Math.PI / 1.4 },
  ];
  stallCoords.forEach((s, i) => {
    const stall = makeGiftStall(giftTextures[i % 4], giftTextures[(i + 1) % 4]);
    stall.position.set(s.x, 0, s.z);
    stall.rotation.y = s.rot;
    scene.add(stall);
    obstacles.push({ x: s.x, z: s.z, radius: 1.45, kind: 'stall' });
  });

  // 3D Falling Snow (700 soft-textured snowflakes drifting smoothly)
  const snowCount = 700;
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 2); // [fallSpeed, swayPhase]
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 68;
    snowPos[i * 3 + 1] = Math.random() * 28;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 68;
    snowVel[i * 2] = 1.6 + Math.random() * 2.1;
    snowVel[i * 2 + 1] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.34,
      map: snowflakeTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  scene.add(snowPoints);

  function update(dt, time, catches = 0) {
    // Animate star topper (spins faster & glows brighter per catch!)
    const starBoost = 1 + catches * 0.14;
    starGroup.rotation.y += dt * (1.1 + catches * 0.3);
    starGroup.scale.setScalar(starBoost * (1 + Math.sin(time * 3.5) * 0.08));
    treeLight.intensity = 18 + catches * 5 + Math.sin(time * 2.4) * 1.8;

    // Gentle twinkle on stars
    stars.material.opacity = 0.78 + Math.sin(time * 1.8) * 0.16;

    // Update falling snow
    const arr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const idx = i * 3;
      const spd = snowVel[i * 2];
      const phase = snowVel[i * 2 + 1];
      arr[idx + 1] -= spd * dt;
      arr[idx] += Math.sin(time * 0.8 + phase) * 0.65 * dt;
      arr[idx + 2] += Math.cos(time * 0.65 + phase) * 0.5 * dt;
      if (arr[idx + 1] < 0) {
        arr[idx + 1] = 27 + Math.random() * 3;
        arr[idx] = (Math.random() - 0.5) * 68;
        arr[idx + 2] = (Math.random() - 0.5) * 68;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  return {
    obstacles,
    chimneys,
    giftTextures,
    treeLight,
    starGroup,
    update,
  };
}
