import * as THREE from 'three';
import { woodTexture } from './textures.js';

function shadowAll(o) {
  o.traverse(c => {
    if (c.isMesh && !c.userData.noShadow) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

export function makeChair(woodMat, cushionColor = 0x5c3e32) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.42), woodMat);
  seat.position.y = 0.44;
  const cush = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.035, 0.38),
    new THREE.MeshStandardMaterial({ color: cushionColor, roughness: 0.85 })
  );
  cush.position.y = 0.475;
  g.add(seat, cush);

  for (const sx of [-0.17, 0.17]) {
    for (const sz of [-0.17, 0.17]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.44, 10), woodMat);
      leg.position.set(sx, 0.22, sz);
      g.add(leg);
    }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 10), woodMat);
    post.position.set(sx, 0.68, -0.18);
    post.rotation.x = -0.08;
    g.add(post);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.22, 0.035), woodMat);
  back.position.set(0, 0.82, -0.20);
  back.rotation.x = -0.08;
  g.add(back);
  shadowAll(g);
  return g;
}

export function makeCoffeeCup(color = 0xf5efe6) {
  const g = new THREE.Group();
  const cupMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 0.8 });
  const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 0.18 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.085, 20), cupMat);
  body.position.y = 0.0425;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.006, 18), coffeeMat);
  rim.position.y = 0.078;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 16, Math.PI), cupMat);
  handle.position.set(0.038, 0.045, 0);
  handle.rotation.z = -Math.PI / 2;
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.012, 22), cupMat);
  saucer.position.y = 0.006;
  g.add(body, rim, handle, saucer);
  shadowAll(g);
  return g;
}

export function makePendantLamp(length = 0.8) {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, length, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e1e20, roughness: 0.8 })
  );
  cord.position.y = length / 2;
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.12, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide })
  );
  shade.position.y = 0.03;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd584 })
  );
  bulb.userData.noShadow = true;
  bulb.position.y = -0.01;
  g.add(cord, shade, bulb);
  return g;
}

export function makePlant() {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.28, 20),
    new THREE.MeshStandardMaterial({ color: 0xc97453, roughness: 0.72 })
  );
  pot.position.y = 0.14;
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.02, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b271a, roughness: 0.95 })
  );
  soil.position.y = 0.275;
  g.add(pot, soil);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3d7349, roughness: 0.55, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const h = 0.35 + (i % 3) * 0.14;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, h, 8), leafMat);
    stem.position.set(Math.cos(a) * 0.06, 0.28 + h * 0.42, Math.sin(a) * 0.06);
    stem.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), leafMat);
    leaf.scale.set(1.1, 0.15, 1.55);
    leaf.position.set(Math.cos(a) * 0.15, 0.32 + h * 0.85, Math.sin(a) * 0.15);
    leaf.rotation.set(0.35, -a, 0);
    g.add(stem, leaf);
  }
  shadowAll(g);
  return g;
}

export function makeCafeSet(scene) {
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture(9), color: 0x9b6e44, roughness: 0.62 });
  const darkWood = new THREE.MeshStandardMaterial({ map: woodTexture(21), color: 0x5d3d28, roughness: 0.65 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf0dec4, roughness: 0.88 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x9e5b44, roughness: 0.9 });

  // Warm wood floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), wood);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Back & side café walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 5.5, 0.2), wallMat);
  backWall.position.set(0, 2.75, -3.4);
  backWall.receiveShadow = true;
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(14, 1.15, 0.24), darkWood);
  wainscot.position.set(0, 0.575, -3.38);
  wainscot.receiveShadow = true;
  scene.add(backWall, wainscot);

  // Brick accent pillar + warm menu board
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.5, 0.35), brickMat);
  pillar.position.set(-2.6, 2.75, -3.2);
  scene.add(pillar);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.95, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x222629, roughness: 0.8 })
  );
  board.position.set(0.5, 2.35, -3.26);
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.05, 0.04), darkWood);
  boardFrame.position.set(0.5, 2.35, -3.28);
  scene.add(boardFrame, board);

  // Espresso counter in background
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.0, 0.75), darkWood);
  counter.position.set(0.6, 0.5, -2.35);
  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.06, 0.82),
    new THREE.MeshStandardMaterial({ color: 0xeae1d3, roughness: 0.35 })
  );
  counterTop.position.set(0.6, 1.03, -2.35);
  const espresso = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.42, 0.38),
    new THREE.MeshPhysicalMaterial({ color: 0xc8ccd0, metalness: 0.85, roughness: 0.25 })
  );
  espresso.position.set(1.1, 1.27, -2.35);
  scene.add(counter, counterTop, espresso);

  // Warm Edison pendant lamps
  for (const x of [-1.2, 0.5, 2.1]) {
    const lamp = makePendantLamp(1.1);
    lamp.position.set(x, 2.65, -0.6);
    scene.add(lamp);
  }

  // Potted plant
  const plant = makePlant();
  plant.position.set(-1.9, 0, -2.4);
  scene.add(plant);

  // Foreground café tables
  const makeTable = (x, z) => {
    const t = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.045, 28), darkWood);
    top.position.y = 0.75;
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.055, 0.74, 14),
      new THREE.MeshStandardMaterial({ color: 0x222326, metalness: 0.6, roughness: 0.4 })
    );
    ped.position.y = 0.37;
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.03, 20),
      new THREE.MeshStandardMaterial({ color: 0x222326, metalness: 0.6, roughness: 0.4 })
    );
    base.position.y = 0.015;
    t.add(top, ped, base);
    t.position.set(x, 0, z);
    shadowAll(t);
    scene.add(t);
    return t;
  };

  makeTable(0, 0.15);
  const cup = makeCoffeeCup();
  cup.position.set(0.16, 0.77, 0.2);
  scene.add(cup);

  return { wood, darkWood, cup };
}

export function makeLoungeSet(scene) {
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture(12), color: 0xa87c52, roughness: 0.58 });
  const darkWood = new THREE.MeshStandardMaterial({ map: woodTexture(31), color: 0x62432c, roughness: 0.68 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.88 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), wood);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 0.2), wallMat);
  backWall.position.set(0, 3, -2.5);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Decorative warm wood slats on wall
  for (let i = -8; i <= 8; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.5, 0.06), darkWood);
    slat.position.set(i * 0.22 - 1.2, 2.25, -2.38);
    scene.add(slat);
  }

  // Bookshelf
  const shelf = new THREE.Group();
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.1, 0.05), darkWood);
  sBack.position.set(0, 1.05, -0.18);
  shelf.add(sBack);
  for (const x of [-0.56, 0.56]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.1, 0.38), darkWood);
    side.position.set(x, 1.05, 0);
    shelf.add(side);
  }
  const bookColors = [0xd97458, 0x4d6b5d, 0xe8b85a, 0x446387, 0x7c536e, 0xd4a373];
  for (let row = 0; row < 4; row++) {
    const y = 0.25 + row * 0.52;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 0.36), darkWood);
    plank.position.set(0, y, 0);
    shelf.add(plank);
    if (row < 3) {
      for (let b = 0; b < 7; b++) {
        const bh = 0.22 + ((row * 7 + b) % 3) * 0.04;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, bh, 0.22),
          new THREE.MeshStandardMaterial({ color: bookColors[(row + b) % bookColors.length], roughness: 0.75 })
        );
        book.position.set(-0.38 + b * 0.105, y + 0.02 + bh / 2, 0.02);
        shelf.add(book);
      }
    }
  }
  shelf.position.set(-1.35, 0, -1.35);
  shelf.rotation.y = 0.22;
  shadowAll(shelf);
  scene.add(shelf);

  // Water Dispenser (iconic prop for Beat 2!)
  const cooler = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xeef1f4, roughness: 0.28, clearcoat: 0.4 });
  const chromeMat = new THREE.MeshPhysicalMaterial({ color: 0xcfd4da, metalness: 0.8, roughness: 0.2 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x52c8ff,
    roughness: 0.1,
    transmission: 0.55,
    transparent: true,
    opacity: 0.78,
    emissive: 0x0a5680,
    emissiveIntensity: 0.25,
  });
  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.02, 0.38), bodyMat);
  baseBox.position.y = 0.51;
  const recess = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.12), chromeMat);
  recess.position.set(0, 0.80, 0.14);
  const tap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10), new THREE.MeshStandardMaterial({ color: 0x1e88e5 }));
  tap1.position.set(-0.06, 0.88, 0.18);
  const tap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10), new THREE.MeshStandardMaterial({ color: 0xe53935 }));
  tap2.position.set(0.06, 0.88, 0.18);
  const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.44, 24), waterMat);
  jug.position.y = 1.25;
  const jugCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.08, 20), waterMat);
  jugCap.position.y = 1.50;
  cooler.add(baseBox, recess, tap1, tap2, jug, jugCap);
  cooler.position.set(0.22, 0, -0.55);
  cooler.rotation.y = -0.35;
  shadowAll(cooler);
  scene.add(cooler);

  // Exit doorway frame on the left-back for friends walking out
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.25, 0.18), darkWood);
  doorFrame.position.set(-2.5, 1.125, -2.35);
  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 2.1, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xffe4b8 })
  );
  doorGlass.position.set(-2.5, 1.12, -2.35);
  scene.add(doorFrame, doorGlass);

  const plant = makePlant();
  plant.position.set(1.55, 0, -1.6);
  scene.add(plant);

  return { cooler, shelf };
}

export function makeGroupTableSet(scene) {
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture(17), color: 0x8f6239, roughness: 0.62 });
  const darkWood = new THREE.MeshStandardMaterial({ map: woodTexture(29), color: 0x513320, roughness: 0.6 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf2e1c7, roughness: 0.9 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), wood);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 0.2), wallMat);
  backWall.position.set(0, 3, -3.5);
  scene.add(backWall);

  // Round café table (compact for 9:16 4-friend framing)
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.05, 36), darkWood);
  tableTop.position.y = 0.74;
  const tableLeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 0.73, 16),
    new THREE.MeshStandardMaterial({ color: 0x242426, metalness: 0.6, roughness: 0.4 })
  );
  tableLeg.position.y = 0.365;
  scene.add(tableTop, tableLeg);

  // Cups on the round table
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2) + 0.45;
    const cup = makeCoffeeCup(i % 2 ? 0xf5efe6 : 0xe9d8c6);
    cup.position.set(Math.cos(a) * 0.32, 0.765, Math.sin(a) * 0.32);
    scene.add(cup);
  }

  for (const x of [-0.9, 0.9]) {
    const lamp = makePendantLamp(0.95);
    lamp.position.set(x, 2.55, -0.5);
    scene.add(lamp);
  }

  const plant = makePlant();
  plant.position.set(-1.9, 0, -2.5);
  scene.add(plant);

  shadowAll(tableTop);
  return { darkWood };
}

// 3D Smartphone with live dynamic CanvasTexture for Beat 5
export function makePhoneProp() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x1c1d22, metalness: 0.75, roughness: 0.25, clearcoat: 0.8 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.2 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.74, 0.026), bodyMat);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.71, 0.006), bezelMat);
  bezel.position.z = 0.013;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(canvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 8;

  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.318, 0.675), screenMat);
  screen.position.z = 0.017;

  // Dynamic Island / camera pill
  const island = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.020, 0.003), bezelMat);
  island.position.set(0, 0.31, 0.018);

  g.add(chassis, bezel, screen, island);
  shadowAll(g);

  function drawRoundedBubble(x, y, w, h, r, fill, text, textCol = '#fff', align = 'left') {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.fillStyle = textCol;
    ctx.font = '600 24px sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    if (Array.isArray(text)) {
      text.forEach((ln, idx) => ctx.fillText(ln, x + 22, y + 32 + idx * 32));
    } else {
      ctx.fillText(text, x + 22, y + h / 2);
    }
    ctx.restore();
  }

  function updateScreen(t) {
    // t in seconds of video (Beat 5 runs ~38.24 to 47.51)
    const lt = Math.max(0, t - 38.24);
    ctx.fillStyle = '#0f141e';
    ctx.fillRect(0, 0, 512, 1024);

    // Subtle warm top header
    ctx.fillStyle = '#182030';
    ctx.fillRect(0, 0, 512, 138);
    ctx.fillStyle = '#e8eef8';
    ctx.font = '700 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Claire', 256, 92);
    ctx.fillStyle = '#00e5ff';
    ctx.font = '600 17px sans-serif';
    ctx.fillText(lt > 4.1 ? 'typing...' : 'Active now', 256, 120);

    // Avatar circle
    ctx.fillStyle = '#d97458';
    ctx.beginPath();
    ctx.arc(88, 98, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 24px sans-serif';
    ctx.fillText('C', 88, 106);

    // Chat history
    drawRoundedBubble(136, 178, 344, 68, 24, '#2563eb', 'Haha yeah totally 😅');
    drawRoundedBubble(34, 266, 270, 64, 24, '#242c3d', 'Catch you later!');

    // Dead-end silence fade / stall bar
    const deadP = Math.min(1, Math.max(0, (lt - 0.8) / 2.2));
    if (lt < 4.0) {
      ctx.save();
      ctx.globalAlpha = deadP * 0.85;
      ctx.fillStyle = '#ff4d6d';
      ctx.font = '700 21px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('— CHAT FADING OUT —', 256, 380);
      ctx.restore();
    }

    // Typing bubble appears (lt >= 4.0 .. 6.2)
    if (lt >= 3.9 && lt < 6.1) {
      const pop = Math.min(1, (lt - 3.9) / 0.25);
      ctx.save();
      ctx.translate(34, 412);
      ctx.scale(0.8 + 0.2 * pop, 0.8 + 0.2 * pop);
      ctx.fillStyle = '#242c3d';
      ctx.beginPath();
      ctx.roundRect(0, 0, 134, 62, 26);
      ctx.fill();
      for (let d = 0; d < 3; d++) {
        const bounce = Math.sin(lt * 10 - d * 1.1) * 5;
        ctx.fillStyle = d === Math.floor((lt * 5) % 3) ? '#00e5ff' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(38 + d * 28, 31 + bounce, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Meme card + follow-up pops in (lt >= 6.1)
    if (lt >= 6.1) {
      const p1 = Math.min(1, (lt - 6.1) / 0.25);
      ctx.save();
      ctx.globalAlpha = p1;
      // Cute illustrated cat-coffee meme card
      ctx.fillStyle = '#242c3d';
      ctx.beginPath();
      ctx.roundRect(34, 372, 342, 268, 24);
      ctx.fill();

      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.roundRect(50, 388, 310, 185, 16);
      ctx.fill();

      // Cute cat face inside meme
      ctx.fillStyle = '#3a2a24';
      ctx.beginPath();
      ctx.arc(205, 468, 52, 0, Math.PI * 2);
      ctx.fill();
      // Cat ears
      ctx.beginPath();
      ctx.moveTo(158, 438); ctx.lineTo(168, 396); ctx.lineTo(194, 424); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(252, 438); ctx.lineTo(242, 396); ctx.lineTo(216, 424); ctx.fill();
      // Big surprised cat eyes
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(186, 462, 12, 0, Math.PI * 2); ctx.arc(224, 462, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(186, 462, 6, 0, Math.PI * 2); ctx.arc(224, 462, 6, 0, Math.PI * 2); ctx.fill();
      // Meme caption text
      ctx.fillStyle = '#18181b';
      ctx.font = '900 19px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ME BEFORE COFFEE', 205, 552);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 20px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Actual photo of you rn 😂', 54, 614);
      ctx.restore();
    }

    if (lt >= 7.0) {
      const p2 = Math.min(1, (lt - 7.0) / 0.25);
      ctx.save();
      ctx.globalAlpha = p2;
      drawRoundedBubble(
        34, 658, 396, 98, 24, '#00b4d8',
        ['Wait—did you actually', 'survive Monday yet? 👀'], '#07131d'
      );
      ctx.restore();
    }

    // Input bar at bottom
    ctx.fillStyle = '#182030';
    ctx.beginPath();
    ctx.roundRect(24, 912, 464, 66, 33);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.font = '500 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Message...', 54, 952);

    screenTex.needsUpdate = true;
  }

  return { group: g, updateScreen };
}

export function makeFloatingHearts(count = 7) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, -0.04);
  s.bezierCurveTo(0.05, -0.01, 0.065, 0.035, 0.03, 0.052);
  s.bezierCurveTo(0.012, 0.06, 0, 0.04, 0, 0.028);
  s.bezierCurveTo(0, 0.04, -0.012, 0.06, -0.03, 0.052);
  s.bezierCurveTo(-0.065, 0.035, -0.05, -0.01, 0, -0.04);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005 });
  geo.center();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xff3b7f,
    emissive: 0xff2a6d,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    clearcoat: 1,
  });
  const items = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    const a = (i / count) * Math.PI * 2;
    items.push({ mesh: m, angle: a, speed: 1.2 + (i % 3) * 0.45, phase: i * 0.9 });
    g.add(m);
  }
  return {
    group: g,
    update(t) {
      items.forEach((it, idx) => {
        const y = 1.25 + ((t * it.speed * 0.35 + it.phase) % 0.9);
        const r = 0.24 + 0.08 * Math.sin(t * 2 + idx);
        it.mesh.position.set(Math.cos(it.angle + t * 0.7) * r, y, Math.sin(it.angle + t * 0.7) * r * 0.5);
        it.mesh.rotation.y = Math.sin(t * 2 + idx) * 0.4;
        const sc = 0.75 + 0.35 * Math.sin(t * 4 + idx);
        it.mesh.scale.setScalar(sc);
      });
    },
  };
}
