import * as THREE from 'three';
import { createGrinchFaceTexture, createGiftTexture, createCandyCaneTexture, createScarfTexture } from './textures.js';

export function createBoyCharacter(headTexture) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b59d, roughness: 0.72, metalness: 0.0 });
  const poloMat = new THREE.MeshStandardMaterial({ color: 0x1b1d23, roughness: 0.85, metalness: 0.04 });
  const buttonMat = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.35, metalness: 0.05 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x2d4d77, roughness: 0.84 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x5c3c26, roughness: 0.72 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x2f2018, roughness: 0.9 });
  const mittenMat = new THREE.MeshStandardMaterial({ color: 0xd4353d, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x9b7954, roughness: 0.78 });
  const hairLightMat = new THREE.MeshStandardMaterial({ color: 0xb6936a, roughness: 0.72 });
  const scarfTex = createScarfTexture();
  const scarfMat = new THREE.MeshStandardMaterial({ map: scarfTex, roughness: 0.85 });

  // Ground indicator ring + lime-green compass arrow pointing toward Grinch
  const ringGeo = new THREE.RingGeometry(0.56, 0.70, 36);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x62e5ff,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const groundRing = new THREE.Mesh(ringGeo, ringMat);
  groundRing.position.y = 0.03;
  root.add(groundRing);

  const arrowGroup = new THREE.Group();
  arrowGroup.position.y = 0.045;
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.34);
  arrowShape.lineTo(0.20, -0.06);
  arrowShape.lineTo(0.08, -0.02);
  arrowShape.lineTo(0.08, -0.18);
  arrowShape.lineTo(-0.08, -0.18);
  arrowShape.lineTo(-0.08, -0.02);
  arrowShape.lineTo(-0.20, -0.06);
  arrowShape.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  arrowGeo.rotateX(-Math.PI / 2);
  // Shape +Y became -Z, so rotate 180 deg so arrow points toward +Z when arrowGroup.rotation.y = 0
  arrowGeo.rotateY(Math.PI);
  const arrowMat = new THREE.MeshBasicMaterial({
    color: 0x7eff5c,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
  arrowMesh.position.z = 1.05;
  arrowGroup.add(arrowMesh);
  root.add(arrowGroup);

  // Cocoa turbo aura ring (shown when boosted)
  const turboRingGeo = new THREE.RingGeometry(0.72, 0.92, 32);
  turboRingGeo.rotateX(-Math.PI / 2);
  const turboRingMat = new THREE.MeshBasicMaterial({
    color: 0xffc845,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const turboRing = new THREE.Mesh(turboRingGeo, turboRingMat);
  turboRing.position.y = 0.035;
  root.add(turboRing);

  // Torso (black collared polo shirt matching portrait!)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.56, 20), poloMat);
  torso.position.y = 0.78;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Rounded shoulders
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 12), poloMat);
  shoulderCap.scale.set(1.08, 0.56, 0.88);
  shoulderCap.position.y = 1.01;
  shoulderCap.castShadow = true;
  bodyPivot.add(shoulderCap);

  // Shirt placket strip + 2 crisp pearl-white buttons matching portrait!
  const placket = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.24, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x111217, roughness: 0.88 })
  );
  placket.position.set(0, 0.90, 0.242);
  bodyPivot.add(placket);

  const btnGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.014, 12);
  btnGeo.rotateX(Math.PI / 2);
  const btn1 = new THREE.Mesh(btnGeo, buttonMat);
  btn1.position.set(0, 0.95, 0.26);
  const btn2 = new THREE.Mesh(btnGeo, buttonMat);
  btn2.position.set(0, 0.86, 0.26);
  bodyPivot.add(btn1, btn2);

  // Folded polo collar flaps
  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.11), poloMat);
  collarL.position.set(-0.088, 1.06, 0.15);
  collarL.rotation.set(0.22, -0.35, -0.25);
  const collarR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.11), poloMat);
  collarR.position.set(0.088, 1.06, 0.15);
  collarR.rotation.set(0.22, 0.35, 0.25);
  const collarBack = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.038, 8, 20, Math.PI * 1.15), poloMat);
  collarBack.position.set(0, 1.06, 0.0);
  collarBack.rotation.set(Math.PI / 2, 0, Math.PI * 0.925);
  bodyPivot.add(collarL, collarR, collarBack);

  // Festive red-and-white scarf wrapped low enough that the polo collar & buttons stay visible
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.056, 12, 26), scarfMat);
  scarfRing.position.set(0, 0.99, 0.0);
  scarfRing.rotation.x = Math.PI / 2 + 0.12;
  scarfRing.scale.set(1.02, 0.92, 0.8);
  scarfRing.castShadow = true;
  // Slightly push behind placket so buttons remain clear
  scarfRing.position.z = -0.025;
  bodyPivot.add(scarfRing);

  const scarfTailPivot = new THREE.Group();
  scarfTailPivot.position.set(-0.14, 0.96, -0.19);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.042), scarfMat);
  scarfTail.position.set(0, -0.18, -0.08);
  scarfTail.rotation.x = 0.35;
  scarfTail.castShadow = true;
  scarfTailPivot.add(scarfTail);
  bodyPivot.add(scarfTailPivot);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.14, 16), skinMat);
  neck.position.y = 1.09;
  bodyPivot.add(neck);

  // Head group (portrait face hero!)
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.44;
  bodyPivot.add(headGroup);

  const headMat = new THREE.MeshStandardMaterial({
    map: headTexture,
    roughness: 0.72,
    metalness: 0.0,
    emissiveMap: headTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.18,
  });
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.415, 42, 30), headMat);
  headMesh.scale.set(0.95, 1.04, 0.96);
  // Map u=0.5 of equirectangular texture squarely onto +Z
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Sculpted 3D skin-toned ears
  const earGeo = new THREE.SphereGeometry(0.085, 14, 12);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.46, 1.08, 0.78);
  earL.position.set(-0.39, -0.02, -0.02);
  earL.rotation.z = 0.15;
  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.scale.set(0.46, 1.08, 0.78);
  earR.position.set(0.39, -0.02, -0.02);
  earR.rotation.z = -0.15;
  headGroup.add(earL, earR);

  // 3D Sculpted sandy-blonde side-parted hair crown & back (KEPT behind forehead hairline!)
  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.422, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairBack.scale.set(0.95, 0.99, 0.95);
  hairBack.rotation.x = -0.64;
  hairBack.position.set(0, 0.08, -0.095);
  hairBack.castShadow = true;
  headGroup.add(hairBack);

  // Side-swept top bang puff (carefully above the forehead hairline!)
  const bangGeo = new THREE.SphereGeometry(0.18, 18, 14);
  const bang1 = new THREE.Mesh(bangGeo, hairLightMat);
  bang1.scale.set(1.32, 0.48, 0.68);
  bang1.position.set(0.07, 0.36, 0.08);
  bang1.rotation.set(0.14, -0.20, -0.16);
  const bang2 = new THREE.Mesh(bangGeo, hairMat);
  bang2.scale.set(1.08, 0.45, 0.64);
  bang2.position.set(-0.15, 0.34, 0.05);
  bang2.rotation.set(0.10, 0.22, 0.20);
  headGroup.add(bang1, bang2);

  // Subtle hips
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.23, 0.15, 16), jeansMat);
  hips.position.y = 0.48;
  bodyPivot.add(hips);

  // Arms (polo short/long sleeves + red winter mittens)
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.30, 0.98, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.078, 0.24, 14), poloMat);
    sleeve.position.y = -0.10;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.24, 12), skinMat);
    forearm.position.y = -0.29;
    forearm.castShadow = true;
    pivot.add(forearm);

    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), mittenMat);
    mitten.scale.set(0.95, 1.12, 0.9);
    mitten.position.y = -0.43;
    mitten.castShadow = true;
    pivot.add(mitten);

    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.024, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0xfff5ec, roughness: 0.9 })
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.36;
    pivot.add(cuff);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Legs (dark denim jeans + sturdy brown winter boots)
  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.12, 0.44, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.082, 0.34, 14), jeansMat);
    leg.position.y = -0.16;
    leg.castShadow = true;
    pivot.add(leg);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.27), bootMat);
    boot.position.set(0, -0.36, 0.05);
    boot.castShadow = true;
    pivot.add(boot);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.035, 0.28), soleMat);
    sole.position.set(0, -0.425, 0.05);
    pivot.add(sole);

    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    scarfTailPivot,
    groundRing,
    arrowGroup,
    turboRing,
    animPhase: 0,
  };
}

export function updateBoyAnimation(boy, dt, speed, state, time) {
  const isMoving = speed > 0.4;
  if (isMoving) {
    boy.animPhase += dt * (4.8 + speed * 0.92);
  } else {
    boy.animPhase += dt * 2.2;
  }

  const p = boy.animPhase;
  const runAmp = Math.min(1.0, speed / 9.5);

  if (state === 'victory') {
    const hop = Math.abs(Math.sin(time * 7.2));
    boy.bodyPivot.position.y = hop * 0.55;
    boy.bodyPivot.rotation.x = 0;
    boy.bodyPivot.rotation.z = Math.sin(time * 3.6) * 0.08;
    boy.leftArm.rotation.x = -2.6 + Math.sin(time * 12) * 0.25;
    boy.rightArm.rotation.x = -2.6 - Math.sin(time * 12) * 0.25;
    boy.leftArm.rotation.z = -0.35;
    boy.rightArm.rotation.z = 0.35;
    boy.leftLeg.rotation.x = Math.sin(time * 7.2) * 0.35;
    boy.rightLeg.rotation.x = -Math.sin(time * 7.2) * 0.35;
    boy.headGroup.rotation.set(-0.08, Math.sin(time * 4.5) * 0.16, 0);
    boy.scarfTailPivot.rotation.x = 0.6 + hop * 0.5;
    return;
  }

  if (state === 'slip') {
    boy.bodyPivot.rotation.z = Math.sin(time * 22) * 0.28;
    boy.bodyPivot.rotation.x = -0.18;
    boy.leftArm.rotation.x = -1.4 + Math.sin(time * 24) * 0.7;
    boy.rightArm.rotation.x = -1.4 - Math.sin(time * 24) * 0.7;
    boy.leftLeg.rotation.x = 0.55;
    boy.rightLeg.rotation.x = -0.45;
    return;
  }

  if (state === 'dash') {
    boy.bodyPivot.rotation.x = 0.36;
    boy.bodyPivot.rotation.z = 0;
    boy.bodyPivot.position.y = 0.12 + Math.abs(Math.sin(p * 1.4)) * 0.12;
    boy.leftLeg.rotation.x = Math.sin(p * 1.5) * 1.05;
    boy.rightLeg.rotation.x = -Math.sin(p * 1.5) * 1.05;
    boy.leftArm.rotation.x = -0.95 + Math.cos(p * 1.5) * 0.45;
    boy.rightArm.rotation.x = -0.95 - Math.cos(p * 1.5) * 0.45;
    boy.headGroup.rotation.x = -0.26;
    boy.scarfTailPivot.rotation.x = 1.25 + Math.sin(time * 22) * 0.16;
    boy.scarfTailPivot.rotation.z = Math.sin(time * 16) * 0.2;
    return;
  }

  if (state === 'title') {
    // Friendly cheerful idle wave on the title screen
    boy.bodyPivot.position.y = Math.sin(time * 2.6) * 0.03;
    boy.bodyPivot.rotation.set(0, 0, Math.sin(time * 1.6) * 0.025);
    boy.leftArm.rotation.set(-0.18, 0, -0.18);
    boy.rightArm.rotation.set(-2.35, 0, 0.35 + Math.sin(time * 6.0) * 0.38);
    boy.leftLeg.rotation.x = 0;
    boy.rightLeg.rotation.x = 0;
    boy.headGroup.rotation.set(-0.04, Math.sin(time * 1.8) * 0.1, Math.sin(time * 2.2) * 0.04);
    boy.scarfTailPivot.rotation.x = 0.22 + Math.sin(time * 3.4) * 0.12;
    return;
  }

  // Standard run / idle
  boy.bodyPivot.position.y = isMoving ? Math.abs(Math.sin(p)) * 0.12 * runAmp : Math.sin(time * 2.5) * 0.02;
  boy.bodyPivot.rotation.x = isMoving ? 0.16 * runAmp : 0;
  boy.bodyPivot.rotation.z = isMoving ? Math.sin(p) * 0.06 * runAmp : 0;

  boy.leftLeg.rotation.x = Math.sin(p) * 0.85 * runAmp;
  boy.rightLeg.rotation.x = -Math.sin(p) * 0.85 * runAmp;
  boy.leftArm.rotation.x = -Math.sin(p) * 0.92 * runAmp;
  boy.rightArm.rotation.x = Math.sin(p) * 0.92 * runAmp;
  boy.leftArm.rotation.z = -0.12;
  boy.rightArm.rotation.z = 0.12;

  // Keep head slightly tilted upward when running so his smiling portrait face reads vividly
  boy.headGroup.rotation.x = isMoving ? -0.18 * runAmp : 0;
  boy.headGroup.rotation.y = Math.sin(p * 0.5) * 0.05 * runAmp;

  boy.scarfTailPivot.rotation.x = 0.22 + runAmp * 0.72 + Math.sin(time * 12) * 0.12 * (0.3 + runAmp);
  boy.scarfTailPivot.rotation.z = Math.sin(time * 8.5) * 0.16 * runAmp;
}

export function createGrinchCharacter() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const furMat = new THREE.MeshStandardMaterial({
    color: 0x70bd3e,
    roughness: 0.78,
    metalness: 0.0,
    emissive: new THREE.Color(0x1f470c),
    emissiveIntensity: 0.16,
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xc81f2b,
    roughness: 0.82,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f2, roughness: 0.92 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x1e1a18, roughness: 0.55 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.25, metalness: 0.82 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x1e3810, roughness: 0.8 });

  // Ground shadow ring so Grinch pops clearly against white snow
  const ringGeo = new THREE.RingGeometry(0.62, 0.78, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x86f03d,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const groundRing = new THREE.Mesh(ringGeo, ringMat);
  groundRing.position.y = 0.03;
  root.add(groundRing);

  // Pear-shaped potbelly body (iconic Grinch silhouette!)
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.46, 26, 22), furMat);
  belly.scale.set(1.06, 1.05, 1.02);
  belly.position.set(0, 0.80, 0.05);
  belly.castShadow = true;
  belly.receiveShadow = true;
  bodyPivot.add(belly);

  // Open red velvet Santa coat panels framing the furry green potbelly
  const coatBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.48, 0.82, 22, 1, false, Math.PI * 0.22, Math.PI * 1.56),
    coatMat
  );
  coatBack.position.set(0, 0.90, -0.02);
  coatBack.castShadow = true;
  bodyPivot.add(coatBack);

  // White fur trim hem & front lapels
  const hem = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.075, 10, 24, Math.PI * 1.52),
    trimMat
  );
  hem.rotation.x = Math.PI / 2;
  hem.rotation.z = Math.PI * 0.24;
  hem.position.set(0, 0.52, -0.02);
  bodyPivot.add(hem);

  const chestFur = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), furMat);
  chestFur.scale.set(1.0, 1.25, 0.72);
  chestFur.position.set(0, 1.08, 0.21);
  bodyPivot.add(chestFur);

  const shoulderTrim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.068, 10, 22), trimMat);
  shoulderTrim.rotation.x = Math.PI / 2 + 0.14;
  shoulderTrim.position.set(0, 1.26, 0.02);
  bodyPivot.add(shoulderTrim);

  // Black belt & gleaming gold buckle around belly
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.445, 0.048, 10, 26), beltMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.04, 1.0, 0.9);
  belt.position.set(0, 0.78, 0.04);
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.06), buckleMat);
  buckle.position.set(0, 0.78, 0.49);
  bodyPivot.add(buckle);

  // Pear-shaped head with painted mischievous Grinch face!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0.10);
  bodyPivot.add(headGroup);

  const faceTex = createGrinchFaceTexture();
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.72,
    metalness: 0.0,
    emissiveMap: faceTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.16,
  });
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.39, 36, 26), faceMat);
  headMesh.scale.set(0.98, 1.12, 0.98);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Wide fuzzy green cheek tufts for unmistakable pear-head silhouette
  const tuftGeo = new THREE.ConeGeometry(0.12, 0.24, 10);
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), furMat);
    cheek.scale.set(1.05, 0.85, 0.9);
    cheek.position.set(side * 0.26, -0.10, 0.06);
    headGroup.add(cheek);

    const tuft1 = new THREE.Mesh(tuftGeo, furMat);
    tuft1.position.set(side * 0.38, -0.06, 0.0);
    tuft1.rotation.z = side * -1.15;
    headGroup.add(tuft1);

    // 3D furrowed mischievous V-eyebrows
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.08), browMat);
    brow.position.set(side * 0.13, 0.15, 0.35);
    brow.rotation.z = side * -0.45;
    brow.rotation.y = side * -0.22;
    headGroup.add(brow);
  });

  // Oversized drooping Santa hat with fluffy cuff & bouncing pom-pom
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.32, -0.02);
  hatGroup.rotation.set(-0.26, 0, -0.14);
  headGroup.add(hatGroup);

  const hatCuff = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.088, 12, 24), trimMat);
  hatCuff.rotation.x = Math.PI / 2;
  hatGroup.add(hatCuff);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.62, 18), coatMat);
  hatCone.position.set(-0.04, 0.28, -0.05);
  hatCone.rotation.set(-0.22, 0, 0.18);
  hatCone.castShadow = true;
  hatGroup.add(hatCone);

  const hatTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 12), coatMat);
  hatTip.position.set(-0.18, 0.45, -0.24);
  hatTip.rotation.set(-1.1, 0, 0.52);
  hatGroup.add(hatTip);

  const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), trimMat);
  pomPom.position.set(-0.26, 0.35, -0.44);
  hatGroup.add(pomPom);

  // Gangly hunched arms + green hands
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.35, 1.20, 0.05);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.56, 12), coatMat);
    arm.position.y = -0.24;
    arm.castShadow = true;
    pivot.add(arm);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.032, 8, 14), trimMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.50;
    pivot.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), furMat);
    hand.scale.set(0.9, 1.25, 0.8);
    hand.position.y = -0.60;
    pivot.add(hand);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Big furry Grinch feet & skinny green legs
  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.17, 0.50, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.068, 0.40, 12), furMat);
    leg.position.y = -0.18;
    leg.castShadow = true;
    pivot.add(leg);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10), furMat);
    foot.scale.set(0.88, 0.55, 1.55);
    foot.position.set(0, -0.40, 0.11);
    foot.castShadow = true;
    pivot.add(foot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Bulging Santa Sack of stolen gifts over his shoulder!
  const sackGroup = new THREE.Group();
  sackGroup.position.set(-0.24, 1.18, -0.44);
  sackGroup.rotation.set(0.32, 0.25, 0.30);
  const sackMat = new THREE.MeshStandardMaterial({ color: 0x8f202a, roughness: 0.9 });
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), sackMat);
  sack.scale.set(1.0, 1.18, 0.92);
  sack.castShadow = true;
  sackGroup.add(sack);

  const giftTex1 = createGiftTexture('#219e55', '#ffd84d');
  const giftTex2 = createGiftTexture('#2979d6', '#ff4d61');
  const g1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.28, 0.32),
    new THREE.MeshStandardMaterial({ map: giftTex1, roughness: 0.55 })
  );
  g1.position.set(0.10, 0.46, 0.06);
  g1.rotation.set(0.25, 0.4, -0.18);
  const g2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.24, 0.24),
    new THREE.MeshStandardMaterial({ map: giftTex2, roughness: 0.55 })
  );
  g2.position.set(-0.14, 0.44, -0.05);
  g2.rotation.set(-0.2, 0.6, 0.25);

  // Candy cane sticking out of sack
  const caneTex = createCandyCaneTexture();
  const cane = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.48, 12),
    new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.4 })
  );
  cane.position.set(0.22, 0.58, -0.10);
  cane.rotation.z = -0.35;
  sackGroup.add(g1, g2, cane);
  bodyPivot.add(sackGroup);

  // Dizzy stars shown when tagged/stunned
  const dizzyStars = new THREE.Group();
  dizzyStars.position.y = 2.38;
  dizzyStars.visible = false;
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe44d });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
    star.position.set(Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52);
    dizzyStars.add(star);
  }
  root.add(dizzyStars);

  // Subtle frost overlay tint helper
  const frostTintColor = new THREE.Color(0x9eeeff);
  const normalFurColor = new THREE.Color(0x70bd3e);
  const normalEmissive = new THREE.Color(0x1f470c);
  const frostEmissive = new THREE.Color(0x1e6080);

  return {
    root,
    bodyPivot,
    headGroup,
    hatGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    sackGroup,
    dizzyStars,
    groundRing,
    furMat,
    faceMat,
    normalFurColor,
    frostTintColor,
    normalEmissive,
    frostEmissive,
    animPhase: 0,
  };
}

export function updateGrinchAnimation(grinch, dt, speed, state, time, isSlowed = false) {
  const isMoving = speed > 0.35;
  grinch.animPhase += dt * (isMoving ? 5.2 + speed * 0.95 : 2.6);
  const p = grinch.animPhase;
  const runAmp = Math.min(1.0, speed / 8.5);

  // Frost tint when hit by snowball
  if (isSlowed) {
    grinch.furMat.color.lerp(grinch.frostTintColor, Math.min(1, dt * 10));
    grinch.furMat.emissive.lerp(grinch.frostEmissive, Math.min(1, dt * 10));
    grinch.faceMat.emissive.setHex(0x4ac8ff);
    grinch.faceMat.emissiveIntensity = 0.28;
  } else {
    grinch.furMat.color.lerp(grinch.normalFurColor, Math.min(1, dt * 6));
    grinch.furMat.emissive.lerp(grinch.normalEmissive, Math.min(1, dt * 6));
    grinch.faceMat.emissive.setHex(0xffffff);
    grinch.faceMat.emissiveIntensity = 0.16;
  }

  if (state === 'stunned') {
    grinch.dizzyStars.visible = true;
    grinch.dizzyStars.rotation.y += dt * 5.2;
    grinch.bodyPivot.rotation.z = Math.sin(time * 16) * 0.24;
    grinch.bodyPivot.rotation.x = 0.12;
    grinch.bodyPivot.position.y = Math.abs(Math.sin(time * 10)) * 0.22;
    grinch.leftArm.rotation.x = -2.2 + Math.sin(time * 18) * 0.4;
    grinch.rightArm.rotation.x = -2.2 - Math.sin(time * 18) * 0.4;
    grinch.sackGroup.rotation.z = 0.4 + Math.sin(time * 14) * 0.25;
    return;
  }
  grinch.dizzyStars.visible = false;

  if (state === 'title' || state === 'taunt' || state === 'gameover') {
    grinch.bodyPivot.position.y = Math.abs(Math.sin(time * 4.2)) * 0.08;
    grinch.bodyPivot.rotation.set(0.14, 0, Math.sin(time * 3.8) * 0.08);
    grinch.leftArm.rotation.set(-0.6, 0, -0.35);
    grinch.rightArm.rotation.set(-2.4, 0, 0.45 + Math.sin(time * 9.0) * 0.45);
    grinch.headGroup.rotation.set(0.05, Math.sin(time * 2.5) * 0.18, Math.sin(time * 3.5) * 0.08);
    grinch.hatGroup.rotation.z = -0.14 + Math.sin(time * 5.0) * 0.08;
    grinch.leftLeg.rotation.x = Math.sin(time * 4.2) * 0.18;
    grinch.rightLeg.rotation.x = -Math.sin(time * 4.2) * 0.18;
    return;
  }

  // Sneaky tiptoe scamper or panicked flailing sprint!
  const panic = state === 'panic';
  grinch.bodyPivot.position.y = Math.abs(Math.sin(p)) * (panic ? 0.20 : 0.14) * runAmp;
  grinch.bodyPivot.rotation.x = (panic ? 0.34 : 0.24) * runAmp;
  grinch.bodyPivot.rotation.z = Math.sin(p) * (panic ? 0.12 : 0.08) * runAmp;

  grinch.leftLeg.rotation.x = Math.sin(p) * 1.05 * runAmp;
  grinch.rightLeg.rotation.x = -Math.sin(p) * 1.05 * runAmp;

  if (panic) {
    grinch.leftArm.rotation.x = -2.1 + Math.sin(p * 1.4) * 0.65;
    grinch.rightArm.rotation.x = -2.1 - Math.sin(p * 1.4) * 0.65;
    grinch.leftArm.rotation.z = -0.4;
    grinch.rightArm.rotation.z = 0.4;
  } else {
    grinch.leftArm.rotation.x = -0.5 - Math.sin(p) * 0.72 * runAmp;
    grinch.rightArm.rotation.x = -0.5 + Math.sin(p) * 0.72 * runAmp;
    grinch.leftArm.rotation.z = -0.16;
    grinch.rightArm.rotation.z = 0.16;
  }

  grinch.headGroup.rotation.x = -0.18 * runAmp;
  grinch.hatGroup.rotation.x = -0.26 - Math.abs(Math.sin(p)) * 0.16 * runAmp;
  grinch.sackGroup.rotation.z = 0.30 + Math.sin(p) * 0.14 * runAmp;
}
